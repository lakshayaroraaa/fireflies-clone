from datetime import datetime, timezone


def utcnow() -> datetime:
    """Current UTC time as a naive datetime.

    Replaces the deprecated datetime.utcnow(). It stays naive (no tzinfo) on purpose:
    SQLite stores no timezone, and every date already in the database is naive UTC.
    """
    return datetime.now(timezone.utc).replace(tzinfo=None)
