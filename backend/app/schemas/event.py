"""Pydantic schemas for Event requests and responses."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.event import ensure_utc


class EventCreate(BaseModel):
    """Payload to create a new event."""

    event_code: str = Field(..., min_length=2, max_length=50)
    name: str = Field(..., min_length=2, max_length=200)
    venue: str = Field(..., min_length=2, max_length=200)
    category: str = Field(..., min_length=2, max_length=80)
    date_time: datetime
    ticket_price: float = Field(..., ge=0)
    seats_available: int = Field(..., ge=0)

    @field_validator("event_code", "name", "venue", "category")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field must not be blank.")
        return cleaned

    @field_validator("date_time")
    @classmethod
    def normalize_dt(cls, value: datetime) -> datetime:
        return ensure_utc(value)


class EventUpdate(EventCreate):
    """Payload to update an existing event."""


class EventResponse(BaseModel):
    """Public event representation."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: float
    seats_available: int
    created_at: datetime

    @field_validator("date_time", "created_at")
    @classmethod
    def ensure_timezone(cls, value: datetime) -> datetime:
        return ensure_utc(value)
