from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

import models
from database import get_db
from services import export as exporter

router = APIRouter(tags=["export"])

TYPES = {"md": "text/markdown", "txt": "text/plain", "pdf": "application/pdf"}


@router.get("/meetings/{meeting_id}/export")
def export_meeting(
    meeting_id: int,
    format: str = Query("md", pattern="^(md|txt|pdf)$"),
    db: Session = Depends(get_db),
):
    """Download a meeting (summary, action items and transcript) as Markdown, text or PDF."""
    meeting = db.get(models.Meeting, meeting_id)
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    if format == "md":
        body: bytes | str = exporter.build_markdown(meeting)
    elif format == "txt":
        body = exporter.build_text(meeting)
    else:
        try:
            body = exporter.build_pdf(meeting)
        except ImportError:
            raise HTTPException(status_code=501, detail="PDF export needs the fpdf2 package (pip install fpdf2)")

    if isinstance(body, str):
        body = body.encode("utf-8")
    name = exporter.filename_for(meeting, format)
    return Response(
        content=body,
        media_type=TYPES[format],
        headers={"Content-Disposition": f'attachment; filename="{name}"'},
    )
