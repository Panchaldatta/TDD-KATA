"""TDD tests for Admin Analytics & Bookings Telemetry endpoint."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def test_admin_analytics_requires_admin_role(
    client: TestClient,
    user_headers: dict[str, str],
) -> None:
    """Unauthenticated gets 401; standard user gets 403 Forbidden."""
    unauth = client.get("/api/admin/analytics")
    assert unauth.status_code == 401

    forbidden = client.get("/api/admin/analytics", headers=user_headers)
    assert forbidden.status_code == 403


def test_admin_analytics_computes_real_revenue_sales_and_bookings(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
    second_user_headers: dict[str, str],
) -> None:
    """Analytics reflects confirmed revenue, cancellations, category breakdown, and leaderboard."""
    future_a = (datetime.now(timezone.utc) + timedelta(days=6)).isoformat()
    future_b = (datetime.now(timezone.utc) + timedelta(days=10)).isoformat()

    evt_a = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "event_code": "ANL-CNC-01",
            "name": "Neon Synth Tour",
            "venue": "Indiranagar Dome",
            "category": "concert",
            "date_time": future_a,
            "ticket_price": 1500.0,
            "seats_available": 10,
        },
    )
    assert evt_a.status_code == 201
    event_a_id = evt_a.json()["id"]

    evt_b = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "event_code": "ANL-SPT-02",
            "name": "Grand Slam Exhibition",
            "venue": "National Stadium",
            "category": "sports",
            "date_time": future_b,
            "ticket_price": 800.0,
            "seats_available": 5,
        },
    )
    assert evt_b.status_code == 201
    event_b_id = evt_b.json()["id"]

    # Confirmed booking #1: 4 tickets * 1500 = 6000
    b1 = client.post(
        f"/api/events/{event_a_id}/book",
        headers=user_headers,
        json={"tickets": 4},
    )
    assert b1.status_code == 201

    # Confirmed booking #2 (later cancelled): 2 tickets * 800 = 1600
    b2 = client.post(
        f"/api/events/{event_b_id}/book",
        headers=second_user_headers,
        json={"tickets": 2},
    )
    assert b2.status_code == 201
    cancel_res = client.post(
        f"/api/bookings/{b2.json()['id']}/cancel",
        headers=second_user_headers,
    )
    assert cancel_res.status_code == 200

    # Confirmed booking #3 on event_b: 5 tickets * 800 = 4000 (sells out event_b)
    b3 = client.post(
        f"/api/events/{event_b_id}/book",
        headers=user_headers,
        json={"tickets": 5},
    )
    assert b3.status_code == 201

    res = client.get("/api/admin/analytics", headers=admin_headers)
    assert res.status_code == 200
    data = res.json()

    assert data["total_events"] == 2
    assert data["upcoming_events"] == 2
    assert data["total_seats_available"] == 6  # 6 left on A, 0 left on B
    assert data["sold_out_events"] == 1
    assert data["gross_revenue"] == 10000.0
    assert data["refunded_amount"] == 1600.0
    assert data["confirmed_bookings"] == 2
    assert data["cancelled_bookings"] == 1
    assert data["tickets_sold"] == 9  # 4 + 5
    assert data["registered_users"] == 3  # regular, second, admin
    assert data["sell_through_rate"] == 60.0  # 9 sold / (9 sold + 6 left) = 60%

    by_cat = {row["category"]: row for row in data["category_breakdown"]}
    assert by_cat["concert"]["tickets_sold"] == 4
    assert by_cat["concert"]["revenue"] == 6000.0
    assert by_cat["sports"]["tickets_sold"] == 5
    assert by_cat["sports"]["revenue"] == 4000.0

    # Top events ranked by revenue descending
    assert data["top_events"][0]["event_code"] == "ANL-CNC-01"
    assert data["top_events"][0]["revenue"] == 6000.0
    assert data["top_events"][1]["event_code"] == "ANL-SPT-02"
    assert data["top_events"][1]["sell_through_pct"] == 100.0

    # Recent bookings contains all 3 ledger entries with masked emails
    assert len(data["recent_bookings"]) == 3
    assert all("***@" in row["customer_email"] for row in data["recent_bookings"])

    # 7-day trend includes today's confirmed bookings
    assert len(data["daily_trend"]) == 7
    assert sum(day["revenue"] for day in data["daily_trend"]) == 10000.0
    assert sum(day["tickets_sold"] for day in data["daily_trend"]) == 9
