"""Body weight tracking service."""

from fastapi import HTTPException, status

from app.models.store import store
from app.schemas.weight import WeightRecordRequest, WeightRecordResponse, WeightSummaryDto


def _to_response(record: dict) -> WeightRecordResponse:
    return WeightRecordResponse(
        id=record["id"],
        recordDate=record["record_date"],
        weightKg=record["weight_kg"],
        notes=record["notes"],
    )


def _sync_latest_weight_to_profile(user_id: int) -> None:
    user_weights = [w for w in store.weights if w["user_id"] == user_id]
    if user_weights:
        user_weights.sort(key=lambda w: (w["record_date"], w["id"]), reverse=True)
        if user_id in store.profiles:
            store.profiles[user_id]["body_weight_kg"] = user_weights[0]["weight_kg"]


def get_weight_summary(user: dict) -> WeightSummaryDto:
    user_id = user["id"]
    with store.lock:
        user_weights = [w for w in store.weights if w["user_id"] == user_id]
        user_weights.sort(key=lambda w: (w["record_date"], w["id"]), reverse=True)
        records = [_to_response(w) for w in user_weights]

        if user_weights:
            current_weight = user_weights[0]["weight_kg"]
            starting_weight = user_weights[-1]["weight_kg"]
            change_kg = round(current_weight - starting_weight, 2)
        else:
            profile = store.profiles.get(user_id)
            current_weight = profile["body_weight_kg"] if profile else None
            starting_weight = None
            change_kg = None

    return WeightSummaryDto(
        currentWeightKg=current_weight,
        startingWeightKg=starting_weight,
        changeKg=change_kg,
        records=records,
    )


def add_weight_record(user: dict, request: WeightRecordRequest) -> WeightRecordResponse:
    notes = request.notes.strip() if request.notes and request.notes.strip() else None
    with store.lock:
        record = {
            "id": store.next_id("weights"),
            "user_id": user["id"],
            "record_date": request.recordDate,
            "weight_kg": request.weightKg,
            "notes": notes,
        }
        store.weights.append(record)
        _sync_latest_weight_to_profile(user["id"])
        return _to_response(record)


def update_weight_record(user: dict, record_id: int, request: WeightRecordRequest) -> WeightRecordResponse:
    notes = request.notes.strip() if request.notes and request.notes.strip() else None
    with store.lock:
        for record in store.weights:
            if record["id"] == record_id and record["user_id"] == user["id"]:
                record["record_date"] = request.recordDate
                record["weight_kg"] = request.weightKg
                record["notes"] = notes
                _sync_latest_weight_to_profile(user["id"])
                return _to_response(record)

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weight record not found")


def delete_weight_record(user: dict, record_id: int) -> None:
    with store.lock:
        for idx, record in enumerate(store.weights):
            if record["id"] == record_id and record["user_id"] == user["id"]:
                store.weights.pop(idx)
                _sync_latest_weight_to_profile(user["id"])
                return

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weight record not found")
