from datetime import date, datetime, time
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, selectinload

import models
import schemas
from database import get_db
from services.transcript import parse_transcript

router = APIRouter(prefix="/meetings", tags=["meetings"])


def get_or_create_participants(db: Session, names: List[str]) -> List[models.Participant]:
    """Reuse existing people (matched by name, ignoring case) or create new ones."""
    result, seen = [], set()
    for raw in names:
        name = raw.strip()
        if not name or name.lower() in seen:
            continue
        seen.add(name.lower())
        person = (
            db.query(models.Participant)
            .filter(func.lower(models.Participant.name) == name.lower())
            .first()
        )
        if not person:
            person = models.Participant(name=name)
            db.add(person)
        result.append(person)
    return result


def get_meeting_or_404(db: Session, meeting_id: int) -> models.Meeting:
    meeting = db.get(models.Meeting, meeting_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting


@router.get("", response_model=List[schemas.MeetingListOut])
def list_meetings(
    q: Optional[str] = Query(None, description="Search title or participant name"),
    participant: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    sort: str = Query("newest", pattern="^(newest|oldest)$"),
    db: Session = Depends(get_db),
):
    query = db.query(models.Meeting).options(selectinload(models.Meeting.participants))

    if q:
        like = f"%{q}%"
        query = query.filter(or_(
            models.Meeting.title.ilike(like),
            models.Meeting.participants.any(models.Participant.name.ilike(like)),
        ))
    if participant:
        query = query.filter(
            models.Meeting.participants.any(models.Participant.name.ilike(f"%{participant}%"))
        )
    if date_from:
        query = query.filter(models.Meeting.date >= datetime.combine(date_from, time.min))
    if date_to:
        query = query.filter(models.Meeting.date <= datetime.combine(date_to, time.max))

    order = models.Meeting.date.desc() if sort == "newest" else models.Meeting.date.asc()
    return query.order_by(order).all()


@router.get("/{meeting_id}", response_model=schemas.MeetingDetailOut)
def get_meeting(meeting_id: int, db: Session = Depends(get_db)):
    return get_meeting_or_404(db, meeting_id)


@router.post("", response_model=schemas.MeetingDetailOut, status_code=201)
def create_meeting(payload: schemas.MeetingCreate, db: Session = Depends(get_db)):
    meeting = models.Meeting(
        title=payload.title.strip(),
        date=payload.date or datetime.utcnow(),
    )
    names = list(payload.participants)

    if payload.transcript:
        parsed = parse_transcript(payload.transcript)
        for seg in parsed:
            meeting.segments.append(models.TranscriptSegment(**seg))
            names.append(seg["speaker"])
        if parsed:
            meeting.duration_sec = int(parsed[-1]["end_sec"])

    meeting.participants = get_or_create_participants(db, names)
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


@router.patch("/{meeting_id}", response_model=schemas.MeetingDetailOut)
def update_meeting(meeting_id: int, payload: schemas.MeetingUpdate, db: Session = Depends(get_db)):
    meeting = get_meeting_or_404(db, meeting_id)
    if payload.title is not None:
        meeting.title = payload.title.strip()
    if payload.participants is not None:
        meeting.participants = get_or_create_participants(db, payload.participants)
    db.commit()
    db.refresh(meeting)
    return meeting


@router.delete("/{meeting_id}", status_code=204)
def delete_meeting(meeting_id: int, db: Session = Depends(get_db)):
    meeting = get_meeting_or_404(db, meeting_id)
    db.delete(meeting)
    db.commit()


@router.get("/{meeting_id}/transcript", response_model=List[schemas.SegmentOut])
def search_transcript(
    meeting_id: int,
    q: Optional[str] = Query(None, description="Only return lines containing this text"),
    db: Session = Depends(get_db),
):
    get_meeting_or_404(db, meeting_id)
    query = db.query(models.TranscriptSegment).filter(models.TranscriptSegment.meeting_id == meeting_id)
    if q:
        query = query.filter(models.TranscriptSegment.text.ilike(f"%{q}%"))
    return query.order_by(models.TranscriptSegment.start_sec).all()
