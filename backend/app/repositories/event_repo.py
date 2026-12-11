"""Repository for Event persistence and search queries."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.event import Event, ensure_utc


class EventRepository:
    """Encapsulates SQLAlchemy queries for Event records."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, event_id: int) -> Event | None:
        """Fetch an event by ID."""
        return self.db.get(Event, event_id)

    def get_by_code(self, event_code: str) -> Event | None:
        """Fetch an event by event_code (case-insensitive)."""
        stmt = select(Event).where(func.lower(Event.event_code) == event_code.strip().lower())
        return self.db.execute(stmt).scalar_one_or_none()

    def create(self, **fields: object) -> Event:
        """Create and persist a new event."""
        event = Event(**fields)
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def update(self, event: Event, **fields: object) -> Event:
        """Update fields on an existing event."""
        for key, value in fields.items():
            setattr(event, key, value)
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def delete(self, event: Event) -> None:
        """Delete an event record."""
        self.db.delete(event)
        self.db.commit()

    def list_upcoming(
        self,
        now: datetime | None = None,
        *,
        limit: int | None = None,
        offset: int = 0,
    ) -> list[Event]:
        """List upcoming events ordered chronologically with optional pagination."""
        current = now or datetime.now(timezone.utc)
        stmt = (
            select(Event)
            .where(Event.date_time > current)
            .order_by(Event.date_time.asc())
        )
        if offset > 0:
            stmt = stmt.offset(offset)
        if limit is not None:
            stmt = stmt.limit(limit)
        return list(self.db.execute(stmt).scalars().all())

    def count_upcoming(self, now: datetime | None = None) -> int:
        """Count total upcoming events."""
        current = now or datetime.now(timezone.utc)
        stmt = select(func.count()).select_from(Event).where(Event.date_time > current)
        return int(self.db.execute(stmt).scalar_one())

    def _apply_search_filters(
        self,
        stmt,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
    ):
        """Apply shared parameterized event search filters to a SQLAlchemy statement."""
        if name:
            stmt = stmt.where(Event.name.ilike(f"%{name.strip()}%"))
        if venue:
            stmt = stmt.where(Event.venue.ilike(f"%{venue.strip()}%"))
        if category:
            stmt = stmt.where(func.lower(Event.category) == category.strip().lower())
        if start_date is not None:
            stmt = stmt.where(Event.date_time >= ensure_utc(start_date))
        else:
            stmt = stmt.where(Event.date_time > datetime.now(timezone.utc))
        if end_date is not None:
            stmt = stmt.where(Event.date_time <= ensure_utc(end_date))
        if min_price is not None:
            stmt = stmt.where(Event.ticket_price >= min_price)
        if max_price is not None:
            stmt = stmt.where(Event.ticket_price <= max_price)
        return stmt

    def search(
        self,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
        limit: int | None = None,
        offset: int = 0,
    ) -> list[Event]:
        """Search events using parameterized SQLAlchemy filters and optional pagination."""
        stmt = self._apply_search_filters(
            select(Event),
            name=name,
            venue=venue,
            category=category,
            start_date=start_date,
            end_date=end_date,
            min_price=min_price,
            max_price=max_price,
        ).order_by(Event.date_time.asc())
        if offset > 0:
            stmt = stmt.offset(offset)
        if limit is not None:
            stmt = stmt.limit(limit)
        return list(self.db.execute(stmt).scalars().all())

    def count_search(
        self,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
    ) -> int:
        """Count matching upcoming events for pagination headers."""
        stmt = self._apply_search_filters(
            select(func.count()).select_from(Event),
            name=name,
            venue=venue,
            category=category,
            start_date=start_date,
            end_date=end_date,
            min_price=min_price,
            max_price=max_price,
        )
        return int(self.db.execute(stmt).scalar_one())
