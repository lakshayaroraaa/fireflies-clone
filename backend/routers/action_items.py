from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db

router = APIRouter(tags=["action items"])


@router.get("/action-items", response_model=list[schemas.ActionItemWithMeeting])
def list_action_items(done: bool | None = None, limit: int = 50,
                      db: Session = Depends(get_db)):
    """Action items from every meeting. ?done=false gives the open to-do list.
    Items with a due date come first (soonest first), then undated ones."""
    query = db.query(models.ActionItem, models.Meeting.title).join(
        models.Meeting, models.Meeting.id == models.ActionItem.meeting_id)
    if done is not None:
        query = query.filter(models.ActionItem.done == done)
    rows = query.order_by(models.ActionItem.due_date.is_(None),
                          models.ActionItem.due_date,
                          models.ActionItem.id).limit(min(max(limit, 1), 200)).all()
    return [
        schemas.ActionItemWithMeeting(
            **schemas.ActionItemOut.model_validate(item).model_dump(),
            meeting_title=title,
        )
        for item, title in rows
    ]


@router.post("/meetings/{meeting_id}/action-items",
             response_model=schemas.ActionItemOut, status_code=201)
def create_action_item(meeting_id: int, payload: schemas.ActionItemCreate,
                       db: Session = Depends(get_db)):
    if not db.get(models.Meeting, meeting_id):
        raise HTTPException(status_code=404, detail="Meeting not found")
    item = models.ActionItem(meeting_id=meeting_id, **payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.patch("/action-items/{item_id}", response_model=schemas.ActionItemOut)
def update_action_item(item_id: int, payload: schemas.ActionItemUpdate,
                       db: Session = Depends(get_db)):
    item = db.get(models.ActionItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Action item not found")
    # only touch the fields the client actually sent
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/action-items/{item_id}", status_code=204)
def delete_action_item(item_id: int, db: Session = Depends(get_db)):
    item = db.get(models.ActionItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Action item not found")
    db.delete(item)
    db.commit()
