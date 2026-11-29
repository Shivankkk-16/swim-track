"""Personal swimming goals router."""

from fastapi import APIRouter, Depends, status

from app.dependencies import get_current_user
from app.schemas.common import MessageResponse
from app.schemas.goal import GoalRequest, GoalResponse
from app.services import goal_service

router = APIRouter(prefix="/api/goals", tags=["Personal Goals"])


@router.get("", response_model=list[GoalResponse])
def list_goals(current_user: dict = Depends(get_current_user)) -> list[GoalResponse]:
    return goal_service.get_goals(current_user)


@router.post("", response_model=GoalResponse, status_code=status.HTTP_201_CREATED)
def create_goal(
    request: GoalRequest,
    current_user: dict = Depends(get_current_user),
) -> GoalResponse:
    return goal_service.create_goal(current_user, request)


@router.put("/{goal_id}", response_model=GoalResponse)
def update_goal(
    goal_id: int,
    request: GoalRequest,
    current_user: dict = Depends(get_current_user),
) -> GoalResponse:
    return goal_service.update_goal(current_user, goal_id, request)


@router.patch("/{goal_id}/toggle", response_model=GoalResponse)
def toggle_goal(
    goal_id: int,
    current_user: dict = Depends(get_current_user),
) -> GoalResponse:
    return goal_service.toggle_goal(current_user, goal_id)


@router.delete("/{goal_id}", response_model=MessageResponse)
def delete_goal(
    goal_id: int,
    current_user: dict = Depends(get_current_user),
) -> MessageResponse:
    goal_service.delete_goal(current_user, goal_id)
    return MessageResponse(message="Goal deleted")
