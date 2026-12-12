"""FastAPI application entry point with security middleware and routes."""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import func, inspect, select, text

from app.api.routes.admin import router as admin_router
from app.api.routes.auth import router as auth_router
from app.api.routes.bookings import router as bookings_router
from app.api.routes.events import router as events_router
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.exceptions import DomainError
from app.core.security import SlidingWindowRateLimiter
from app.models.user import User

logger = logging.getLogger(__name__)
settings = get_settings()
_db_ready = False


def _ensure_database_initialized() -> None:
    """Create database tables once and optionally seed an empty serverless demo database."""
    global _db_ready
    if _db_ready or settings.app_env.lower() == "test":
        return
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if inspector.has_table("events"):
        existing_cols = {col["name"] for col in inspector.get_columns("events")}
        if "image_url" not in existing_cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE events ADD COLUMN image_url TEXT"))
    if os.getenv("SEED_ON_EMPTY", "").lower() == "true":
        from app.seed import seed_database

        db = SessionLocal()
        try:
            user_count = int(db.execute(select(func.count()).select_from(User)).scalar_one())
            if user_count == 0:
                seed_database(db)
        finally:
            db.close()
    _db_ready = True


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure database tables exist during non-test application startup."""
    _ensure_database_initialized()
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    lifespan=lifespan,
)

_rate_limiter = SlidingWindowRateLimiter(
    max_requests=settings.rate_limit_requests,
    window_seconds=settings.rate_limit_window_seconds,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-CSRF-Token"],
    expose_headers=["X-Total-Count"],
)


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    """Enforce rate limiting and defensive security headers on every response."""
    _ensure_database_initialized()
    client_ip = request.client.host if request.client else "unknown"
    if not _rate_limiter.allow(client_ip):
        return JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={"detail": "Too many requests. Please try again later."},
        )

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; object-src 'none'; frame-ancestors 'none';"
    )
    return response


@app.exception_handler(DomainError)
async def domain_error_handler(_request: Request, exc: DomainError) -> JSONResponse:
    """Translate domain errors into clean HTTP responses without leaking internals."""
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


@app.exception_handler(Exception)
async def unhandled_error_handler(_request: Request, exc: Exception) -> JSONResponse:
    """Log unexpected server errors privately and return a generic client error."""
    logger.exception("Unhandled server exception: %s", type(exc).__name__)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An unexpected internal error occurred."},
    )


@app.get("/api/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """Health probe endpoint."""
    return {"status": "ok"}


app.include_router(admin_router)
app.include_router(auth_router)
app.include_router(events_router)
app.include_router(bookings_router)
