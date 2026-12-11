"""Business logic service for Event management."""

from __future__ import annotations

from datetime import datetime

from app.core.exceptions import ConflictError, NotFoundError
from app.models.event import Event
from app.repositories.event_repo import EventRepository
from app.schemas.event import EventCreate, EventUpdate


class EventService:
    """Enforces business rules for creating, updating, deleting, and searching events."""

    def __init__(self, event_repo: EventRepository) -> None:
        self.event_repo = event_repo

    def create_event(self, payload: EventCreate) -> Event:
        """Create a new event while enforcing unique event_code."""
        if self.event_repo.get_by_code(payload.event_code) is not None:
            raise ConflictError(f"Event code '{payload.event_code}' already exists.")
        return self.event_repo.create(**payload.model_dump())

    def list_upcoming_events(
        self,
        *,
        limit: int | None = None,
        offset: int = 0,
    ) -> list[Event]:
        """Return upcoming events with optional pagination."""
        return self.event_repo.list_upcoming(limit=limit, offset=offset)

    def count_upcoming_events(self) -> int:
        """Return count of upcoming events."""
        return self.event_repo.count_upcoming()

    def search_events(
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
        """Search upcoming events by optional criteria and pagination."""
        return self.event_repo.search(
            name=name,
            venue=venue,
            category=category,
            start_date=start_date,
            end_date=end_date,
            min_price=min_price,
            max_price=max_price,
            limit=limit,
            offset=offset,
        )

    def count_search_events(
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
        """Return total count of matching upcoming events."""
        return self.event_repo.count_search(
            name=name,
            venue=venue,
            category=category,
            start_date=start_date,
            end_date=end_date,
            min_price=min_price,
            max_price=max_price,
        )

    def update_event(self, event_id: int, payload: EventUpdate) -> Event:
        """Update an existing event while enforcing unique event_code."""
        event = self.event_repo.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found.")

        existing_with_code = self.event_repo.get_by_code(payload.event_code)
        if existing_with_code is not None and existing_with_code.id != event.id:
            raise ConflictError(f"Event code '{payload.event_code}' already exists.")

        return self.event_repo.update(event, **payload.model_dump())

    def delete_event(self, event_id: int) -> None:
        """Delete an existing event."""
        event = self.event_repo.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found.")
        self.event_repo.delete(event)
