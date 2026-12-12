"""Business aggregation service computing real-time Admin Studio analytics."""

from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User
from app.schemas.admin import (
    AdminAnalyticsResponse,
    AdminCategoryMetric,
    AdminDailyTrendPoint,
    AdminRecentBooking,
    AdminTopEventMetric,
)

STANDARD_CATEGORIES = ("concert", "conference", "sports", "theatre")


def _utc(dt: datetime) -> datetime:
    """Normalize SQLite naive datetimes cleanly to UTC-aware timestamps."""
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def _mask_email(email: str) -> str:
    """Mask email local part before returning customer records to admin UI."""
    if "@" not in email:
        return "***"
    local, domain = email.split("@", 1)
    visible = local[: min(2, len(local))]
    return f"{visible}***@{domain}"


class AdminAnalyticsService:
    """Computes live revenue, occupancy, trends, and booking ledger metrics."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_analytics(self) -> AdminAnalyticsResponse:
        """Aggregate real event, booking, and user records into Studio metrics."""
        now = datetime.now(timezone.utc)
        events = list(self.db.execute(select(Event)).scalars().all())
        bookings = list(
            self.db.execute(
                select(Booking)
                .options(joinedload(Booking.event), joinedload(Booking.user))
                .order_by(Booking.booked_at.desc(), Booking.id.desc())
            )
            .scalars()
            .all()
        )
        registered_users = int(
            self.db.execute(select(func.count()).select_from(User)).scalar_one()
        )

        upcoming_events = [e for e in events if _utc(e.date_time) > now]
        total_seats_available = sum(e.seats_available for e in upcoming_events)
        sold_out_events = sum(1 for e in upcoming_events if e.seats_available == 0)

        confirmed = [b for b in bookings if b.status == BookingStatus.CONFIRMED]
        cancelled = [b for b in bookings if b.status == BookingStatus.CANCELLED]

        gross_revenue = round(sum(float(b.total_price) for b in confirmed), 2)
        refunded_amount = round(sum(float(b.total_price) for b in cancelled), 2)
        tickets_sold = sum(b.tickets for b in confirmed)

        total_capacity = tickets_sold + total_seats_available
        sell_through_rate = (
            round((tickets_sold / total_capacity) * 100, 1) if total_capacity > 0 else 0.0
        )

        # Per-event confirmed sales totals
        sold_by_event: dict[int, int] = defaultdict(int)
        rev_by_event: dict[int, float] = defaultdict(float)
        for b in confirmed:
            sold_by_event[b.event_id] += b.tickets
            rev_by_event[b.event_id] += float(b.total_price)

        # Category rollup (preserving core categories even when 0)
        category_stats: dict[str, dict[str, float | int]] = {
            cat: {"event_count": 0, "seats_available": 0, "tickets_sold": 0, "revenue": 0.0}
            for cat in STANDARD_CATEGORIES
        }
        for e in upcoming_events:
            cat_key = e.category.lower()
            bucket = category_stats.setdefault(
                cat_key,
                {"event_count": 0, "seats_available": 0, "tickets_sold": 0, "revenue": 0.0},
            )
            bucket["event_count"] = int(bucket["event_count"]) + 1
            bucket["seats_available"] = int(bucket["seats_available"]) + e.seats_available
            bucket["tickets_sold"] = int(bucket["tickets_sold"]) + sold_by_event[e.id]
            bucket["revenue"] = round(float(bucket["revenue"]) + rev_by_event[e.id], 2)

        category_breakdown = [
            AdminCategoryMetric(
                category=cat,
                event_count=int(vals["event_count"]),
                seats_available=int(vals["seats_available"]),
                tickets_sold=int(vals["tickets_sold"]),
                revenue=float(vals["revenue"]),
            )
            for cat, vals in category_stats.items()
        ]

        # Event leaderboard ordered by revenue descending, then tickets sold
        top_events_rows: list[AdminTopEventMetric] = []
        for e in events:
            sold = sold_by_event[e.id]
            rev = round(rev_by_event[e.id], 2)
            denom = sold + e.seats_available
            sell_pct = round((sold / denom) * 100, 1) if denom > 0 else 0.0
            top_events_rows.append(
                AdminTopEventMetric(
                    event_id=e.id,
                    event_code=e.event_code,
                    name=e.name,
                    venue=e.venue,
                    category=e.category,
                    image_url=e.image_url,
                    ticket_price=float(e.ticket_price),
                    seats_available=e.seats_available,
                    tickets_sold=sold,
                    revenue=rev,
                    sell_through_pct=sell_pct,
                )
            )
        top_events_rows.sort(
            key=lambda row: (-row.revenue, -row.tickets_sold, row.seats_available)
        )

        # 7-day rolling daily sales trend (inclusive of today UTC)
        today_utc = now.date()
        trend_days = [today_utc - timedelta(days=offset) for offset in range(6, -1, -1)]
        daily_rev: dict[str, float] = {d.isoformat(): 0.0 for d in trend_days}
        daily_tickets: dict[str, int] = {d.isoformat(): 0 for d in trend_days}
        daily_orders: dict[str, int] = {d.isoformat(): 0 for d in trend_days}
        for b in confirmed:
            day_key = _utc(b.booked_at).date().isoformat()
            if day_key in daily_rev:
                daily_rev[day_key] = round(daily_rev[day_key] + float(b.total_price), 2)
                daily_tickets[day_key] += b.tickets
                daily_orders[day_key] += 1

        daily_trend = [
            AdminDailyTrendPoint(
                date=d.isoformat(),
                tickets_sold=daily_tickets[d.isoformat()],
                revenue=daily_rev[d.isoformat()],
                bookings_count=daily_orders[d.isoformat()],
            )
            for d in trend_days
        ]

        recent_bookings = [
            AdminRecentBooking(
                id=b.id,
                customer_name=b.user.name if b.user else f"User #{b.user_id}",
                customer_email=_mask_email(b.user.email) if b.user else "***",
                event_id=b.event_id,
                event_code=b.event.event_code if b.event else f"EVT-{b.event_id}",
                event_name=b.event.name if b.event else "Deleted Event",
                tickets=b.tickets,
                total_price=float(b.total_price),
                status=b.status.value,
                booked_at=b.booked_at,
            )
            for b in bookings[:30]
        ]

        return AdminAnalyticsResponse(
            total_events=len(events),
            upcoming_events=len(upcoming_events),
            total_seats_available=total_seats_available,
            sold_out_events=sold_out_events,
            gross_revenue=gross_revenue,
            refunded_amount=refunded_amount,
            confirmed_bookings=len(confirmed),
            cancelled_bookings=len(cancelled),
            tickets_sold=tickets_sold,
            registered_users=registered_users,
            sell_through_rate=sell_through_rate,
            category_breakdown=category_breakdown,
            top_events=top_events_rows[:8],
            daily_trend=daily_trend,
            recent_bookings=recent_bookings,
        )
