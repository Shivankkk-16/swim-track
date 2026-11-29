"""Dashboard summary and Chart.js data router."""

from fastapi import APIRouter, Depends

from app.dependencies import get_current_user
from app.schemas.dashboard import DashboardDto
from app.services import dashboard_service

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardDto)
def get_dashboard(current_user: dict = Depends(get_current_user)) -> DashboardDto:
    return dashboard_service.get_dashboard(current_user)
