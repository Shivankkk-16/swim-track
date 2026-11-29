"""Swimming sessions router."""

from fastapi import APIRouter, Depends, Query, status

from app.dependencies import get_current_user
from app.schemas.common import MessageResponse
from app.schemas.session import (
    SwimmingSessionRequest,
    SwimmingSessionResponse,
    SwimmingSummaryDto,
)
from app.services import session_service

router = APIRouter(prefix="/api/sessions", tags=["Swimming Sessions"])


@router.get("", response_model=list[SwimmingSessionResponse])
def list_sessions(
    filter: str = Query(default="all", description="Filter: all, daily, weekly, or monthly"),
    current_user: dict = Depends(get_current_user),
) -> list[SwimmingSessionResponse]:
    return session_service.get_sessions(current_user, filter)


@router.get("/summary", response_model=SwimmingSummaryDto)
def get_sessions_summary(current_user: dict = Depends(get_current_user)) -> SwimmingSummaryDto:
    return session_service.get_summary(current_user)


@router.post("", response_model=SwimmingSessionResponse, status_code=status.HTTP_201_CREATED)
def create_session(
    request: SwimmingSessionRequest,
    current_user: dict = Depends(get_current_user),
) -> SwimmingSessionResponse:
    return session_service.create_session(current_user, request)


@router.get("/{session_id}", response_model=SwimmingSessionResponse)
def get_session(
    session_id: int,
    current_user: dict = Depends(get_current_user),
) -> SwimmingSessionResponse:
    return session_service.get_session_by_id(current_user, session_id)


@router.put("/{session_id}", response_model=SwimmingSessionResponse)
def update_session(
    session_id: int,
    request: SwimmingSessionRequest,
    current_user: dict = Depends(get_current_user),
) -> SwimmingSessionResponse:
    return session_service.update_session(current_user, session_id, request)


@router.delete("/{session_id}", response_model=MessageResponse)
def delete_session(
    session_id: int,
    current_user: dict = Depends(get_current_user),
) -> MessageResponse:
    session_service.delete_session(current_user, session_id)
    return MessageResponse(message="Swimming session deleted")
