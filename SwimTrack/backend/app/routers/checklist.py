"""Interactive swimming checklist router."""

from fastapi import APIRouter, Depends, status

from app.dependencies import get_current_user
from app.schemas.checklist import (
    ChecklistItemCreateRequest,
    ChecklistResponse,
    ChecklistToggleRequest,
)
from app.services import checklist_service

router = APIRouter(prefix="/api/checklist", tags=["Swimming Checklist"])


@router.get("", response_model=ChecklistResponse)
def get_checklist(current_user: dict = Depends(get_current_user)) -> ChecklistResponse:
    return checklist_service.get_checklist(current_user)


@router.post("", response_model=ChecklistResponse, status_code=status.HTTP_201_CREATED)
def add_checklist_item(
    request: ChecklistItemCreateRequest,
    current_user: dict = Depends(get_current_user),
) -> ChecklistResponse:
    return checklist_service.create_checklist_item(current_user, request)


@router.post("/reset", response_model=ChecklistResponse)
def reset_checklist(current_user: dict = Depends(get_current_user)) -> ChecklistResponse:
    return checklist_service.reset_checklist(current_user)


@router.put("/{item_id}", response_model=ChecklistResponse)
def update_checklist_item(
    item_id: int,
    request: ChecklistToggleRequest,
    current_user: dict = Depends(get_current_user),
) -> ChecklistResponse:
    return checklist_service.toggle_checklist_item(current_user, item_id, request.completed)


@router.delete("/{item_id}", response_model=ChecklistResponse)
def delete_checklist_item(
    item_id: int,
    current_user: dict = Depends(get_current_user),
) -> ChecklistResponse:
    return checklist_service.delete_checklist_item(current_user, item_id)
