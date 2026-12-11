"""Protected Booking and Seat Management API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.core.database import get_db
from app.models.user import User
from app.repositories.booking_repo import BookingRepository
from app.repositories.event_repo import EventRepository
from app.schemas.booking import AddSeatsRequest, BookingCreateRequest, BookingResponse
from app.schemas.event import EventResponse
from app.services.booking_service import BookingService

router = APIRouter(prefix="/api", tags=["Bookings"])


def _get_service(db: Session) -> BookingService:
    return BookingService(BookingRepository(db), EventRepository(db))


@router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event_tickets(
    event_id: int,
    payload: BookingCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    """Book one or more tickets for an upcoming event."""
    booking = _get_service(db).book_tickets(current_user, event_id, payload.tickets)
    return BookingResponse.model_validate(booking)


@router.post("/events/{event_id}/add-seats", response_model=EventResponse)
def add_event_seats(
    event_id: int,
    payload: AddSeatsRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> EventResponse:
    """Add additional seats to an event (Admin only)."""
    event = _get_service(db).add_seats(event_id, payload.seats)
    return EventResponse.model_validate(event)


@router.get("/bookings/me", response_model=list[BookingResponse])
def get_my_bookings(
    response: Response,
    limit: int | None = Query(default=None, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BookingResponse]:
    """Retrieve the authenticated user's bookings with optional pagination."""
    service = _get_service(db)
    bookings = service.list_user_bookings(current_user, limit=limit, offset=offset)
    response.headers["X-Total-Count"] = str(service.count_user_bookings(current_user))
    return [BookingResponse.model_validate(booking) for booking in bookings]


@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    """Cancel an active booking belonging to the authenticated user."""
    booking = _get_service(db).cancel_booking(current_user, booking_id)
    return BookingResponse.model_validate(booking)
