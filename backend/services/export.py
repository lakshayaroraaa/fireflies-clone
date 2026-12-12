"""Turn a meeting into a downloadable Markdown, plain-text or PDF document."""
import re
from datetime import datetime

import models


def _clock(sec: float) -> str:
    s = int(sec)
    return f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60}:{s % 60:02d}"


def _facts(m: models.Meeting) -> dict:
    return {
        "date": m.date.strftime("%d %b %Y, %H:%M UTC"),
        "length": f"{max(1, round(m.duration_sec / 60))} min",
        "people": ", ".join(p.name for p in m.participants) or "-",
        "tags": ", ".join(t.name for t in m.tags),
    }


def filename_for(m: models.Meeting, ext: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", m.title).strip("-").lower() or "meeting"
    return f"{slug}.{ext}"


def build_markdown(m: models.Meeting) -> str:
    f = _facts(m)
    out = [f"# {m.title}", "", f"- **Date:** {f['date']}", f"- **Duration:** {f['length']}",
           f"- **Participants:** {f['people']}"]
    if f["tags"]:
        out.append(f"- **Tags:** {f['tags']}")
    out += ["", "## Summary", "", m.summary or "_No summary._", ""]
    if m.topics:
        out += ["## Outline", ""] + [f"- [{_clock(t.start_sec)}] {t.title}" for t in m.topics] + [""]
    if m.action_items:
        out += ["## Action items", ""]
        for a in m.action_items:
            who = f" ({a.assignee})" if a.assignee else ""
            out.append(f"- [{'x' if a.done else ' '}] {a.text}{who}")
        out.append("")
    marked = [a for a in m.annotations]
    if marked:
        by_seg = {s.id: s for s in m.segments}
        out += ["## Highlights, comments and soundbites", ""]
        for a in marked:
            line = by_seg.get(a.segment_id)
            quote = f' "{line.text}"' if line else ""
            note = f" - {a.body}" if a.body else ""
            out.append(f"- **{a.kind.capitalize()}** [{_clock(a.start_sec)}]{quote}{note}")
        out.append("")
    out += ["## Transcript", ""]
    out += [f"**{s.speaker}** [{_clock(s.start_sec)}]: {s.text}\n" for s in m.segments]
    return "\n".join(out).rstrip() + "\n"


def build_text(m: models.Meeting) -> str:
    f = _facts(m)
    out = [m.title.upper(), "=" * len(m.title), f"Date: {f['date']}", f"Duration: {f['length']}",
           f"Participants: {f['people']}"]
    if f["tags"]:
        out.append(f"Tags: {f['tags']}")
    out += ["", "SUMMARY", m.summary or "No summary.", ""]
    if m.topics:
        out += ["OUTLINE"] + [f"  [{_clock(t.start_sec)}] {t.title}" for t in m.topics] + [""]
    if m.action_items:
        out.append("ACTION ITEMS")
        for a in m.action_items:
            who = f" ({a.assignee})" if a.assignee else ""
            out.append(f"  [{'x' if a.done else ' '}] {a.text}{who}")
        out.append("")
    out.append("TRANSCRIPT")
    out += [f"[{_clock(s.start_sec)}] {s.speaker}: {s.text}" for s in m.segments]
    return "\n".join(out) + "\n"


def _latin(text: str) -> str:
    """The built-in PDF fonts only know Latin-1, so swap common symbols and drop the rest."""
    table = {"‘": "'", "’": "'", "“": '"', "”": '"', "–": "-", "—": "-", "…": "..."}
    for k, v in table.items():
        text = text.replace(k, v)
    return text.encode("latin-1", "replace").decode("latin-1")


def build_pdf(m: models.Meeting) -> bytes:
    from fpdf import FPDF  # imported here so the API still starts if fpdf2 isn't installed

    f = _facts(m)
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    def write(text: str, size: int = 11, bold: bool = False, gap: float = 6):
        pdf.set_font("Helvetica", "B" if bold else "", size)
        # force very long unbroken strings to wrap instead of raising
        safe = re.sub(r"(\S{60})", r"\1 ", _latin(text))
        pdf.multi_cell(0, gap, safe, new_x="LMARGIN", new_y="NEXT")

    write(m.title, 18, True, 9)
    write(f"{f['date']}  |  {f['length']}  |  {f['people']}", 10)
    if f["tags"]:
        write(f"Tags: {f['tags']}", 10)
    pdf.ln(3)
    write("Summary", 13, True, 8)
    write(m.summary or "No summary.")
    pdf.ln(2)
    if m.topics:
        write("Outline", 13, True, 8)
        for t in m.topics:
            write(f"[{_clock(t.start_sec)}] {t.title}")
        pdf.ln(2)
    if m.action_items:
        write("Action items", 13, True, 8)
        for a in m.action_items:
            who = f" ({a.assignee})" if a.assignee else ""
            write(f"[{'x' if a.done else ' '}] {a.text}{who}")
        pdf.ln(2)
    write("Transcript", 13, True, 8)
    for s in m.segments:
        write(f"{s.speaker} [{_clock(s.start_sec)}]", 10, True, 5)
        write(s.text, 10, False, 5)
        pdf.ln(1)
    return bytes(pdf.output())


def exported_at() -> str:
    return datetime.utcnow().strftime("%Y-%m-%d")
