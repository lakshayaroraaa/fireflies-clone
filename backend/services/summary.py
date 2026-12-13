"""Generate meeting notes (summary, action items, topics, tags) from a transcript.
from clock import utcnow

Real LLM summaries are optional for this project, so this uses explainable heuristics instead:
  * summary      - an opening line built from who spoke and the main topics, plus the two
                   most informative sentences (frequent words + "decision" cues).
  * action items - sentences where someone commits ("I'll ...") or is asked to do something
                   ("Can you ...?"), rewritten as short imperatives, with an owner and due date.
  * topics       - the transcript is cut into chunks; each chunk is titled with its most
                   distinctive phrase (TF-IDF across chunks, so shared words don't win).
Everything is deterministic and works offline, which also makes it easy to test.
To use an LLM instead, replace `generate_notes` with a function returning the same dict shape.
"""
import math
import re
from collections import Counter
from datetime import datetime, timedelta
from typing import List, Optional

STOP_WORDS = set("""
a about above after again all also am an and any are as at be because been before being below between both but by
can could did do does doing done down during each few for from further get got had has have having he her here hers
him his how i if in into is it its just let like make me more most my no nor not of off ok okay on once one only or
other our out over own really right same she should so some such than that the their them then there these they this
those through to too under until up us very was we were what when where which while who whom why will with would yeah
you your yes going think know need want sure thing things well also much many thanks thank joining today hello morning
great good nice perfect understood absolutely alright honestly actually basically definitely literally probably maybe
quite pretty kind lot bit little around still back first last next every always often ever since another already
exactly quickly quick fine fair point idea welcome everyone everybody guys team said say says tell told talk talked
make making made take taking took start started starting begin look looks looking come came give gave walk went
wanted wants needs seem seems feel feels hear heard mean means able try trying let's i'll we'll it's that's don't
can't won't there's here's i'm we're they're you're i've we've shall might must may cannot able something anything
everything nothing someone anyone everyone nobody whatever however though although either neither whether
almost handle handles works work send sent build builds custom bring finish finished close takes means shipped using used use
update updated updates share shared check checked fixed fix added add
one two three four five six seven eight nine ten twenty thirty forty fifty sixty hundred thousand million percent
week weeks day days month months year years time times date dates
""".split())

FILLER_LEAD = re.compile(
    r"^(?:(?:yes|yeah|yep|sure|great|good|nice|perfect|alright|all right|okay|ok|right|so|well|honestly|actually|"
    r"fair point|good idea|thanks|thank you|understood|agreed|absolutely|definitely|got it|sounds good|no problem|"
    r"also|and|but|then|now|anyway|cool|awesome|exactly)\b[\s,.!-]*)+",
    re.IGNORECASE,
)
GREETING = re.compile(r"^(?:welcome|hello|hi\b|hey\b|good morning|thanks for|thank you for|morning)", re.IGNORECASE)
WORD_RE = re.compile(r"[a-zA-Z][a-zA-Z'-]*")
SENTENCE_RE = re.compile(r"(?<=[.!?])\s+")

DECISION_RE = re.compile(
    r"\b(agreed?|decid\w*|decision|plan is|the plan|we will|we'll|we should|priority|prioriti[sz]e|deadline|due|budget|"
    r"launch|target|goal|blocked|blocker|concern|risk|moves?|moved|cap|cut|drop|release|freeze|pilot|proposal|"
    r"complaint|problem|issue|propose|approve\w*|commit\w*)\b",
    re.IGNORECASE,
)

# ---------- small helpers ----------

def _sentences(text: str) -> List[str]:
    return [s.strip() for s in SENTENCE_RE.split(text) if s.strip()]


