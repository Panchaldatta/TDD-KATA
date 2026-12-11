"""TDD tests for authentication endpoints and security guarantees."""

from __future__ import annotations

import base64
import json

from fastapi.testclient import TestClient


def test_register_user_success(client: TestClient) -> None:
    """Registering a valid user creates an account, returns JWT, and sets HttpOnly cookie."""
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Priya Sharma",
            "email": "priya@example.com",
            "password": "my-very-strong pass 2026!",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["token_type"] == "bearer"
    assert isinstance(data["access_token"], str) and len(data["access_token"]) > 20
    assert data["user"]["email"] == "priya@example.com"
    assert data["user"]["name"] == "Priya Sharma"
    assert data["user"]["role"] == "user"
    assert "password_hash" not in data["user"]
    assert "password" not in data["user"]
    # Security headers and HttpOnly session cookie
    assert response.headers.get("x-content-type-options") == "nosniff"
    assert response.headers.get("x-frame-options") == "DENY"
    set_cookie = response.headers.get("set-cookie", "")
    assert "HttpOnly" in set_cookie or "httponly" in set_cookie.lower()


def test_register_duplicate_email_rejected(client: TestClient) -> None:
    """Registering twice with the same email returns 409 Conflict."""
    payload = {
        "name": "User One",
        "email": "dup@example.com",
        "password": "ValidPassword123!",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post("/api/auth/register", json=payload)
    assert second.status_code == 409


def test_register_weak_password_rejected(client: TestClient) -> None:
    """Passwords shorter than 8 characters are rejected."""
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Weak Pass",
            "email": "weak@example.com",
            "password": "short",
        },
    )
    assert response.status_code == 422


def test_register_ignores_privilege_escalation_role(client: TestClient) -> None:
    """Public registration must never grant admin role even if requested."""
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Attacker",
            "email": "attacker@example.com",
            "password": "StrongPassword!123",
            "role": "admin",
        },
    )
    assert response.status_code == 201
    assert response.json()["user"]["role"] == "user"


def test_login_success_and_me_endpoint(client: TestClient) -> None:
    """User can register, login, and access /api/auth/me with Bearer token."""
    client.post(
        "/api/auth/register",
        json={
            "name": "Rahul Verma",
            "email": "rahul@example.com",
            "password": "CorrectHorseBatteryStaple!",
        },
    )
    login_resp = client.post(
        "/api/auth/login",
        json={
            "email": "rahul@example.com",
            "password": "CorrectHorseBatteryStaple!",
        },
    )
    assert login_resp.status_code == 200
    token = login_resp.json()["access_token"]

    me_resp = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == "rahul@example.com"


def test_login_invalid_credentials_returns_401(client: TestClient) -> None:
    """Wrong password and unknown email both return 401 with generic error."""
    client.post(
        "/api/auth/register",
        json={
            "name": "Valid User",
            "email": "valid@example.com",
            "password": "ValidPassword123!",
        },
    )
    wrong_pw = client.post(
        "/api/auth/login",
        json={"email": "valid@example.com", "password": "WrongPassword123!"},
    )
    unknown_email = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "ValidPassword123!"},
    )
    assert wrong_pw.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_pw.json()["detail"] == unknown_email.json()["detail"]


def test_jwt_none_algorithm_rejected(client: TestClient) -> None:
    """Unsigned alg=none JWT tokens must be strictly rejected."""
    header = base64.urlsafe_b64encode(json.dumps({"alg": "none", "typ": "JWT"}).encode()).rstrip(b"=").decode()
    payload = base64.urlsafe_b64encode(json.dumps({"sub": "1", "role": "admin"}).encode()).rstrip(b"=").decode()
    forged = f"{header}.{payload}."

    resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {forged}"})
    assert resp.status_code == 401


def test_logout_invalidates_active_token(client: TestClient) -> None:
    """Logging out revokes previously issued tokens via token_version rotation."""
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Logout User",
            "email": "logout@example.com",
            "password": "StrongPassword!123",
        },
    )
    token = reg.json()["access_token"]

    logout_resp = client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert logout_resp.status_code == 200

    me_after = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_after.status_code == 401


def test_cookie_auth_requires_csrf_on_state_change(client: TestClient) -> None:
    """Cookie-based authentication requires matching X-CSRF-Token on POST requests."""
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Cookie User",
            "email": "cookie@example.com",
            "password": "StrongPassword!123",
        },
    )
    assert reg.status_code == 201
    csrf_cookie = client.cookies.get("csrf_token")
    assert csrf_cookie

    # GET works with cookie automatically
    me_resp = client.get("/api/auth/me")
    assert me_resp.status_code == 200

    # State-changing POST without CSRF header must fail with 403
    logout_no_csrf = client.post("/api/auth/logout")
    assert logout_no_csrf.status_code == 403

    # State-changing POST with matching X-CSRF-Token header succeeds
    logout_with_csrf = client.post(
        "/api/auth/logout",
        headers={"X-CSRF-Token": csrf_cookie},
    )
    assert logout_with_csrf.status_code == 200
