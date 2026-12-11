"""Business logic service for ticket bookings, seat allocation, and cancellations."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal

from app.core.exceptions import (
    AuthorizationError,
    ConflictError,
    NotFoundError,
    ValidationDomainError,
)
from app.models.booking import Booking, BookingStatus
from app.models.event import Event, ensure_utc
from app.models.user import User
from app.repositories.booking_repo import BookingRepository
from app.repositories.event_repo import EventRepository


class BookingService:
    """Enforces booking, seat addition, and cancellation business rules."""

    def __init__(self, booking_repo: BookingRepository, event_repo: EventRepository) -> None:
        self.booking_repo = booking_repo
        self.event_repo = event_repo

    def book_tickets(self, user: User, event_id: int, tickets: int) -> Booking:
        """Book tickets for an upcoming event with atomic seat verification."""
        if tickets < 1:
            raise ValidationDomainError("Number of tickets must be at least 1.")

        event = self.event_repo.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found.")

        now = datetime.now(timezone.utc)
        if ensure_utc(event.date_time) <= now:
            raise ValidationDomainError("Cannot book tickets for an event that has already started or passed.")

        if tickets > event.seats_available:
            raise ValidationDomainError("Requested tickets exceed seats available.")

        total_price = float((Decimal(str(event.ticket_price)) * tickets).quantize(Decimal("0.01")))
        booking = self.booking_repo.create_booking_atomic(
            user_id=user.id,
            event_id=event.id,
            tickets=tickets,
            total_price=total_price,
        )
        if booking is None:
            raise ValidationDomainError("Insufficient seats available.")
        return booking

    def add_seats(self, event_id: int, seats: int) -> Event:
        """Add additional seats to an event."""
        if seats < 1:
            raise ValidationDomainError("Seats to add must be at least 1.")

        event = self.event_repo.get_by_id(event_id)
        if event is None:
            raise NotFoundError("Event not found.")

        updated = self.booking_repo.add_seats_atomic(event_id, seats)
        if updated is None:
            raise NotFoundError("Event not found.")
        return updated

    def list_user_bookings(
        self,
        user: User,
        *,
        limit: int | None = None,
        offset: int = 0,
    ) -> list[Booking]:
        """Return bookings belonging to the authenticated user with optional pagination."""
        return self.booking_repo.list_by_user(user.id, limit=limit, offset=offset)

    def count_user_bookings(self, user: User) -> int:
        """Return total booking count for the authenticated user."""
        return self.booking_repo.count_by_user(user.id)

    def cancel_booking(self, user: User, booking_id: int) -> Booking:
        """Cancel a user's own booking prior to event start and restore seats."""
        booking = self.booking_repo.get_by_id_with_event(booking_id)
        if booking is None:
            raise NotFoundError("Booking not found.")

        if booking.user_id != user.id:
            raise AuthorizationError("You may only cancel your own bookings.")

        if booking.status == BookingStatus.CANCELLED:
            raise ConflictError("Booking has already been cancelled.")

        now = datetime.now(timezone.utc)
        if ensure_utc(booking.event.date_time) <= now:
            raise ValidationDomainError("Cannot cancel a booking after the event has started.")

        cancelled = self.booking_repo.cancel_booking_atomic(booking)
        if cancelled is None:
            raise ConflictError("Booking has already been cancelled.")
        return cancelled
