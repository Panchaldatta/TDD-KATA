"""Tests for idempotent database seeding."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.event import Event
from app.models.user import User
from app.seed import seed_database


def test_seed_database_is_idempotent(db_session: Session) -> None:
    """Running seed_database multiple times creates expected records once."""
    seed_database(db_session)
    seed_database(db_session)

    users = db_session.execute(select(User)).scalars().all()
    events = db_session.execute(select(Event)).scalars().all()
    assert len(users) == 2
    assert len(events) == 5
