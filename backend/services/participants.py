from typing import List

from sqlalchemy import func
from sqlalchemy.orm import Session

import models


def get_or_create_participants(db: Session, names: List[str]) -> List[models.Participant]:
    """Reuse existing people (matched by name, ignoring case) or create new ones."""
    result, seen = [], set()
    for raw in names:
        name = raw.strip()
        if not name or name.lower() in seen:
            continue
        seen.add(name.lower())
        person = (
            db.query(models.Participant)
            .filter(func.lower(models.Participant.name) == name.lower())
            .first()
        )
        if not person:
            person = models.Participant(name=name)
            db.add(person)
        result.append(person)
    return result
