"""Cryptographic password hashing, JWT management, and API rate limiting."""

from __future__ import annotations

import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from jose import JWTError, jwt

from app.core.config import get_settings

_password_hasher = PasswordHasher()


class TokenValidationError(Exception):
    """Raised when a JWT fails signature, algorithm, or expiration validation."""


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2id with a unique per-user salt."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against a stored Argon2id hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except VerifyMismatchError:
        return False


def create_access_token(
    subject: str,
    role: str,
    token_version: int,
    expires_delta: timedelta | None = None,
) -> str:
    """Create a signed HS256 JWT with explicit expiration and token version."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expire = now + (
        expires_delta
        if expires_delta is not None
        else timedelta(minutes=settings.access_token_expire_minutes)
    )
    payload = {
        "sub": subject,
        "role": role,
        "ver": token_version,
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict[str, object]:
    """Validate and decode a JWT using a hardcoded expected signing algorithm."""
    settings = get_settings()
    try:
        header = jwt.get_unverified_header(token)
        # Explicitly reject 'none' or mismatched algorithms before verification.
        if header.get("alg") != settings.jwt_algorithm:
            raise TokenValidationError("Unsupported JWT algorithm.")

        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
            options={"require_exp": True, "require_sub": True},
        )
        return payload
    except JWTError as exc:
        raise TokenValidationError("Invalid or expired authentication token.") from exc


def generate_csrf_token() -> str:
    """Generate a cryptographically random CSRF double-submit token."""
    return secrets.token_urlsafe(32)


class SlidingWindowRateLimiter:
    """In-memory per-client sliding-window rate limiter."""

    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, client_key: str) -> bool:
        """Return True if the request is within rate limits, False otherwise."""
        now = time.monotonic()
        cutoff = now - self.window_seconds
        bucket = self._buckets[client_key]
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= self.max_requests:
            return False
        bucket.append(now)
        return True
