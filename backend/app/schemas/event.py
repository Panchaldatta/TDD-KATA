"""Pydantic schemas for Event requests and responses."""

from __future__ import annotations

import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.event import ensure_utc

_SAFE_DATA_IMAGE_RE = re.compile(
    r"^data:image/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$",
    re.IGNORECASE,
)


def _validate_image_url(value: str | None) -> str | None:
    """Allow only safe HTTP(S), relative paths, or base64 raster data URIs."""
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    lower = cleaned.lower()
    if lower.startswith(("https://", "http://", "/images/", "/")) and not lower.startswith("//"):
        return cleaned
    if _SAFE_DATA_IMAGE_RE.match(cleaned):
        return cleaned
    raise ValueError("Poster must be a valid HTTP(S) image URL or uploaded PNG/JPEG/WEBP file.")


class EventCreate(BaseModel):
    """Payload to create a new event."""

    event_code: str = Field(..., min_length=2, max_length=50)
    name: str = Field(..., min_length=2, max_length=200)
    venue: str = Field(..., min_length=2, max_length=200)
    category: str = Field(..., min_length=2, max_length=80)
    date_time: datetime
    ticket_price: float = Field(..., ge=0)
    seats_available: int = Field(..., ge=0)
    image_url: str | None = Field(default=None, max_length=2_000_000)

    @field_validator("event_code", "name", "venue", "category")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field must not be blank.")
        return cleaned

    @field_validator("image_url")
    @classmethod
    def validate_image(cls, value: str | None) -> str | None:
        return _validate_image_url(value)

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
    image_url: str | None = None
    created_at: datetime

    @field_validator("date_time", "created_at")
    @classmethod
    def ensure_timezone(cls, value: datetime) -> datetime:
        return ensure_utc(value)
