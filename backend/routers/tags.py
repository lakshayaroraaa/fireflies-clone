from typing import List

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

import models
from database import get_db

router = APIRouter(prefix="/tags", tags=["tags"])


class TagCount(BaseModel):
    name: str
    count: int


@router.get("", response_model=List[TagCount])
def list_tags(db: Session = Depends(get_db)):
    """Every tag that is used by at least one meeting, most used first."""
    rows = (
        db.query(models.Tag.name, func.count(models.meeting_tags.c.meeting_id))
        .join(models.meeting_tags, models.meeting_tags.c.tag_id == models.Tag.id)
        .group_by(models.Tag.id)
        .order_by(func.count(models.meeting_tags.c.meeting_id).desc(), models.Tag.name)
        .all()
    )
    return [TagCount(name=name, count=count) for name, count in rows]
