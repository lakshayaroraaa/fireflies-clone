from typing import List

from sqlalchemy import func
from sqlalchemy.orm import Session

import models


def clean_tag_names(names: List[str]) -> List[str]:
    """Trim, drop empties, and de-duplicate case-insensitively (keeps first spelling)."""
    seen, out = set(), []
    for name in names:
        name = " ".join(name.split())[:40]
        if name and name.lower() not in seen:
            seen.add(name.lower())
            out.append(name)
    return out


def get_or_create_tags(db: Session, names: List[str]) -> List[models.Tag]:
    tags = []
    for name in clean_tag_names(names):
        tag = db.query(models.Tag).filter(func.lower(models.Tag.name) == name.lower()).first()
        if not tag:
            tag = models.Tag(name=name)
            db.add(tag)
        tags.append(tag)
    return tags
