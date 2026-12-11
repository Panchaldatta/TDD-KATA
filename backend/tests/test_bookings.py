"""TDD tests for Booking, Add-Seats, and Cancellation business rules."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def _create_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    event_code: str = "BOOK-01",
    seats_available: int = 10,
    ticket_price: float = 500.0,
    days_offset: int = 7,
) -> dict:
    dt = (datetime.now(timezone.utc) + timedelta(days=days_offset)).isoformat()
    resp = client.post(
        "/api/events",
        json={
            "event_code": event_code,
            "name": "Tech Summit",
            "venue": "Pune Hub",
            "category": "conference",
            "date_time": dt,
            "ticket_price": ticket_price,
            "seats_available": seats_available,
        },
        headers=admin_headers,
    )
    assert resp.status_code == 201
    return resp.json()


def test_booking_endpoints_require_authentication(client: TestClient) -> None:
    """All booking endpoints reject unauthenticated callers with 401."""
    assert client.post("/api/events/1/book", json={"tickets": 1}).status_code == 401
    assert client.post("/api/events/1/add-seats", json={"seats": 10}).status_code == 401
    assert client.get("/api/bookings/me").status_code == 401
    assert client.post("/api/bookings/1/cancel").status_code == 401


def test_successful_booking_decrements_seats_and_snapshots_price(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Booking tickets stores total_price at booking time and decrements seats_available."""
    event = _create_event(
        client,
        admin_headers,
        event_code="SNAP-01",
        seats_available=10,
        ticket_price=450.0,
    )

    book_resp = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 3},
        headers=user_headers,
    )
    assert book_resp.status_code == 201
    booking = book_resp.json()
    assert booking["tickets"] == 3
    assert float(booking["total_price"]) == 1350.0
    assert booking["status"] == "confirmed"
    assert booking["event_id"] == event["id"]

    # Seats available decreased by 3
    events_resp = client.get("/api/events", headers=user_headers)
    updated_event = next(e for e in events_resp.json() if e["id"] == event["id"])
    assert updated_event["seats_available"] == 7

    # Changing price later must not alter historical booking total_price
    client.put(
        f"/api/events/{event['id']}",
        json={
            "event_code": "SNAP-01",
            "name": "Tech Summit",
            "venue": "Pune Hub",
            "category": "conference",
            "date_time": updated_event["date_time"],
            "ticket_price": 900.0,
            "seats_available": 7,
        },
        headers=admin_headers,
    )
    my_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(my_bookings) == 1
    assert float(my_bookings[0]["total_price"]) == 1350.0


def test_booking_invalid_ticket_counts_do_not_change_seats(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Zero, negative, fractional, or over-capacity ticket counts are rejected cleanly."""
    event = _create_event(client, admin_headers, event_code="VAL-01", seats_available=5)

    for invalid_payload in [{"tickets": 0}, {"tickets": -2}, {"tickets": 1.5}, {"tickets": 6}]:
        resp = client.post(
            f"/api/events/{event['id']}/book",
            json=invalid_payload,
            headers=user_headers,
        )
        assert resp.status_code in (400, 422)

    events = client.get("/api/events", headers=user_headers).json()
    found = next(e for e in events if e["id"] == event["id"])
    assert found["seats_available"] == 5


def test_cannot_book_past_event(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Events whose date_time has already passed cannot be booked."""
    past_event = _create_event(
        client,
        admin_headers,
        event_code="PAST-BK-01",
        seats_available=20,
        days_offset=-1,
    )
    resp = client.post(
        f"/api/events/{past_event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    )
    assert resp.status_code == 400


def test_add_seats_admin_only(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Only admin can add seats to an event."""
    event = _create_event(client, admin_headers, event_code="SEAT-01", seats_available=10)

    forbidden = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 25},
        headers=user_headers,
    )
    assert forbidden.status_code == 403

    ok = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 25},
        headers=admin_headers,
    )
    assert ok.status_code == 200
    assert ok.json()["seats_available"] == 35


def test_my_bookings_isolated_per_user(
    client: TestClient,
    user_headers: dict[str, str],
    second_user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """GET /api/bookings/me returns only bookings made by the logged-in user."""
    event = _create_event(client, admin_headers, event_code="ISO-01", seats_available=20)
    client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers)
    client.post(f"/api/events/{event['id']}/book", json={"tickets": 4}, headers=second_user_headers)

    alice_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    bob_bookings = client.get("/api/bookings/me", headers=second_user_headers).json()
    assert len(alice_bookings) == 1 and alice_bookings[0]["tickets"] == 2
    assert len(bob_bookings) == 1 and bob_bookings[0]["tickets"] == 4


def test_cancel_booking_returns_seats_and_blocks_double_cancel(
    client: TestClient,
    user_headers: dict[str, str],
    second_user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Only booking owner can cancel once before event starts; seats are restored."""
    event = _create_event(client, admin_headers, event_code="CANC-01", seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 4},
        headers=user_headers,
    ).json()

    # Another user cannot cancel
    other_resp = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=second_user_headers,
    )
    assert other_resp.status_code == 403

    # Owner cancels successfully
    cancel_resp = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=user_headers,
    )
    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["status"] == "cancelled"

    # Seats restored to 10
    events = client.get("/api/events", headers=user_headers).json()
    restored = next(e for e in events if e["id"] == event["id"])
    assert restored["seats_available"] == 10

    # Double cancellation rejected and seats remain 10
    second_cancel = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=user_headers,
    )
    assert second_cancel.status_code == 409
    events_after = client.get("/api/events", headers=user_headers).json()
    assert next(e for e in events_after if e["id"] == event["id"])["seats_available"] == 10


def test_cannot_cancel_after_event_starts(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Cancellation is rejected if the event start time has passed."""
    event = _create_event(client, admin_headers, event_code="EXP-01", seats_available=10, days_offset=2)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()

    # Admin moves event date_time to the past (simulating event already started)
    client.put(
        f"/api/events/{event['id']}",
        json={
            "event_code": "EXP-01",
            "name": "Tech Summit",
            "venue": "Pune Hub",
            "category": "conference",
            "date_time": (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat(),
            "ticket_price": 500.0,
            "seats_available": 8,
        },
        headers=admin_headers,
    )

    resp = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert resp.status_code == 400


def test_bookings_me_pagination(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """GET /api/bookings/me supports optional limit/offset pagination and X-Total-Count."""
    event = _create_event(client, admin_headers, event_code="BKPG-01", seats_available=20, days_offset=3)
    for _ in range(3):
        res = client.post(
            f"/api/events/{event['id']}/book",
            json={"tickets": 1},
            headers=user_headers,
        )
        assert res.status_code == 201

    p1 = client.get("/api/bookings/me", params={"limit": 2, "offset": 0}, headers=user_headers)
    assert p1.status_code == 200
    assert p1.headers.get("X-Total-Count") == "3"
    assert len(p1.json()) == 2

    p2 = client.get("/api/bookings/me", params={"limit": 2, "offset": 2}, headers=user_headers)
    assert p2.status_code == 200
    assert p2.headers.get("X-Total-Count") == "3"
    assert len(p2.json()) == 1

    bad = client.get("/api/bookings/me", params={"offset": -1}, headers=user_headers)
    assert bad.status_code == 422
