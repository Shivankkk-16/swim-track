"""User profile router."""

from fastapi import APIRouter, Depends

from app.dependencies import get_current_user
from app.schemas.profile import ProfileDto
from app.services import profile_service

router = APIRouter(prefix="/api/profile", tags=["Profile"])


@router.get("", response_model=ProfileDto)
def get_profile(current_user: dict = Depends(get_current_user)) -> ProfileDto:
    return profile_service.get_profile(current_user)


@router.put("", response_model=ProfileDto)
def update_profile(request: ProfileDto, current_user: dict = Depends(get_current_user)) -> ProfileDto:
    return profile_service.update_profile(current_user, request)
