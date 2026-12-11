"""Authentication business logic service."""

from __future__ import annotations

from app.core.exceptions import AuthenticationError, ConflictError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.repositories.user_repo import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest


class AuthService:
    """Handles registration, credential verification, and session invalidation."""

    def __init__(self, user_repo: UserRepository) -> None:
        self.user_repo = user_repo

    def register_user(self, payload: RegisterRequest) -> tuple[User, str]:
        """Register a new standard user and issue an access token."""
        # TODO(security): Add breached-password check (e.g., k-anonymity HIBP check)
        # and optional OAuth/MFA enrollment in future iterations.
        existing = self.user_repo.get_by_email(payload.email)
        if existing is not None:
            raise ConflictError("An account with this email already exists.")

        password_hash = hash_password(payload.password)
        user = self.user_repo.create(
            name=payload.name,
            email=payload.email,
            password_hash=password_hash,
            role=UserRole.USER,
        )
        token = create_access_token(
            subject=str(user.id),
            role=user.role.value,
            token_version=user.token_version,
        )
        return user, token

    def authenticate_user(self, payload: LoginRequest) -> tuple[User, str]:
        """Verify credentials and issue an access token."""
        user = self.user_repo.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.password_hash):
            raise AuthenticationError("Invalid email or password.")

        token = create_access_token(
            subject=str(user.id),
            role=user.role.value,
            token_version=user.token_version,
        )
        return user, token

    def logout_user(self, user: User) -> None:
        """Invalidate all existing tokens for the authenticated user."""
        self.user_repo.increment_token_version(user)
