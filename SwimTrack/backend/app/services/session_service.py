"""Swimming session CRUD and automatic metrics calculation service."""

from datetime import date, timedelta
from fastapi import HTTPException, status

from app.models.store import store
from app.schemas.session import (
    SwimmingSessionRequest,
    SwimmingSessionResponse,
    SwimmingSummaryDto,
)


def to_session_response(record: dict) -> SwimmingSessionResponse:
    duration = record["duration_minutes"]
    distance = record["distance_meters"]
    speed = round(distance / duration, 2) if duration > 0 else 0.0
    return SwimmingSessionResponse(
        id=record["id"],
        sessionDate=record["session_date"],
        poolName=record["pool_name"],
        durationMinutes=duration,
        distanceMeters=distance,
        swimmingStyle=record["swimming_style"],
        laps=record["laps"],
        notes=record["notes"],
        speedMetersPerMin=speed,
    )


def get_sessions(user: dict, filter_name: str = "all") -> list[SwimmingSessionResponse]:
    user_id = user["id"]
    today = date.today()
    normalized = (filter_name or "all").strip().lower()

    if normalized not in ("all", "daily", "weekly", "monthly"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Filter must be all, daily, weekly, or monthly",
        )

    with store.lock:
        user_sessions = [s for s in store.sessions if s["user_id"] == user_id]

    if normalized == "daily":
        user_sessions = [s for s in user_sessions if s["session_date"] == today]
    elif normalized == "weekly":
        week_start = today - timedelta(days=6)
        user_sessions = [s for s in user_sessions if week_start <= s["session_date"] <= today]
    elif normalized == "monthly":
        month_start = today - timedelta(days=29)
        user_sessions = [s for s in user_sessions if month_start <= s["session_date"] <= today]

    user_sessions.sort(key=lambda s: (s["session_date"], s["id"]), reverse=True)
    return [to_session_response(s) for s in user_sessions]


def get_session_by_id(user: dict, session_id: int) -> SwimmingSessionResponse:
    user_id = user["id"]
    with store.lock:
        for session in store.sessions:
            if session["id"] == session_id and session["user_id"] == user_id:
                return to_session_response(session)
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Swimming session not found")


def create_session(user: dict, request: SwimmingSessionRequest) -> SwimmingSessionResponse:
    notes = request.notes.strip() if request.notes and request.notes.strip() else None
    with store.lock:
        record = {
            "id": store.next_id("sessions"),
            "user_id": user["id"],
            "session_date": request.sessionDate,
            "pool_name": request.poolName,
            "duration_minutes": request.durationMinutes,
            "distance_meters": request.distanceMeters,
            "swimming_style": request.swimmingStyle,
            "laps": request.laps,
            "notes": notes,
        }
        store.sessions.append(record)
        return to_session_response(record)


def update_session(user: dict, session_id: int, request: SwimmingSessionRequest) -> SwimmingSessionResponse:
    notes = request.notes.strip() if request.notes and request.notes.strip() else None
    with store.lock:
        for session in store.sessions:
            if session["id"] == session_id and session["user_id"] == user["id"]:
                session["session_date"] = request.sessionDate
                session["pool_name"] = request.poolName
                session["duration_minutes"] = request.durationMinutes
                session["distance_meters"] = request.distanceMeters
                session["swimming_style"] = request.swimmingStyle
                session["laps"] = request.laps
                session["notes"] = notes
                return to_session_response(session)

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Swimming session not found")


def delete_session(user: dict, session_id: int) -> None:
    with store.lock:
        for idx, session in enumerate(store.sessions):
            if session["id"] == session_id and session["user_id"] == user["id"]:
                store.sessions.pop(idx)
                return

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Swimming session not found")


def get_summary(user: dict) -> SwimmingSummaryDto:
    user_id = user["id"]
    today = date.today()
    week_start = today - timedelta(days=6)
    month_start = today - timedelta(days=29)

    with store.lock:
        user_sessions = [s for s in store.sessions if s["user_id"] == user_id]

    total_distance = sum(s["distance_meters"] for s in user_sessions)
    total_duration = sum(s["duration_minutes"] for s in user_sessions)
    weekly_distance = sum(
        s["distance_meters"] for s in user_sessions if week_start <= s["session_date"] <= today
    )
    monthly_distance = sum(
        s["distance_meters"] for s in user_sessions if month_start <= s["session_date"] <= today
    )

    avg_m_per_min = round(total_distance / total_duration, 2) if total_duration > 0 else 0.0
    avg_km_per_hr = (
        round((total_distance / 1000.0) / (total_duration / 60.0), 2) if total_duration > 0 else 0.0
    )

    return SwimmingSummaryDto(
        totalSessions=len(user_sessions),
        totalDistanceMeters=total_distance,
        totalDurationMinutes=total_duration,
        averageSpeedMetersPerMin=avg_m_per_min,
        averageSpeedKmPerHour=avg_km_per_hr,
        weeklyDistanceMeters=weekly_distance,
        monthlyDistanceMeters=monthly_distance,
    )
