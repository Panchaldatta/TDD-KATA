"""Repository for atomic booking and seat-inventory persistence operations."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking, BookingStatus
from app.models.event import Event


class BookingRepository:
    """Encapsulates transactional SQLAlchemy operations for Bookings."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id_with_event(self, booking_id: int) -> Booking | None:
        """Fetch a booking by ID eagerly loading its associated event."""
        stmt = (
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.id == booking_id)
        )
        return self.db.execute(stmt).scalar_one_or_none()

    def list_by_user(
        self,
        user_id: int,
        *,
        limit: int | None = None,
        offset: int = 0,
    ) -> list[Booking]:
        """List bookings belonging to a specific user, newest first, with optional pagination."""
        stmt = (
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
        if offset > 0:
            stmt = stmt.offset(offset)
        if limit is not None:
            stmt = stmt.limit(limit)
        return list(self.db.execute(stmt).scalars().all())

    def count_by_user(self, user_id: int) -> int:
        """Count total bookings belonging to a user."""
        stmt = select(func.count()).select_from(Booking).where(Booking.user_id == user_id)
        return int(self.db.execute(stmt).scalar_one())

    def create_booking_atomic(
        self,
        *,
        user_id: int,
        event_id: int,
        tickets: int,
        total_price: float,
    ) -> Booking | None:
        """Atomically decrement event seats and insert a confirmed booking.

        Returns None if seats_available became insufficient concurrently.
        """
        dec_stmt = (
            update(Event)
            .where(Event.id == event_id, Event.seats_available >= tickets)
            .values(seats_available=Event.seats_available - tickets)
        )
        result = self.db.execute(dec_stmt)
        if result.rowcount != 1:
            self.db.rollback()
            return None

        booking = Booking(
            user_id=user_id,
            event_id=event_id,
            tickets=tickets,
            total_price=total_price,
            booked_at=datetime.now(timezone.utc),
            status=BookingStatus.CONFIRMED,
        )
        self.db.add(booking)
        self.db.commit()
        return self.get_by_id_with_event(booking.id)

    def add_seats_atomic(self, event_id: int, seats: int) -> Event | None:
        """Atomically increase seats_available on an event."""
        inc_stmt = (
            update(Event)
            .where(Event.id == event_id)
            .values(seats_available=Event.seats_available + seats)
        )
        result = self.db.execute(inc_stmt)
        if result.rowcount != 1:
            self.db.rollback()
            return None
        self.db.commit()
        event = self.db.get(Event, event_id)
        if event is not None:
            self.db.refresh(event)
        return event

    def cancel_booking_atomic(self, booking: Booking) -> Booking | None:
        """Atomically mark a confirmed booking as cancelled and restore event seats."""
        cancel_stmt = (
            update(Booking)
            .where(Booking.id == booking.id, Booking.status == BookingStatus.CONFIRMED)
            .values(status=BookingStatus.CANCELLED)
        )
        result = self.db.execute(cancel_stmt)
        if result.rowcount != 1:
            self.db.rollback()
            return None

        restore_stmt = (
            update(Event)
            .where(Event.id == booking.event_id)
            .values(seats_available=Event.seats_available + booking.tickets)
        )
        self.db.execute(restore_stmt)
        self.db.commit()
        self.db.expire_all()
        return self.get_by_id_with_event(booking.id)
