"""Idempotent development seed script for demo accounts and sample upcoming events."""

from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.event import Event
from app.models.user import User, UserRole
from app.repositories.event_repo import EventRepository
from app.repositories.user_repo import UserRepository


def seed_database(db: Session) -> None:
    """Populate initial admin/demo users and sample upcoming events if missing."""
    user_repo = UserRepository(db)
    event_repo = EventRepository(db)

    admin_email = os.getenv("SEED_ADMIN_EMAIL", "admin@eventpulse.local")
    admin_password = os.getenv("SEED_ADMIN_PASSWORD", "AdminPass!2026")
    if user_repo.get_by_email(admin_email) is None:
        user_repo.create(
            name="EventPulse Admin",
            email=admin_email,
            password_hash=hash_password(admin_password),
            role=UserRole.ADMIN,
        )

    demo_email = os.getenv("SEED_USER_EMAIL", "alex@eventpulse.local")
    demo_password = os.getenv("SEED_USER_PASSWORD", "UserPass!2026")
    if user_repo.get_by_email(demo_email) is None:
        user_repo.create(
            name="Alex Rivera",
            email=demo_email,
            password_hash=hash_password(demo_password),
            role=UserRole.USER,
        )

    now = datetime.now(timezone.utc)
    sample_events = [
        {
            "event_code": "CONC-2026-AR",
            "name": "Symphony Under the Stars",
            "venue": "Jawaharlal Nehru Stadium, New Delhi",
            "category": "concert",
            "date_time": now + timedelta(days=12, hours=4),
            "ticket_price": 2499.00,
            "seats_available": 120,
        },
        {
            "event_code": "CONF-2026-PY",
            "name": "FastAPI & AI Engineering Summit",
            "venue": "BIEC Convention Centre, Bengaluru",
            "category": "conference",
            "date_time": now + timedelta(days=20, hours=2),
            "ticket_price": 1799.00,
            "seats_available": 85,
        },
        {
            "event_code": "SPRT-2026-CR",
            "name": "Champions T20 Night Clash",
            "venue": "Wankhede Stadium, Mumbai",
            "category": "sports",
            "date_time": now + timedelta(days=8, hours=6),
            "ticket_price": 1200.00,
            "seats_available": 40,
        },
        {
            "event_code": "THTR-2026-HM",
            "name": "The Midnight Stage: Modern Hamlet",
            "venue": "Prithvi Theatre, Mumbai",
            "category": "theatre",
            "date_time": now + timedelta(days=5, hours=5),
            "ticket_price": 650.00,
            "seats_available": 18,
        },
        {
            "event_code": "CONF-2026-CL",
            "name": "Cloud Native & Postgres Scale Day",
            "venue": "HITEX Exhibition Center, Hyderabad",
            "category": "conference",
            "date_time": now + timedelta(days=32, hours=1),
            "ticket_price": 1499.00,
            "seats_available": 0,
        },
    ]

    for item in sample_events:
        if event_repo.get_by_code(str(item["event_code"])) is None:
            event_repo.create(**item)


if __name__ == "__main__":
    settings = get_settings()
    if settings.app_env.lower() == "production":
        raise RuntimeError("Refusing to run development seed script in production.")
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    try:
        seed_database(session)
        print("Seeded admin, demo user, and sample events successfully.")
    finally:
        session.close()
