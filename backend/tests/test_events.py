"""TDD tests for Event management and search endpoints."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def _future_iso(days: int = 10, hours: int = 0) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days, hours=hours)).isoformat()


def _past_iso(days: int = 2) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()


def _sample_event_payload(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "event_code": "CONF-2026-01",
        "name": "PyCon India",
        "venue": "Bengaluru Convention Centre",
        "category": "conference",
        "date_time": _future_iso(days=15),
        "ticket_price": 1500.00,
        "seats_available": 100,
    }
    payload.update(overrides)
    return payload


def test_events_endpoints_require_authentication(client: TestClient) -> None:
    """All event endpoints reject unauthenticated requests with 401."""
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search").status_code == 401
    assert client.post("/api/events", json=_sample_event_payload()).status_code == 401
    assert client.put("/api/events/1", json=_sample_event_payload()).status_code == 401
    assert client.delete("/api/events/1").status_code == 401


def test_admin_can_create_event_and_regular_user_forbidden(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Only admin users can create events; standard users receive 403."""
    user_resp = client.post("/api/events", json=_sample_event_payload(), headers=user_headers)
    assert user_resp.status_code == 403

    admin_resp = client.post("/api/events", json=_sample_event_payload(), headers=admin_headers)
    assert admin_resp.status_code == 201
    data = admin_resp.json()
    assert data["event_code"] == "CONF-2026-01"
    assert data["name"] == "PyCon India"
    assert data["seats_available"] == 100
    assert float(data["ticket_price"]) == 1500.0


def test_create_duplicate_event_code_rejected(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    """No two events may share an event_code."""
    first = client.post("/api/events", json=_sample_event_payload(), headers=admin_headers)
    assert first.status_code == 201

    duplicate = client.post(
        "/api/events",
        json=_sample_event_payload(name="Different Event Name"),
        headers=admin_headers,
    )
    assert duplicate.status_code == 409


def test_list_upcoming_events_excludes_past_events(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """GET /api/events returns only upcoming events sorted chronologically."""
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="PAST-01",
            name="Old Concert",
            date_time=_past_iso(days=3),
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="LATER-02",
            name="Later Event",
            date_time=_future_iso(days=20),
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="SOON-01",
            name="Soon Event",
            date_time=_future_iso(days=5),
        ),
        headers=admin_headers,
    )

    resp = client.get("/api/events", headers=user_headers)
    assert resp.status_code == 200
    events = resp.json()
    codes = [e["event_code"] for e in events]
    assert codes == ["SOON-01", "LATER-02"]


def test_search_events_by_filters(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Search filters events by name, venue, category, date range, and price range."""
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="CONC-01",
            name="Arijit Live",
            venue="Mumbai Stadium",
            category="concert",
            date_time=_future_iso(days=10),
            ticket_price=2500.0,
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="SPRT-01",
            name="IPL Finals",
            venue="Ahmedabad Arena",
            category="sports",
            date_time=_future_iso(days=30),
            ticket_price=1200.0,
        ),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=_sample_event_payload(
            event_code="THTR-01",
            name="Hamlet Play",
            venue="Mumbai Theatre",
            category="theatre",
            date_time=_future_iso(days=5),
            ticket_price=600.0,
        ),
        headers=admin_headers,
    )

    by_name = client.get("/api/events/search", params={"name": "arijit"}, headers=user_headers)
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["CONC-01"]

    by_venue = client.get("/api/events/search", params={"venue": "mumbai"}, headers=user_headers)
    assert len(by_venue.json()) == 2

    by_category_price = client.get(
        "/api/events/search",
        params={"category": "sports", "min_price": 1000, "max_price": 1500},
        headers=user_headers,
    )
    assert [e["event_code"] for e in by_category_price.json()] == ["SPRT-01"]

    start = (datetime.now(timezone.utc) + timedelta(days=4)).isoformat()
    end = (datetime.now(timezone.utc) + timedelta(days=12)).isoformat()
    by_date = client.get(
        "/api/events/search",
        params={"start_date": start, "end_date": end},
        headers=user_headers,
    )
    assert {e["event_code"] for e in by_date.json()} == {"THTR-01", "CONC-01"}


def test_update_event_and_duplicate_code_validation(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Admin can update events; updating to an existing event_code fails with 409."""
    e1 = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="EVT-101"),
        headers=admin_headers,
    ).json()
    client.post(
        "/api/events",
        json=_sample_event_payload(event_code="EVT-102", name="Other"),
        headers=admin_headers,
    )

    # Regular user cannot update
    forbidden = client.put(
        f"/api/events/{e1['id']}",
        json=_sample_event_payload(event_code="EVT-101", name="Hacked"),
        headers=user_headers,
    )
    assert forbidden.status_code == 403

    # Admin cannot reuse another event's code
    conflict = client.put(
        f"/api/events/{e1['id']}",
        json=_sample_event_payload(event_code="EVT-102", name="Updated"),
        headers=admin_headers,
    )
    assert conflict.status_code == 409

    # Admin can update keeping own code
    ok = client.put(
        f"/api/events/{e1['id']}",
        json=_sample_event_payload(event_code="EVT-101", name="PyCon Updated", ticket_price=1800),
        headers=admin_headers,
    )
    assert ok.status_code == 200
    assert ok.json()["name"] == "PyCon Updated"
    assert float(ok.json()["ticket_price"]) == 1800.0


