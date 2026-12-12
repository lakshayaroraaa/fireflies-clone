from datetime import datetime
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from services.meeting_builder import create_meeting_from_segments
from services.participants import get_or_create_participants
from services.summary import generate_notes
from services.tags import get_or_create_tags
from services.transcript import parse_transcript_file

router = APIRouter(prefix="/meetings", tags=["ingest"])

MAX_UPLOAD_BYTES = 2 * 1024 * 1024  # 2 MB is plenty for a text transcript


@router.post("/upload", response_model=schemas.MeetingDetailOut, status_code=201)
async def upload_meeting(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    participants: str = Form(""),
    date: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    """Create a meeting from an uploaded .txt, .vtt or .json transcript file."""
    raw = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File is too large (max 2 MB)")
    try:
        segments = parse_transcript_file(file.filename or "", raw.decode("utf-8-sig", errors="replace"))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    if not segments:
        raise HTTPException(status_code=422, detail="No transcript lines were found in that file")

    meeting_date = None
    if date and date.strip():
        try:
            meeting_date = datetime.fromisoformat(date.strip())
        except ValueError:
            raise HTTPException(status_code=422, detail="Date must look like 2026-12-31")

    names = [n.strip() for n in participants.split(",") if n.strip()]
    fallback_title = Path(file.filename or "Untitled meeting").stem.replace("_", " ").replace("-", " ").strip().title()
    return create_meeting_from_segments(db, (title or "").strip() or fallback_title or "Untitled meeting", segments, names, meeting_date)


@router.post("/{meeting_id}/summarize", response_model=schemas.MeetingDetailOut)
def summarize_meeting(meeting_id: int, db: Session = Depends(get_db)):
    """Regenerate the summary and topics. New action items are added; existing ones are kept."""
    meeting = db.get(models.Meeting, meeting_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    if not meeting.segments:
        raise HTTPException(status_code=422, detail="This meeting has no transcript to summarize")

    segments = [
        {"speaker": s.speaker, "start_sec": s.start_sec, "end_sec": s.end_sec, "text": s.text}
        for s in meeting.segments
    ]
    notes = generate_notes(segments, today=meeting.date)
    meeting.summary = notes["summary"]

    meeting.topics.clear()  # delete-orphan cascade removes the old rows
    for topic in notes["topics"]:
        meeting.topics.append(models.Topic(title=topic["title"], start_sec=topic["start_sec"]))

    existing = {a.text.strip().lower() for a in meeting.action_items}
    for item in notes["action_items"]:
        if item["text"].lower() not in existing:
            meeting.action_items.append(models.ActionItem(text=item["text"], assignee=item["assignee"], due_date=item["due_date"]))

    if not meeting.tags:  # never overwrite tags the user chose
        meeting.tags = get_or_create_tags(db, notes["tags"])

    db.commit()
    db.refresh(meeting)
    return meeting
