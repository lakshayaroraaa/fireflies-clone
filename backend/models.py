from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Text, Float, Boolean, DateTime, ForeignKey, Table
)
from sqlalchemy.orm import relationship
from database import Base

# Link table: many meetings <-> many participants
meeting_participants = Table(
    "meeting_participants",
    Base.metadata,
    Column("meeting_id", Integer, ForeignKey("meetings.id", ondelete="CASCADE"), primary_key=True),
    Column("participant_id", Integer, ForeignKey("participants.id", ondelete="CASCADE"), primary_key=True),
)


# Link table: many meetings <-> many tags
meeting_tags = Table(
    "meeting_tags",
    Base.metadata,
    Column("meeting_id", Integer, ForeignKey("meetings.id", ondelete="CASCADE"), primary_key=True),
    Column("tag_id", Integer, ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True),
)


class Meeting(Base):
    __tablename__ = "meetings"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False, index=True)
    date = Column(DateTime, default=datetime.utcnow, index=True)
    duration_sec = Column(Integer, default=0)
    media_url = Column(String(500), nullable=True)
    summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    participants = relationship("Participant", secondary=meeting_participants, back_populates="meetings")
    segments = relationship("TranscriptSegment", back_populates="meeting",
                            cascade="all, delete-orphan", order_by="TranscriptSegment.start_sec")
    action_items = relationship("ActionItem", back_populates="meeting", cascade="all, delete-orphan")
    topics = relationship("Topic", back_populates="meeting",
                          cascade="all, delete-orphan", order_by="Topic.start_sec")
    tags = relationship("Tag", secondary=meeting_tags, back_populates="meetings", order_by="Tag.name")
    annotations = relationship("Annotation", back_populates="meeting",
                               cascade="all, delete-orphan", order_by="Annotation.start_sec")


class Participant(Base):
    __tablename__ = "participants"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(200), nullable=True, unique=True)

    meetings = relationship("Meeting", secondary=meeting_participants, back_populates="participants")


class TranscriptSegment(Base):
    __tablename__ = "transcript_segments"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    speaker = Column(String(100), nullable=False)
    start_sec = Column(Float, nullable=False)
    end_sec = Column(Float, nullable=False)
    text = Column(Text, nullable=False)

    meeting = relationship("Meeting", back_populates="segments")


class ActionItem(Base):
    __tablename__ = "action_items"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    text = Column(String(500), nullable=False)
    assignee = Column(String(100), nullable=True)
    due_date = Column(DateTime, nullable=True)
    done = Column(Boolean, default=False)

    meeting = relationship("Meeting", back_populates="action_items")


class Topic(Base):
    __tablename__ = "topics"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    start_sec = Column(Float, nullable=False)

    meeting = relationship("Meeting", back_populates="topics")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    tab = Column(String(20), nullable=False, default="Updates")   # Updates | Auto-Fill | Status
    icon = Column(String(20), nullable=False, default="mail")     # mail | video | calendar
    title = Column(String(200), nullable=False)
    body = Column(String(500), nullable=False)
    action = Column(String(50), nullable=True)                    # label of the button, if any
    unread = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)


class Tag(Base):
    __tablename__ = "tags"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(40), nullable=False, unique=True)

    meetings = relationship("Meeting", secondary=meeting_tags, back_populates="tags")


class Annotation(Base):
    """A highlight, comment or soundbite attached to one transcript line."""
    __tablename__ = "annotations"

    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True)
    segment_id = Column(Integer, ForeignKey("transcript_segments.id", ondelete="CASCADE"), nullable=False, index=True)
    kind = Column(String(20), nullable=False)          # highlight | comment | soundbite
    body = Column(Text, nullable=True)                 # comment text (empty for highlights / soundbites)
    author = Column(String(100), nullable=False, default="Lakshay")
    start_sec = Column(Float, nullable=False)          # copied from the line, so a soundbite is a clip range
    end_sec = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    meeting = relationship("Meeting", back_populates="annotations")
