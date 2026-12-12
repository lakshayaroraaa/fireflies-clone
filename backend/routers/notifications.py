from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=List[schemas.NotificationOut])
def list_notifications(db: Session = Depends(get_db)):
    return db.query(models.Notification).order_by(models.Notification.created_at.desc()).all()


@router.patch("/{notification_id}", response_model=schemas.NotificationOut)
def update_notification(notification_id: int, payload: schemas.NotificationUpdate,
                        db: Session = Depends(get_db)):
    item = db.get(models.Notification, notification_id)
    if not item:
        raise HTTPException(status_code=404, detail="Notification not found")
    item.unread = payload.unread
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{notification_id}", status_code=204)
def delete_notification(notification_id: int, db: Session = Depends(get_db)):
    item = db.get(models.Notification, notification_id)
    if not item:
        raise HTTPException(status_code=404, detail="Notification not found")
    db.delete(item)
    db.commit()


@router.delete("", status_code=204)
def clear_notifications(db: Session = Depends(get_db)):
    db.query(models.Notification).delete()
    db.commit()
