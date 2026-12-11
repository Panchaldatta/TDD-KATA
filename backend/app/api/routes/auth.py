"""Authentication API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_auth_cookie_name, get_current_user
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import generate_csrf_token
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _set_auth_cookies(response: Response, token: str) -> None:
    """Set HttpOnly JWT session cookie and Double-Submit CSRF token cookie."""
    settings = get_settings()
    is_prod = settings.app_env.lower() == "production"
    max_age = settings.access_token_expire_minutes * 60
    cookie_name = get_auth_cookie_name()

    response.set_cookie(
        key=cookie_name,
        value=token,
        httponly=True,
        secure=is_prod,
        samesite="lax",
        max_age=max_age,
        path="/",
    )
    response.set_cookie(
        key="csrf_token",
        value=generate_csrf_token(),
        httponly=False,
        secure=is_prod,
        samesite="lax",
        max_age=max_age,
        path="/",
    )
    response.headers["Cache-Control"] = "no-store"


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Register a new user account."""
    service = AuthService(UserRepository(db))
    user, token = service.register_user(payload)
    _set_auth_cookies(response, token)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Authenticate an existing user and issue a JWT."""
    service = AuthService(UserRepository(db))
    user, token = service.authenticate_user(payload)
    _set_auth_cookies(response, token)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/logout")
def logout(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Invalidate the current user's tokens and clear session cookies."""
    service = AuthService(UserRepository(db))
    service.logout_user(current_user)
    cookie_name = get_auth_cookie_name()
    response.delete_cookie(key=cookie_name, path="/")
    response.delete_cookie(key="csrf_token", path="/")
    response.headers["Cache-Control"] = "no-store"
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserResponse)
def get_me(
    response: Response,
    current_user: User = Depends(get_current_user),
) -> UserResponse:
    """Return the authenticated user's profile."""
    response.headers["Cache-Control"] = "no-store"
    return UserResponse.model_validate(current_user)
