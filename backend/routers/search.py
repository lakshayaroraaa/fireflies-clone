from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db

router = APIRouter(tags=["search"])


def _like(q: str) -> str:
    """Escape % and _ so a user typing them is searched literally."""
    escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


@router.get("/search", response_model=schemas.SearchOut)
def global_search(q: str = Query(..., min_length=2, max_length=100), db: Session = Depends(get_db)):
    """Search every meeting: titles, summaries, tags, transcript lines and action items."""
    like = _like(q.strip())

    meetings = (
        db.query(models.Meeting)
        .filter(or_(
            models.Meeting.title.ilike(like, escape="\\"),
            models.Meeting.summary.ilike(like, escape="\\"),
            models.Meeting.tags.any(models.Tag.name.ilike(like, escape="\\")),
            models.Meeting.participants.any(models.Participant.name.ilike(like, escape="\\")),
        ))
        .order_by(models.Meeting.date.desc())
        .limit(8)
        .all()
    )

    line_rows = (
        db.query(models.TranscriptSegment, models.Meeting.title)
        .join(models.Meeting, models.Meeting.id == models.TranscriptSegment.meeting_id)
        .filter(models.TranscriptSegment.text.ilike(like, escape="\\"))
        .order_by(models.Meeting.date.desc(), models.TranscriptSegment.start_sec)
        .limit(15)
        .all()
    )
    action_rows = (
        db.query(models.ActionItem, models.Meeting.title)
        .join(models.Meeting, models.Meeting.id == models.ActionItem.meeting_id)
        .filter(models.ActionItem.text.ilike(like, escape="\\"))
        .limit(8)
        .all()
    )

    return schemas.SearchOut(
        query=q,
        meetings=[schemas.SearchMeetingHit(id=m.id, title=m.title, date=m.date) for m in meetings],
        lines=[
            schemas.SearchLineHit(
                meeting_id=s.meeting_id, meeting_title=title, segment_id=s.id,
                speaker=s.speaker, start_sec=s.start_sec, text=s.text,
            )
            for s, title in line_rows
        ],
        action_items=[
            schemas.SearchActionHit(meeting_id=a.meeting_id, meeting_title=title, text=a.text, done=a.done)
            for a, title in action_rows
        ],
    )
