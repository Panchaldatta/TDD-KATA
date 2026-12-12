"""Application configuration with secure secret resolution."""

from __future__ import annotations

import logging
import os
import secrets
from functools import lru_cache
from pathlib import Path
from typing import Annotated

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

logger = logging.getLogger(__name__)

_SECRET_FILE = Path(__file__).resolve().parents[2] / "jwt_secret.txt"


def resolve_jwt_secret(app_env: str, env_secret: str | None = None) -> str:
    """Resolve JWT signing key from env, local dev file, or ephemeral CSPRNG.

    Production environments fail closed if JWT_SECRET_KEY is not configured.
    """
    candidate = (env_secret or os.getenv("JWT_SECRET_KEY") or "").strip()
    if candidate:
        return candidate

    if app_env.lower() == "production":
        raise RuntimeError(
            "JWT_SECRET_KEY environment variable must be set in production."
        )

    if _SECRET_FILE.exists():
        file_secret = _SECRET_FILE.read_text(encoding="utf-8").strip()
        if file_secret:
            return file_secret

    logger.warning(
        "JWT_SECRET_KEY not configured; generating ephemeral cryptographic secret. "
        "Tokens will be instance-isolated and invalidated on restart."
    )
    ephemeral = secrets.token_hex(32)
    return ephemeral


class Settings(BaseSettings):
    """Typed application settings loaded from environment variables."""

    app_name: str = "Event Ticket Booking System"
    app_env: str = "development"
    database_url: str = "sqlite:///./event_booking.db"
    jwt_secret_key: str = ""
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    cors_origins: Annotated[list[str], NoDecode] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    rate_limit_requests: int = 120
    rate_limit_window_seconds: int = 60

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        """Parse comma-separated CORS origins and reject wildcard '*'."""
        if isinstance(value, str):
            origins = [item.strip() for item in value.split(",") if item.strip()]
        else:
            origins = list(value)
        if "*" in origins:
            raise ValueError("Wildcard '*' is not allowed in CORS_ORIGINS.")
        return origins

    def model_post_init(self, __context: object) -> None:
        if os.getenv("VERCEL") and self.database_url == "sqlite:///./event_booking.db":
            self.database_url = "sqlite:////tmp/event_booking.db"
        if not self.jwt_secret_key:
            self.jwt_secret_key = resolve_jwt_secret(self.app_env, self.jwt_secret_key)


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
