"""Turn pasted text or uploaded files (.txt / .vtt / .json) into transcript segments.

A segment is a dict: {"speaker", "start_sec", "end_sec", "text"}.
Real speech-to-text is out of scope, so when a source has no timestamps
they are estimated from how many words each line has.
"""
import json
import re

WORDS_PER_SEC = 2.5      # rough speaking speed, used to estimate timestamps
PAUSE_SEC = 1.0          # small gap between estimated lines
MAX_SEGMENTS = 5000

SPEAKER_RE = re.compile(r"^\s*([^:\n]{1,60}):\s*(.+)$")
# optional leading timestamp on a text line: "[00:01:23] Priya: ..." or "1:23 Priya: ..."
LEAD_TIME_RE = re.compile(r"^\s*\[?((?:\d{1,2}:)?\d{1,2}:\d{2}(?:\.\d+)?)\]?\s+(.*)$")
VTT_VOICE_RE = re.compile(r"<v\s+([^>]+)>(.*?)(?:</v>)?$", re.DOTALL)
VTT_TIME_RE = re.compile(
    r"((?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})"
)


def _estimate(text: str) -> float:
    return max(3.0, len(text.split()) / WORDS_PER_SEC)


def _to_seconds(stamp: str) -> float:
    parts = stamp.replace(",", ".").split(":")
    secs = 0.0
    for p in parts:
        secs = secs * 60 + float(p)
    return secs


def _split_speaker(line: str) -> tuple[str, str]:
    match = SPEAKER_RE.match(line)
    if match:
        return match.group(1).strip(), match.group(2).strip()
    return "Unknown", line.strip()


def _finish(segments: list[dict]) -> list[dict]:
    """Fill in end times that are missing or earlier than the start."""
    for i, seg in enumerate(segments):
        if seg["end_sec"] is None or seg["end_sec"] <= seg["start_sec"]:
            nxt = segments[i + 1]["start_sec"] if i + 1 < len(segments) else None
            guess = seg["start_sec"] + _estimate(seg["text"])
            seg["end_sec"] = min(guess, nxt) if nxt and nxt > seg["start_sec"] else guess
        seg["start_sec"] = round(float(seg["start_sec"]), 1)
        seg["end_sec"] = round(float(seg["end_sec"]), 1)
    return segments[:MAX_SEGMENTS]


def parse_transcript(raw: str) -> list[dict]:
    """Plain text: one 'Speaker: words' per line, optionally with a leading [mm:ss] timestamp."""
    segments, cursor = [], 0.0
    for line in raw.splitlines():
        line = line.strip()
        if not line:
            continue
        start = None
        stamp = LEAD_TIME_RE.match(line)
        if stamp:
            start, line = _to_seconds(stamp.group(1)), stamp.group(2)
        speaker, text = _split_speaker(line)
        if start is None:
            start = cursor
        segments.append({"speaker": speaker, "start_sec": start, "end_sec": None, "text": text})
        cursor = start + _estimate(text) + PAUSE_SEC
    return _finish(segments)


def parse_vtt(raw: str) -> list[dict]:
    segments = []
    for block in re.split(r"\n\s*\n", raw.replace("\r\n", "\n")):
        lines = [l for l in block.strip().splitlines() if l.strip()]
        for i, line in enumerate(lines):
            m = VTT_TIME_RE.search(line)
            if not m:
                continue
            body = " ".join(lines[i + 1:]).strip()
            if not body:
                break
            voice = VTT_VOICE_RE.match(body)
            if voice:
                speaker, text = voice.group(1).strip(), voice.group(2).strip()
            else:
                speaker, text = _split_speaker(body)
            text = re.sub(r"<[^>]+>", "", text).strip()
            if text:
                segments.append({
                    "speaker": speaker,
                    "start_sec": _to_seconds(m.group(1)),
                    "end_sec": _to_seconds(m.group(2)),
                    "text": text,
                })
            break
    return _finish(segments)


def _first(d: dict, *keys):
    for k in keys:
        if k in d and d[k] not in (None, ""):
            return d[k]
    return None


def parse_json(raw: str) -> list[dict]:
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid JSON: {exc.msg}") from exc
    if isinstance(data, dict):
        data = _first(data, "segments", "transcript", "sentences", "utterances") or []
    if not isinstance(data, list):
        raise ValueError("JSON must be a list of segments or an object with a 'segments' list")

    segments, cursor = [], 0.0
    for item in data:
        if not isinstance(item, dict):
            continue
        text = str(_first(item, "text", "content", "words") or "").strip()
        if not text:
            continue
        start = _first(item, "start_sec", "start", "start_time")
        end = _first(item, "end_sec", "end", "end_time")
        try:
            start = float(start) if start is not None else cursor
            end = float(end) if end is not None else None
        except (TypeError, ValueError) as exc:
            raise ValueError("Segment start/end times must be numbers (seconds)") from exc
        speaker = str(_first(item, "speaker", "speaker_name", "name") or "Unknown").strip()
        segments.append({"speaker": speaker, "start_sec": start, "end_sec": end, "text": text})
        cursor = (end if end else start + _estimate(text)) + PAUSE_SEC
    return _finish(segments)


def parse_transcript_file(filename: str, content: str) -> list[dict]:
    """Pick a parser from the file extension."""
    name = (filename or "").lower()
    suffix = name.rsplit(".", 1)[-1] if "." in name else ""
    if suffix == "json":
        return parse_json(content)
    if suffix == "vtt" or content.lstrip().upper().startswith("WEBVTT"):
        return parse_vtt(content)
    if suffix in ("txt", "text", "md", ""):
        return parse_transcript(content)
    raise ValueError("Unsupported file type. Upload a .txt, .vtt or .json transcript.")
