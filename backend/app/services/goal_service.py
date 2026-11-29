"""Personal swimming goals CRUD service."""

from datetime import datetime, timezone
from fastapi import HTTPException, status

from app.models.store import store
from app.schemas.goal import GoalRequest, GoalResponse


def _to_response(goal: dict) -> GoalResponse:
    return GoalResponse(
        id=goal["id"],
        title=goal["title"],
        description=goal["description"],
        targetDate=goal["target_date"],
        completed=goal["completed"],
        createdAt=goal["created_at"],
        completedAt=goal["completed_at"],
    )


def get_goals(user: dict) -> list[GoalResponse]:
    user_id = user["id"]
    with store.lock:
        user_goals = [g for g in store.goals if g["user_id"] == user_id]
        user_goals.sort(key=lambda g: (g["completed"], -g["created_at"].timestamp()))
        return [_to_response(g) for g in user_goals]


def create_goal(user: dict, request: GoalRequest) -> GoalResponse:
    now = datetime.now(timezone.utc)
    is_completed = bool(request.completed) if request.completed is not None else False
    description = request.description.strip() if request.description and request.description.strip() else None

    with store.lock:
        goal = {
            "id": store.next_id("goals"),
            "user_id": user["id"],
            "title": request.title,
            "description": description,
            "target_date": request.targetDate,
            "completed": is_completed,
            "created_at": now,
            "completed_at": now if is_completed else None,
        }
        store.goals.append(goal)
        return _to_response(goal)


def update_goal(user: dict, goal_id: int, request: GoalRequest) -> GoalResponse:
    description = request.description.strip() if request.description and request.description.strip() else None
    with store.lock:
        for goal in store.goals:
            if goal["id"] == goal_id and goal["user_id"] == user["id"]:
                goal["title"] = request.title
                goal["description"] = description
                goal["target_date"] = request.targetDate
                if request.completed is not None:
                    if request.completed and not goal["completed"]:
                        goal["completed_at"] = datetime.now(timezone.utc)
                    elif not request.completed:
                        goal["completed_at"] = None
                    goal["completed"] = request.completed
                return _to_response(goal)

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")


def toggle_goal(user: dict, goal_id: int) -> GoalResponse:
    with store.lock:
        for goal in store.goals:
            if goal["id"] == goal_id and goal["user_id"] == user["id"]:
                next_state = not goal["completed"]
                goal["completed"] = next_state
                goal["completed_at"] = datetime.now(timezone.utc) if next_state else None
                return _to_response(goal)

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")


def delete_goal(user: dict, goal_id: int) -> None:
    with store.lock:
        for idx, goal in enumerate(store.goals):
            if goal["id"] == goal_id and goal["user_id"] == user["id"]:
                store.goals.pop(idx)
                return

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")
