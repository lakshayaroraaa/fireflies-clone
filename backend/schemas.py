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


class ActionItemWithMeeting(ActionItemOut):
    """Used by the Home page, which lists tasks from every meeting."""
    meeting_title: str


class TopicOut(ORMModel):
    id: int
    title: str
    start_sec: float


class TagOut(ORMModel):
    id: int
    name: str


class AnnotationOut(ORMModel):
    id: int
    meeting_id: int
    segment_id: int
    kind: str
    body: Optional[str] = None
    author: str
    start_sec: float
    end_sec: float
    created_at: datetime


class MeetingListOut(ORMModel):
    id: int
    title: str
    date: datetime
    duration_sec: int
    summary: Optional[str] = None
    participants: List[ParticipantOut] = []
    tags: List[TagOut] = []


class MeetingDetailOut(MeetingListOut):
    media_url: Optional[str] = None
    created_at: Optional[datetime] = None
    segments: List[SegmentOut] = []
    action_items: List[ActionItemOut] = []
    topics: List[TopicOut] = []
    annotations: List[AnnotationOut] = []


# ---------- Input schemas ----------
class MeetingCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    date: Optional[datetime] = None
    participants: List[str] = []
    transcript: Optional[str] = None  # pasted text, one "Speaker: words" per line


class MeetingUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    participants: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    date: Optional[datetime] = None


class AnnotationCreate(BaseModel):
    segment_id: int
    kind: str = Field(pattern="^(highlight|comment|soundbite)$")
    body: Optional[str] = Field(default=None, max_length=1000)


class AnnotationUpdate(BaseModel):
    body: str = Field(min_length=1, max_length=1000)


# ---------- Search / Ask ----------
class SearchMeetingHit(BaseModel):
    id: int
    title: str
    date: datetime


class SearchLineHit(BaseModel):
    meeting_id: int
    meeting_title: str
    segment_id: int
    speaker: str
    start_sec: float
    text: str


class SearchActionHit(BaseModel):
    meeting_id: int
    meeting_title: str
    text: str
    done: bool


class SearchOut(BaseModel):
    query: str
    meetings: List[SearchMeetingHit] = []
    lines: List[SearchLineHit] = []
    action_items: List[SearchActionHit] = []


class AskIn(BaseModel):
    question: str = Field(min_length=2, max_length=500)
    meeting_id: Optional[int] = None  # leave empty to ask across every meeting


class AskSource(BaseModel):
    meeting_id: int
    meeting_title: str
    segment_id: int
    speaker: str
    start_sec: float
    text: str


class AskOut(BaseModel):
    answer: str
    sources: List[AskSource] = []
    mode: str  # "llm" when a model answered, "local" for the built-in keyword engine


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
