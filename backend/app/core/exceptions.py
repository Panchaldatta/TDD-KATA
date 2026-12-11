"""Domain-level exceptions decoupled from HTTP transport."""

from __future__ import annotations


class DomainError(Exception):
    """Base domain exception."""

    status_code: int = 400

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class AuthenticationError(DomainError):
    """Raised when credentials or tokens are invalid."""

    status_code = 401


class AuthorizationError(DomainError):
    """Raised when an authenticated user lacks permission."""

    status_code = 403


class NotFoundError(DomainError):
    """Raised when a requested resource does not exist."""

    status_code = 404


class ConflictError(DomainError):
    """Raised on uniqueness or state conflicts."""

    status_code = 409


class ValidationDomainError(DomainError):
    """Raised when a business rule validation fails."""

    status_code = 400