def _clean(sentence: str) -> str:
    """Drop leading filler ('Yes, ...', 'Great. So ...') and trailing punctuation, capitalise."""
    s = sentence.strip()
    prev = None
    while prev != s:  # filler can stack: "Alright, so ..."
        prev = s
        s = FILLER_LEAD.sub("", s).strip()
    s = re.split(r",?\s+so let's\b", s, flags=re.IGNORECASE)[0]  # "..., so let's start" -> keep the first part
    s = s.rstrip("?.! ")
    return s[:1].upper() + s[1:] if s else s


def _terms(text: str, exclude: set) -> List[str]:
    """Meaningful lowercase words: no stop words, no adverbs, no speaker names."""
    out = []
    for w in WORD_RE.findall(text):
        lw = w.lower()
        if len(lw) < 4 or "'" in lw or lw in STOP_WORDS or lw in exclude:
            continue
        if len(lw) >= 6 and lw.endswith(("ly", "ed")):  # adverbs and past-tense verbs make poor topic words
            continue
        out.append(lw)
    return out


def _name_words(segments: List[dict]) -> set:
    names = set()
    for seg in segments:
        for part in seg["speaker"].lower().split():
            names.add(part)
    return names


def _first_name(speaker: str) -> str:
    return speaker.split()[0]


def _join_names(names: List[str]) -> str:
    if len(names) <= 1:
        return "".join(names)
    if len(names) <= 4:
        return ", ".join(names[:-1]) + " and " + names[-1]
    return f"{names[0]}, {names[1]} and {len(names) - 2} others"


# ---------- topics ----------

