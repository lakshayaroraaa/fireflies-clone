"""Generate meeting notes (summary, action items, topics) from transcript text.

Real LLM summaries are optional for this project, so this uses simple, explainable
heuristics: word-frequency scoring for the summary, pattern matching for action
items, and keyword extraction per time chunk for topics. Everything is deterministic,
so it works offline and is easy to unit test. To use an LLM instead, replace
`generate_notes` with a function that returns the same dict shape.
"""
import re
from collections import Counter

STOP_WORDS = set("""
a about after again all also am an and any are as at be because been before being but by can could did do does
doing done for from get got had has have having he her here him his how i if in into is it its just let like
make me more most my no not of off ok okay on one only or our out over really right so some than that the their
them then there these they this to too up us very was we were what when where which who will with would yeah you
your yes going think know need want sure thing things well also should much many thanks thank joining today hello morning great good nice perfect understood absolutely yeah
""".split())

ACTION_RE = re.compile(
    r"\b(i'll|i will|we'll|we will|i can|i'm going to|i am going to|need to|needs to|"
    r"can you|could you|please|make sure|follow up|action item|by (?:next|monday|tuesday|wednesday|"
    r"thursday|friday|tomorrow|tonight|end of))\b",
    re.IGNORECASE,
)
SELF_RE = re.compile(r"\b(i'll|i will|i can|i'm going to|i am going to|let me)\b", re.IGNORECASE)
ASK_RE = re.compile(r"\b(can you|could you|would you|please)\b", re.IGNORECASE)
SENTENCE_RE = re.compile(r"(?<=[.!?])\s+")
WORD_RE = re.compile(r"[a-zA-Z][a-zA-Z'-]+")


def _sentences(text: str) -> list[str]:
    return [s.strip() for s in SENTENCE_RE.split(text) if s.strip()]


def _keywords(text: str, limit: int) -> list[str]:
    words = [w.lower() for w in WORD_RE.findall(text)]
    counts = Counter(w for w in words if w not in STOP_WORDS and len(w) > 3 and "'" not in w)
    return [w for w, _ in counts.most_common(limit)]


def _summary(segments: list[dict]) -> str:
    sentences = [
        s for seg in segments for s in _sentences(seg["text"])
        if len(s.split()) >= 6 and not s.endswith("?")  # questions make poor summary lines
    ]
    if not sentences:
        return " ".join(seg["text"] for seg in segments[:3])
    freq = Counter(w.lower() for s in sentences for w in WORD_RE.findall(s) if w.lower() not in STOP_WORDS)
    # score = average word frequency, so long sentences don't always win
    scored = [
        (sum(freq[w.lower()] for w in WORD_RE.findall(s)) / (len(s.split()) ** 0.8), i)
        for i, s in enumerate(sentences)
    ]
    top = sorted(sorted(scored, reverse=True)[:3], key=lambda x: x[1])  # best 3, in spoken order
    return " ".join(sentences[i] for _, i in top)


def _action_items(segments: list[dict]) -> list[dict]:
    items, seen = [], set()
    for idx, seg in enumerate(segments):
        for sentence in _sentences(seg["text"]):
            if len(sentence.split()) < 4 or not ACTION_RE.search(sentence):
                continue
            if sentence.endswith("?") and not ASK_RE.search(sentence):
                continue
            assignee = None
            if SELF_RE.search(sentence):
                assignee = seg["speaker"]
            elif ASK_RE.search(sentence) and idx + 1 < len(segments):
                assignee = segments[idx + 1]["speaker"]  # whoever answers the request
            text = sentence.rstrip("?.! ")[:200]
            if text.lower() in seen:
                continue
            seen.add(text.lower())
            items.append({"text": text, "assignee": assignee if assignee != "Unknown" else None})
    return items[:6]


def _topics(segments: list[dict]) -> list[dict]:
    if not segments:
        return []
    count = min(5, max(1, len(segments) // 3))
    size = -(-len(segments) // count)  # ceiling division
    topics = []
    for start in range(0, len(segments), size):
        chunk = segments[start:start + size]
        words = _keywords(" ".join(s["text"] for s in chunk), 3)
        title = ", ".join(words).capitalize() if words else f"Part {len(topics) + 1}"
        topics.append({"title": title, "start_sec": chunk[0]["start_sec"]})
    return topics


def _tags(segments: list[dict]) -> list[str]:
    """The three most frequent meaningful words in the whole meeting, as tag names."""
    return [w.capitalize() for w in _keywords(" ".join(s["text"] for s in segments), 3)]


def generate_notes(segments: list[dict]) -> dict:
    """Returns {"summary", "action_items": [{text, assignee}], "topics": [{title, start_sec}], "tags": [str]}."""
    return {
        "tags": _tags(segments),
        "summary": _summary(segments),
        "action_items": _action_items(segments),
        "topics": _topics(segments),
    }
