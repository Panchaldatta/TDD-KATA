"""Pydantic schemas for booking and seat-management endpoints."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator

from app.models.booking import BookingStatus
from app.models.event import ensure_utc


class BookingCreateRequest(BaseModel):
    """Request body for booking tickets."""

    tickets: StrictInt = Field(..., ge=1)


class AddSeatsRequest(BaseModel):
    """Request body for adding seats to an event."""

    seats: StrictInt = Field(..., ge=1)


class EventSummaryResponse(BaseModel):
    """Compact event summary nested inside booking responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: float
    image_url: str | None = None

    @field_validator("date_time")
    @classmethod
    def ensure_timezone(cls, value: datetime) -> datetime:
        return ensure_utc(value)


class BookingResponse(BaseModel):
    """Public representation of a booking record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: float
    booked_at: datetime
    status: BookingStatus
    event: EventSummaryResponse | None = None

    @field_validator("booked_at")
    @classmethod
    def ensure_timezone(cls, value: datetime) -> datetime:
        return ensure_utc(value)
