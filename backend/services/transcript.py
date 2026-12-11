import re

WORDS_PER_SEC = 2.5          # rough speaking speed, used to fake timestamps
LINE_RE = re.compile(r"^\s*([^:\n]{1,60}):\s*(.+)$")


def parse_transcript(raw: str) -> list[dict]:
    """Turn pasted text like 'Priya: Hello everyone' into transcript segments.

    Real audio isn't transcribed in this project, so timestamps are
    estimated from how many words each line has.
    """
    segments = []
    t = 0.0
    for line in raw.splitlines():
        line = line.strip()
        if not line:
            continue
        match = LINE_RE.match(line)
        if match:
            speaker, text = match.group(1).strip(), match.group(2).strip()
        else:
            speaker, text = "Unknown", line
        duration = max(3.0, len(text.split()) / WORDS_PER_SEC)
        segments.append({
            "speaker": speaker,
            "start_sec": round(t, 1),
            "end_sec": round(t + duration, 1),
            "text": text,
        })
        t += duration + 1.0  # small pause between lines
    return segments
