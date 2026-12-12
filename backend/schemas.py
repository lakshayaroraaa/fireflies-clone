from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class ORMModel(BaseModel):
    # lets Pydantic read data straight from SQLAlchemy objects
    model_config = ConfigDict(from_attributes=True)


# ---------- Output schemas ----------
class ParticipantOut(ORMModel):
    id: int
    name: str
    email: Optional[str] = None


class SegmentOut(ORMModel):
    id: int
    speaker: str
    start_sec: float
    end_sec: float
    text: str


class ActionItemOut(ORMModel):
    id: int
    meeting_id: int
    text: str
    assignee: Optional[str] = None
    due_date: Optional[datetime] = None
    done: bool


class TopicOut(ORMModel):
    id: int
    title: str
    start_sec: float


class MeetingListOut(ORMModel):
    id: int
    title: str
    date: datetime
    duration_sec: int
    summary: Optional[str] = None
    participants: List[ParticipantOut] = []


class MeetingDetailOut(MeetingListOut):
    media_url: Optional[str] = None
    created_at: Optional[datetime] = None
    segments: List[SegmentOut] = []
    action_items: List[ActionItemOut] = []
    topics: List[TopicOut] = []


# ---------- Input schemas ----------
class MeetingCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    date: Optional[datetime] = None
    participants: List[str] = []
    transcript: Optional[str] = None  # pasted text, one "Speaker: words" per line


class MeetingUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    participants: Optional[List[str]] = None


class ActionItemCreate(BaseModel):
    text: str = Field(min_length=1, max_length=500)
    assignee: Optional[str] = None
    due_date: Optional[datetime] = None


class ActionItemUpdate(BaseModel):
    text: Optional[str] = Field(default=None, min_length=1, max_length=500)
    assignee: Optional[str] = None
    due_date: Optional[datetime] = None
    done: Optional[bool] = None


# ---------- Notifications ----------
class NotificationOut(ORMModel):
    id: int
    tab: str
    icon: str
    title: str
    body: str
    action: Optional[str] = None
    unread: bool
    created_at: datetime


class NotificationUpdate(BaseModel):
    unread: bool
