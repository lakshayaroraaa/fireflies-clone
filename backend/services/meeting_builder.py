from datetime import datetime
from clock import utcnow
from typing import List, Optional

from sqlalchemy.orm import Session

import models
from services.participants import get_or_create_participants
from services.summary import generate_notes
from services.tags import get_or_create_tags


def create_meeting_from_segments(
    db: Session,
    title: str,
    segments: List[dict],
    participants: List[str],
    date: Optional[datetime] = None,
) -> models.Meeting:
    """Single place that builds a meeting: transcript, generated notes, people, notification."""
    meeting = models.Meeting(title=title.strip(), date=date or utcnow())
    names = list(participants)

    for seg in segments:
        meeting.segments.append(models.TranscriptSegment(**seg))
        names.append(seg["speaker"])

    if segments:
        meeting.duration_sec = int(segments[-1]["end_sec"])
        notes = generate_notes(segments, today=meeting.date)
        meeting.summary = notes["summary"]
        for item in notes["action_items"]:
            meeting.action_items.append(models.ActionItem(text=item["text"], assignee=item["assignee"], due_date=item["due_date"]))
        for topic in notes["topics"]:
            meeting.topics.append(models.Topic(title=topic["title"], start_sec=topic["start_sec"]))
        meeting.tags = get_or_create_tags(db, notes["tags"])

    meeting.participants = get_or_create_participants(db, [n for n in names if n != "Unknown"])
    db.add(meeting)
    db.add(models.Notification(
        tab="Status", icon="calendar",
        title="Transcript ready" if segments else "Meeting created",
        body=f"{meeting.title} has been processed." if segments else f"{meeting.title} was added without a transcript.",
    ))
    db.commit()
    db.refresh(meeting)
    return meeting
