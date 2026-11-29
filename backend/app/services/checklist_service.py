"""Interactive per-user swimming checklist service."""

from fastapi import HTTPException, status

from app.models.store import store
from app.schemas.checklist import (
    ChecklistItemCreateRequest,
    ChecklistItemDto,
    ChecklistResponse,
)


def _build_response(user_id: int) -> ChecklistResponse:
    user_progress = store.checklist_progress.get(user_id, {})
    visible_items = [
        item
        for item in store.checklist_items
        if item["owner_user_id"] is None or item["owner_user_id"] == user_id
    ]
    visible_items.sort(key=lambda item: item["display_order"])

    dtos = [
        ChecklistItemDto(
            id=item["id"],
            phase=item["phase"],
            label=item["label"],
            displayOrder=item["display_order"],
            completed=bool(user_progress.get(item["id"], False)),
            isCustom=item["owner_user_id"] is not None,
        )
        for item in visible_items
    ]
    total = len(dtos)
    completed_count = sum(1 for item in dtos if item.completed)
    percentage = round((completed_count * 100) / total) if total > 0 else 0

    return ChecklistResponse(
        totalItems=total,
        completedItems=completed_count,
        completionPercentage=percentage,
        items=dtos,
    )


def get_checklist(user: dict) -> ChecklistResponse:
    with store.lock:
        return _build_response(user["id"])


def create_checklist_item(user: dict, request: ChecklistItemCreateRequest) -> ChecklistResponse:
    user_id = user["id"]
    with store.lock:
        max_order = max((item["display_order"] for item in store.checklist_items), default=0)
        item = {
            "id": store.next_id("checklist_items"),
            "phase": request.phase,
            "label": request.label,
            "display_order": max_order + 1,
            "owner_user_id": user_id,
        }
        store.checklist_items.append(item)
        store.checklist_progress.setdefault(user_id, {})[item["id"]] = False
        return _build_response(user_id)


def toggle_checklist_item(user: dict, item_id: int, completed: bool) -> ChecklistResponse:
    user_id = user["id"]
    with store.lock:
        target = next(
            (
                item
                for item in store.checklist_items
                if item["id"] == item_id
                and (item["owner_user_id"] is None or item["owner_user_id"] == user_id)
            ),
            None,
        )
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Checklist item not found")

        user_map = store.checklist_progress.setdefault(user_id, {})
        user_map[item_id] = completed
        return _build_response(user_id)


def delete_checklist_item(user: dict, item_id: int) -> ChecklistResponse:
    user_id = user["id"]
    with store.lock:
        for idx, item in enumerate(store.checklist_items):
            if item["id"] == item_id:
                if item["owner_user_id"] is None:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Default checklist items cannot be deleted",
                    )
                if item["owner_user_id"] != user_id:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail="Checklist item not found",
                    )
                store.checklist_items.pop(idx)
                store.checklist_progress.get(user_id, {}).pop(item_id, None)
                return _build_response(user_id)

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Checklist item not found")


def reset_checklist(user: dict) -> ChecklistResponse:
    user_id = user["id"]
    with store.lock:
        user_map = store.checklist_progress.setdefault(user_id, {})
        for key in list(user_map.keys()):
            user_map[key] = False
        return _build_response(user_id)
