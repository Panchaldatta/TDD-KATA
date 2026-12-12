"""Protected Admin Analytics API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.database import get_db
from app.models.user import User
from app.schemas.admin import AdminAnalyticsResponse
from app.services.admin_service import AdminAnalyticsService

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/analytics", response_model=AdminAnalyticsResponse)
def get_admin_analytics(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminAnalyticsResponse:
    """Return real-time box-office revenue, occupancy, trends, and booking ledger."""
    return AdminAnalyticsService(db).get_analytics()