def test_delete_event_admin_only(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Only admin can delete an event."""
    created = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="DEL-01"),
        headers=admin_headers,
    ).json()

    assert client.delete(f"/api/events/{created['id']}", headers=user_headers).status_code == 403
    assert client.delete(f"/api/events/{created['id']}", headers=admin_headers).status_code == 200
    assert client.delete(f"/api/events/{created['id']}", headers=admin_headers).status_code == 404


def test_events_and_search_pagination(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """List and search endpoints support optional SQL limit/offset pagination with X-Total-Count."""
    for i in range(5):
        client.post(
            "/api/events",
            json=_sample_event_payload(
                event_code=f"PAGE-0{i + 1}",
                name=f"Concert {i + 1}",
                category="concert",
                date_time=_future_iso(days=i + 2),
            ),
            headers=admin_headers,
        )

    page1 = client.get("/api/events", params={"limit": 2, "offset": 0}, headers=user_headers)
    assert page1.status_code == 200
    assert page1.headers.get("X-Total-Count") == "5"
    assert [e["event_code"] for e in page1.json()] == ["PAGE-01", "PAGE-02"]

    page2 = client.get("/api/events", params={"limit": 2, "offset": 2}, headers=user_headers)
    assert page2.status_code == 200
    assert page2.headers.get("X-Total-Count") == "5"
    assert [e["event_code"] for e in page2.json()] == ["PAGE-03", "PAGE-04"]

    search_p = client.get(
        "/api/events/search",
        params={"category": "concert", "limit": 2, "offset": 4},
        headers=user_headers,
    )
    assert search_p.status_code == 200
    assert search_p.headers.get("X-Total-Count") == "5"
    assert [e["event_code"] for e in search_p.json()] == ["PAGE-05"]

    bad_limit = client.get("/api/events", params={"limit": 0}, headers=user_headers)
    assert bad_limit.status_code == 422


def test_event_custom_image_url_persisted_and_validated(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    """Admin can save safe HTTPS or data:image posters; unsafe XSS schemes are rejected."""
    tiny_png = (
        "data:image/png;base64,"
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
    )
    created = client.post(
        "/api/events",
        json={**_sample_event_payload(event_code="IMG-01"), "image_url": tiny_png},
        headers=admin_headers,
    )
    assert created.status_code == 201
    assert created.json()["image_url"] == tiny_png

    listed = client.get("/api/events", headers=user_headers).json()
    assert listed[0]["image_url"] == tiny_png

    # Reject javascript: and SVG data URIs cleanly
    for unsafe in ["javascript:alert(1)", "data:image/svg+xml;base64,PHN2Zz4="]:
        bad = client.post(
            "/api/events",
            json={**_sample_event_payload(event_code=f"BAD-{len(unsafe)}"), "image_url": unsafe},
            headers=admin_headers,
        )
        assert bad.status_code == 422


