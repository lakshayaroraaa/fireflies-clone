"""Answer questions about meetings ("Ask Fred").

Two engines share one interface:
  * LLM  - used only when ANTHROPIC_API_KEY is set. The meeting text is sent to Claude as context.
  * local - a built-in keyword search over the transcript. Works offline, needs no key, and is
            what the demo uses by default. It answers by quoting the best matching lines.
If the LLM call fails for any reason we quietly fall back to the local engine.
"""
import json
import os
import re
import urllib.request
from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

import models
import schemas
from services.summary import STOP_WORDS

WORD_RE = re.compile(r"[a-z0-9]+")
QUESTION_WORDS = {"what", "when", "who", "why", "how", "does", "did", "was", "were", "tell", "show", "about",
                  "meeting", "meetings", "discuss", "discussed", "talk", "talked", "say", "said", "mention", "mentioned"}


def _terms(text: str) -> List[str]:
    return [w for w in WORD_RE.findall(text.lower()) if w not in STOP_WORDS and w not in QUESTION_WORDS and len(w) > 2]


def _stem(word: str) -> str:
    # crude stemming so "launching" matches "launch" and "deadlines" matches "deadline"
    for suffix in ("ing", "ed", "es", "s"):
        if word.endswith(suffix) and len(word) - len(suffix) >= 4:
            return word[: -len(suffix)]
    return word


def _score(text: str, terms: List[str]) -> int:
    words = {_stem(w) for w in WORD_RE.findall(text.lower())}
    return sum(1 for t in terms if _stem(t) in words)


def _source(seg: models.TranscriptSegment, title: str) -> schemas.AskSource:
    return schemas.AskSource(meeting_id=seg.meeting_id, meeting_title=title, segment_id=seg.id,
                             speaker=seg.speaker, start_sec=seg.start_sec, text=seg.text)


def _clock(sec: float) -> str:
    s = int(sec)
    return f"{s // 60}:{s % 60:02d}"


def retrieve(db: Session, question: str, meeting_id: Optional[int], limit: int = 4) -> List[schemas.AskSource]:
    terms = _terms(question)
    if not terms:
        return []
    query = db.query(models.TranscriptSegment, models.Meeting.title).join(
        models.Meeting, models.Meeting.id == models.TranscriptSegment.meeting_id)
    if meeting_id is not None:
        query = query.filter(models.TranscriptSegment.meeting_id == meeting_id)
    scored = [(_score(seg.text, terms), seg, title) for seg, title in query.all()]
    scored = [row for row in scored if row[0] > 0]
    scored.sort(key=lambda r: -r[0])  # stable: ties stay in transcript order
    return [_source(seg, title) for _, seg, title in scored[:limit]]


def _local_answer(db: Session, question: str, meeting_id: Optional[int]) -> Tuple[str, List[schemas.AskSource]]:
    q = question.lower()
    meeting = db.get(models.Meeting, meeting_id) if meeting_id is not None else None

    if meeting:
        if re.search(r"action item|to-?do|task|follow.?up|next step|who (is|will|needs)", q):
            if not meeting.action_items:
                return "There are no action items for this meeting.", []
            lines = [f"- {a.text}" + (f" ({a.assignee})" if a.assignee else "") + (" - done" if a.done else "")
                     for a in meeting.action_items]
            return "Here are the action items:\n" + "\n".join(lines), []
        if re.search(r"summar|overview|recap|tl;?dr|what (was|is) (this|the) meeting", q):
            return meeting.summary or "This meeting has no summary yet.", []
        if re.search(r"topic|agenda|outline|chapter", q):
            if meeting.topics:
                return "Topics covered:\n" + "\n".join(f"- {t.title} ({_clock(t.start_sec)})" for t in meeting.topics), []
        if re.search(r"who (was|were|attended|joined)|participants|attendees", q):
            return "Participants: " + ", ".join(p.name for p in meeting.participants), []
        if re.search(r"how long|duration|length", q):
            return f"The meeting ran for about {max(1, round(meeting.duration_sec / 60))} minutes.", []

    sources = retrieve(db, question, meeting_id)
    if not sources:
        scope = "this meeting" if meeting else "your meetings"
        return f"I couldn't find anything about that in {scope}. Try different keywords.", []
    first = sources[0]
    lead = f"{first.speaker} said around {_clock(first.start_sec)}: \"{first.text}\""
    if len(sources) > 1:
        lead += f"\n\nI found {len(sources) - 1} more related " + ("line." if len(sources) == 2 else "lines.")
    return lead, sources


def _llm_answer(db: Session, question: str, meeting_id: Optional[int], sources: List[schemas.AskSource]) -> Optional[str]:
    key = os.getenv("ANTHROPIC_API_KEY")
    if not key:
        return None

    if meeting_id is not None:
        meeting = db.get(models.Meeting, meeting_id)
        context = (f"Meeting: {meeting.title}\nSummary: {meeting.summary}\n\nTranscript:\n" +
                   "\n".join(f"[{_clock(s.start_sec)}] {s.speaker}: {s.text}" for s in meeting.segments))
    else:
        context = "\n".join(f"[{s.meeting_title} @ {_clock(s.start_sec)}] {s.speaker}: {s.text}" for s in sources)

    payload = {
        "model": os.getenv("ASK_MODEL", "claude-haiku-5-5"),
        "max_tokens": 500,
        "system": "You answer questions about meeting transcripts. Use only the transcript provided. "
                  "Be brief. If the answer is not in the transcript, say so.",
        "messages": [{"role": "user", "content": f"{context}\n\nQuestion: {question}"}],
    }
    req = urllib.request.Request(
        "https://api.anthropic.com/v1/messages",
        data=json.dumps(payload).encode(),
        headers={"x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            data = json.load(res)
        return "".join(block.get("text", "") for block in data["content"]).strip() or None
    except Exception:
        return None  # network / quota / model errors -> fall back to the local engine


def answer_question(db: Session, question: str, meeting_id: Optional[int]) -> schemas.AskOut:
    text, sources = _local_answer(db, question, meeting_id)
    if os.getenv("ANTHROPIC_API_KEY"):
        llm_sources = sources or retrieve(db, question, meeting_id, limit=6)
        reply = _llm_answer(db, question, meeting_id, llm_sources)
        if reply:
            return schemas.AskOut(answer=reply, sources=llm_sources[:4], mode="llm")
    return schemas.AskOut(answer=text, sources=sources, mode="local")
