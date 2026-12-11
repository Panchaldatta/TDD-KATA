"""FastAPI dependencies for DB sessions, JWT authentication, CSRF, and RBAC."""

from __future__ import annotations

import secrets

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.exceptions import AuthenticationError, AuthorizationError
from app.core.security import TokenValidationError, decode_access_token
from app.models.user import User, UserRole
from app.repositories.user_repo import UserRepository

_STATE_CHANGING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def get_auth_cookie_name() -> str:
    """Use __Host- cookie prefix in production HTTPS, fallback in local HTTP dev."""
    settings = get_settings()
    return "__Host-access_token" if settings.app_env.lower() == "production" else "access_token"


def _extract_token(request: Request) -> tuple[str, bool]:
    """Return (jwt_token, used_cookie_auth) from Authorization header or HttpOnly cookie."""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.removeprefix("Bearer ").strip()
        if token:
            return token, False

    cookie_name = get_auth_cookie_name()
    cookie_token = request.cookies.get(cookie_name) or request.cookies.get("access_token")
    if cookie_token:
        return cookie_token, True

    raise AuthenticationError("Authentication credentials were not provided.")


def _verify_csrf_for_cookie_auth(request: Request) -> None:
    """Enforce Double-Submit CSRF validation for cookie-authenticated state changes."""
    if request.method.upper() not in _STATE_CHANGING_METHODS:
        return

    cookie_csrf = request.cookies.get("csrf_token", "")
    header_csrf = request.headers.get("X-CSRF-Token", "")
    if not cookie_csrf or not header_csrf or not secrets.compare_digest(cookie_csrf, header_csrf):
        raise AuthorizationError("Invalid or missing CSRF token.")


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    """Authenticate the current user from Bearer token or HttpOnly session cookie."""
    token, used_cookie = _extract_token(request)
    if used_cookie:
        _verify_csrf_for_cookie_auth(request)

    try:
        payload = decode_access_token(token)
    except TokenValidationError as exc:
        raise AuthenticationError(str(exc)) from exc

    sub = payload.get("sub")
    ver = payload.get("ver")
    if not isinstance(sub, str) or not sub.isdigit() or not isinstance(ver, int):
        raise AuthenticationError("Invalid authentication token payload.")

    user = UserRepository(db).get_by_id(int(sub))
    if user is None or user.token_version != ver:
        raise AuthenticationError("Session is no longer valid.")

    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Ensure the authenticated user has administrator privileges."""
    if current_user.role != UserRole.ADMIN:
        raise AuthorizationError("Administrator privileges are required for this action.")
    return current_user
