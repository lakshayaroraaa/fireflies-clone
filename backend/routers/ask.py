from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db
from services.ask import answer_question

router = APIRouter(tags=["ask"])


@router.post("/ask", response_model=schemas.AskOut)
def ask(payload: schemas.AskIn, db: Session = Depends(get_db)):
    """Ask a question about one meeting (meeting_id) or all of them (omit it)."""
    if payload.meeting_id is not None and not db.get(models.Meeting, payload.meeting_id):
        raise HTTPException(status_code=404, detail="Meeting not found")
    return answer_question(db, payload.question.strip(), payload.meeting_id)
