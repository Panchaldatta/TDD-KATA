"""Pytest fixtures using a real file-based database (SQLite file or TEST_DATABASE_URL)."""

from __future__ import annotations

import os
import secrets
from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

# Ensure test settings are configured before importing application modules.
TEST_DB_PATH = Path(__file__).resolve().parent / "test_event_booking.db"
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("JWT_SECRET_KEY", secrets.token_hex(32))
os.environ.setdefault(
    "DATABASE_URL",
    os.getenv("TEST_DATABASE_URL", f"sqlite:///{TEST_DB_PATH.as_posix()}"),
)

from app.core.config import get_settings
from app.core.database import Base, create_db_engine, get_db
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models.user import User, UserRole


@pytest.fixture(scope="session")
def test_engine():
    """Create a real file-based (or PostgreSQL) test database engine for the session."""
    get_settings.cache_clear()
    settings = get_settings()
    engine = create_db_engine(settings.database_url)
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield engine
    engine.dispose()
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()


@pytest.fixture()
def db_session(test_engine) -> Generator[Session, None, None]:
    """Provide a clean database state for each test."""
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient wired to the test database session."""
    def _override_get_db() -> Generator[Session, None, None]:
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def regular_user(db_session: Session) -> User:
    """Create a persisted standard user."""
    user = User(
        name="Alice Tester",
        email="alice@example.com",
        password_hash=hash_password("StrongPass!123"),
        role=UserRole.USER,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def second_user(db_session: Session) -> User:
    """Create a second persisted standard user for ownership/authorization tests."""
    user = User(
        name="Bob Tester",
        email="bob@example.com",
        password_hash=hash_password("AnotherStrongPass!123"),
        role=UserRole.USER,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def admin_user(db_session: Session) -> User:
    """Create a persisted admin user."""
    admin = User(
        name="Admin Organizer",
        email="admin@example.com",
        password_hash=hash_password("AdminStrongPass!123"),
        role=UserRole.ADMIN,
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


@pytest.fixture()
def user_headers(regular_user: User) -> dict[str, str]:
    """Return Authorization Bearer headers for the regular user."""
    token = create_access_token(
        subject=str(regular_user.id),
        role=regular_user.role.value,
        token_version=regular_user.token_version,
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def second_user_headers(second_user: User) -> dict[str, str]:
    """Return Authorization Bearer headers for the second user."""
    token = create_access_token(
        subject=str(second_user.id),
        role=second_user.role.value,
        token_version=second_user.token_version,
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def admin_headers(admin_user: User) -> dict[str, str]:
    """Return Authorization Bearer headers for the admin user."""
    token = create_access_token(
        subject=str(admin_user.id),
        role=admin_user.role.value,
        token_version=admin_user.token_version,
    )
    return {"Authorization": f"Bearer {token}"}
