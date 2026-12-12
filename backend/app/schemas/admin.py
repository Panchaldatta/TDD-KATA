"""Pydantic schemas for Admin Analytics & Telemetry endpoints."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class AdminCategoryMetric(BaseModel):
    """Per-category seat inventory, confirmed ticket volume, and revenue."""

    category: str
    event_count: int
    seats_available: int
    tickets_sold: int
    revenue: float


class AdminTopEventMetric(BaseModel):
    """Event performance summary ranked for organizer leaderboard."""

    event_id: int
    event_code: str
    name: str
    venue: str
    category: str
    image_url: str | None = None
    ticket_price: float
    seats_available: int
    tickets_sold: int
    revenue: float
    sell_through_pct: float


class AdminDailyTrendPoint(BaseModel):
    """Daily confirmed ticket and revenue rollup for trend visualization."""

    date: str
    tickets_sold: int
    revenue: float
    bookings_count: int


class AdminRecentBooking(BaseModel):
    """Recent customer booking entry with privacy-masked customer email."""

    id: int
    customer_name: str
    customer_email: str
    event_id: int
    event_code: str
    event_name: str
    tickets: int
    total_price: float
    status: str
    booked_at: datetime


class AdminAnalyticsResponse(BaseModel):
    """Complete live telemetry payload for EventPulse Admin Studio."""

    total_events: int
    upcoming_events: int
    total_seats_available: int
    sold_out_events: int
    gross_revenue: float
    refunded_amount: float
    confirmed_bookings: int
    cancelled_bookings: int
    tickets_sold: int
    registered_users: int
    sell_through_rate: float
    category_breakdown: list[AdminCategoryMetric]
    top_events: list[AdminTopEventMetric]
    daily_trend: list[AdminDailyTrendPoint]
    recent_bookings: list[AdminRecentBooking]