def _topics(segments: List[dict], exclude: set) -> List[dict]:
    if not segments:
        return []
    count = min(6, max(1, round(len(segments) / 2.5)))
    size = -(-len(segments) // count)  # ceiling division
    chunks = [segments[i:i + size] for i in range(0, len(segments), size)]

    chunk_terms = [_terms(" ".join(s["text"] for s in c), exclude) for c in chunks]
    doc_freq = Counter(t for terms in chunk_terms for t in set(terms))
    n = len(chunks)

    def weight(term: str, tf: int) -> float:
        # words that appear in every chunk carry little information about any one chunk
        return tf * (math.log((n + 1) / doc_freq[term]) + 1)

    used: set = set()
    topics = []
    for chunk, terms in zip(chunks, chunk_terms):
        tf = Counter(terms)
        scores = {t: weight(t, c) for t, c in tf.items()}

        # candidate phrases: two meaningful words that sit next to each other in the text
        phrases: Counter = Counter()
        tokens = [w.lower() for w in WORD_RE.findall(" ".join(s["text"] for s in chunk))]
        for a, b in zip(tokens, tokens[1:]):
            if a in scores and b in scores and a != b:
                phrases[(a, b)] += 1
        best_phrase = max(phrases.items(), key=lambda kv: (kv[1], scores[kv[0][0]] + scores[kv[0][1]]), default=None)

        title = ""
        if best_phrase and (best_phrase[1] >= 2 or not used):
            title = " ".join(best_phrase[0])
        if not title:
            ranked = [t for t, _ in sorted(scores.items(), key=lambda kv: (-kv[1], kv[0])) if t not in used]
            title = ranked[0] if ranked else ""
        if not title:
            title = "Introductions" if not topics else "Wrap-up" if chunk is chunks[-1] else "Discussion"
        used.update(title.split())
        topics.append({"title": title.capitalize(), "start_sec": chunk[0]["start_sec"]})
    return topics


def _tags(segments: List[dict], exclude: set) -> List[str]:
    """Words that come up in the most different lines are the meeting's themes."""
    spread: Counter = Counter()
    total: Counter = Counter()
    for seg in segments:
        words = _terms(seg["text"], exclude)
        total.update(words)
        spread.update(set(words))
    ranked = sorted(spread, key=lambda w: (-spread[w], -total[w], w))
    return [w.capitalize() for w in ranked if spread[w] >= 2][:3]


# ---------- action items ----------

WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
DUE_RE = re.compile(
    r"\b(?:by|before|on|until|due|this|next)?\s*(?P<next>next\s+)?(?P<when>tomorrow|tonight|today|end of (?:the )?week|"
    r"this week|next week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b",
    re.IGNORECASE,
)

# first-person commitments ("I'll ..."): "I can" counts too, since people use it to volunteer
SELF_RE = re.compile(r"\b(?:i'll|i will|i can|i'm going to|i am going to|let me|we'll|we will)\s+(?P<rest>.+)", re.IGNORECASE)
ASK_RE = re.compile(r"\b(?:can you|could you|would you|will you|please)\s+(?P<rest>.+)", re.IGNORECASE)
NEED_RE = re.compile(r"\b(?:we need to|needs? to|make sure(?: that)?|don't forget to|remember to)\s+(?P<rest>.+)", re.IGNORECASE)
# these verbs describe presenting or talking, not a task
NOT_A_TASK = re.compile(
    r"^(?:walk|go|start|begin|say|mention|explain|jump|cover|show you|talk|be |see |scale|try to|have a look|"
    r"take a look|keep|stay|continue)\b",
    re.IGNORECASE,
)


def _due_date(text: str, today: datetime) -> Optional[datetime]:
    match = DUE_RE.search(text)
    if not match:
        return None
    when = match.group("when").lower()
    base = today.replace(hour=17, minute=0, second=0, microsecond=0)
    if when in ("today", "tonight"):
        return base
    if when == "tomorrow":
        return base + timedelta(days=1)
    if when == "next week":
        return base + timedelta(days=7)
    if when in ("this week", "end of week", "end of the week"):
        return base + timedelta(days=(4 - base.weekday()) % 7)
    target = WEEKDAYS.index(when)
    if match.group("next"):  # "next Friday" = that day in the following calendar week
        return base + timedelta(days=(7 - base.weekday()) + target)
    return base + timedelta(days=(target - base.weekday()) % 7 or 7)


def _imperative(rest: str) -> str:
    """'ping the infra team right after this call.' -> 'Ping the infra team right after this call'."""
    rest = re.sub(r"\s+by then\b", "", rest, flags=re.IGNORECASE)
    rest = re.sub(r"^(?:definitely|also|just|go ahead and)\s+", "", rest, flags=re.IGNORECASE)
    rest = re.split(r",\s+(?:that|which|so)\b", rest, maxsplit=1)[0]  # drop trailing commentary
    rest = rest.strip(" ,.;!?")
    return rest[:1].upper() + rest[1:]


def _action_items(segments: List[dict], today: datetime) -> List[dict]:
    first_names = {}
    for seg in segments:
        first_names.setdefault(_first_name(seg["speaker"]).lower(), seg["speaker"])

    items, seen = [], []
    for idx, seg in enumerate(segments):
        for raw in _sentences(seg["text"]):
            sentence = _clean(raw)
            if len(sentence.split()) < 4:
                continue

            text, assignee = None, None
            ask = ASK_RE.search(sentence)
            own = SELF_RE.search(sentence)
            need = NEED_RE.search(sentence)

            # a request is a question ("can you ...?") or a "please ..." instruction, even after a name ("Sana, please ...")
            if ask and (raw.rstrip().endswith("?") or ask.group(0).lower().startswith("please")):
                # a request: owner is the person addressed ("Ananya, can you ...") or whoever answers next
                text = _imperative(ask.group("rest"))
                text = re.split(r",? and (?:i'll|i will|i can)\b", text, flags=re.IGNORECASE)[0]
                vocative = re.match(r"([A-Z][a-z]+),", raw.strip())
                if vocative and vocative.group(1).lower() in first_names:
                    assignee = first_names[vocative.group(1).lower()]
                else:
                    others = [s["speaker"] for s in segments[idx + 1:idx + 4] + segments[max(0, idx - 2):idx][::-1]
                              if s["speaker"] != seg["speaker"]]
                    assignee = others[0] if others else None
            elif own:
                rest = own.group("rest")
                if NOT_A_TASK.match(rest):
                    continue
                text = _imperative(rest)
                assignee = seg["speaker"]
            elif need and _due_date(sentence, today) and not re.search(r"\btoday\b", sentence, re.IGNORECASE) and not sentence.lower().startswith(("we would", "we'd")):
                text = _imperative(need.group("rest"))  # "need to" only counts when a deadline is attached
            if not text or len(text.split()) < 3:
                continue
            if re.match(r"^\w+ (?:that|it|this|those)\b", text, re.IGNORECASE):
                continue  # "Handle that on Thursday" means nothing without the earlier context

            key = set(_terms(text, set()))
            # near-duplicate: mostly the same words, or one item is contained in the other
            if any(
                key and (len(key & other) / len(key | other) > 0.6
                         or (min(len(key), len(other)) >= 3 and len(key & other) / min(len(key), len(other)) >= 0.8))
                for other in seen
            ):
                continue  # near-duplicate of an item we already have
            seen.append(key)
            items.append({
                "text": text[:200],
                "assignee": assignee if assignee and assignee != "Unknown" else None,
                "due_date": _due_date(sentence, today),
            })
    return items[:8]


# ---------- summary ----------

def _summary(segments: List[dict], topics: List[dict], exclude: set) -> str:
    candidates = []  # (sentence, position)
    for pos, seg in enumerate(segments):
        for raw in _sentences(seg["text"]):
            if raw.endswith("?") or GREETING.match(raw.strip()):
                continue
            s = _clean(raw)
            if 7 <= len(s.split()) <= 32:
                candidates.append((s, pos))

    freq = Counter(t for s, _ in candidates for t in _terms(s, exclude))
    scored = []
    for i, (s, pos) in enumerate(candidates):
        words = _terms(s, exclude)
        if not words:
            continue
        score = sum(freq[w] for w in words) / (len(s.split()) ** 0.7)
        if DECISION_RE.search(s):
            score *= 1.6                              # decisions and outcomes matter most
        if re.search(r"\d|\b(?:thirty|forty|fifty|hundred|thousand|million)\b", s, re.IGNORECASE):
            score *= 1.15                              # concrete numbers are informative
        if re.match(r"(?:i'll|i will|i can|i'm)\b", s, re.IGNORECASE):
            score *= 0.7                               # first-person asides make poor summary lines
        scored.append((score, i, s))

    picked: List[tuple] = []
    for score, i, s in sorted(scored, reverse=True):
        words = set(_terms(s, exclude))
        if any(len(words & set(_terms(p[2], exclude))) / max(1, len(words)) > 0.5 for p in picked):
            continue                                   # skip sentences that repeat an already chosen one
        picked.append((score, i, s))
        if len(picked) == 2:
            break
    body = " ".join(s.rstrip(".") + "." for _, _, s in sorted(picked, key=lambda p: p[1]))

    names = []
    for seg in segments:
        first = _first_name(seg["speaker"])
        if seg["speaker"] != "Unknown" and first not in names:
            names.append(first)
    subjects = [t.lower() for t in _tags(segments, exclude)]
    who = _join_names(names) or "The participants"
    if subjects:
        lead = f"{who} discussed {_join_names(subjects)}."
        return f"{lead} {body}".strip()
    return body or " ".join(seg["text"] for seg in segments[:2])


# ---------- public entry point ----------

def generate_notes(segments: List[dict], today: Optional[datetime] = None) -> dict:
    """Returns {"summary", "action_items": [{text, assignee, due_date}], "topics": [{title, start_sec}], "tags": [str]}."""
    today = today or utcnow()
    exclude = _name_words(segments)
    topics = _topics(segments, exclude)
    return {
        "summary": _summary(segments, topics, exclude),
        "action_items": _action_items(segments, today),
        "topics": topics,
        "tags": _tags(segments, exclude),
    }
