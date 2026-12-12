from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db

router = APIRouter(tags=["annotations"])


@router.post("/meetings/{meeting_id}/annotations", response_model=schemas.AnnotationOut, status_code=201)
def create_annotation(meeting_id: int, payload: schemas.AnnotationCreate, db: Session = Depends(get_db)):
    """Highlight, comment on, or clip (soundbite) one transcript line."""
    if not db.get(models.Meeting, meeting_id):
        raise HTTPException(status_code=404, detail="Meeting not found")
    segment = db.get(models.TranscriptSegment, payload.segment_id)
    if not segment or segment.meeting_id != meeting_id:
        raise HTTPException(status_code=404, detail="That line is not part of this meeting")

    body = (payload.body or "").strip() or None
    if payload.kind == "comment":
        if not body:
            raise HTTPException(status_code=422, detail="A comment needs some text")
    else:
        body = None
        # highlighting or clipping the same line twice just returns the existing one
        existing = (
            db.query(models.Annotation)
            .filter_by(meeting_id=meeting_id, segment_id=segment.id, kind=payload.kind)
            .first()
        )
        if existing:
            return existing

    annotation = models.Annotation(
        meeting_id=meeting_id, segment_id=segment.id, kind=payload.kind, body=body,
        start_sec=segment.start_sec, end_sec=segment.end_sec,
    )
    db.add(annotation)
    db.commit()
    db.refresh(annotation)
    return annotation


@router.patch("/annotations/{annotation_id}", response_model=schemas.AnnotationOut)
def update_annotation(annotation_id: int, payload: schemas.AnnotationUpdate, db: Session = Depends(get_db)):
    annotation = db.get(models.Annotation, annotation_id)
    if not annotation:
        raise HTTPException(status_code=404, detail="Annotation not found")
    if annotation.kind != "comment":
        raise HTTPException(status_code=422, detail="Only comments have text to edit")
    annotation.body = payload.body.strip()
    db.commit()
    db.refresh(annotation)
    return annotation


@router.delete("/annotations/{annotation_id}", status_code=204)
def delete_annotation(annotation_id: int, db: Session = Depends(get_db)):
    annotation = db.get(models.Annotation, annotation_id)
    if not annotation:
        raise HTTPException(status_code=404, detail="Annotation not found")
    db.delete(annotation)
    db.commit()
