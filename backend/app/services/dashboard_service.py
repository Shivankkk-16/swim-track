"""Dashboard aggregation and Chart.js dataset builder."""

from datetime import date, timedelta

from app.models.store import store
from app.schemas.dashboard import DashboardDto
from app.services import (
    checklist_service,
    goal_service,
    profile_service,
    session_service,
    weight_service,
)


def get_dashboard(user: dict) -> DashboardDto:
    user_id = user["id"]
    profile = profile_service.get_profile(user)
    swim_summary = session_service.get_summary(user)
    weight_summary = weight_service.get_weight_summary(user)
    checklist = checklist_service.get_checklist(user)
    goals = goal_service.get_goals(user)

    completed_goals = sum(1 for g in goals if g.completed)
    pending_goals = len(goals) - completed_goals

    with store.lock:
        user_sessions = [s for s in store.sessions if s["user_id"] == user_id]

    user_sessions.sort(key=lambda s: (s["session_date"], s["id"]), reverse=True)

    # Last 7 days daily chart data (oldest -> today)
    today = date.today()
    weekly_labels: list[str] = []
    weekly_distances: list[int] = []
    weekly_durations: list[int] = []

    for offset in range(6, -1, -1):
        day = today - timedelta(days=offset)
        weekly_labels.append(day.strftime("%a %d"))
        day_distance = sum(s["distance_meters"] for s in user_sessions if s["session_date"] == day)
        day_duration = sum(s["duration_minutes"] for s in user_sessions if s["session_date"] == day)
        weekly_distances.append(day_distance)
        weekly_durations.append(day_duration)

    style_distances: dict[str, int] = {
        "Freestyle": 0,
        "Backstroke": 0,
        "Breaststroke": 0,
        "Butterfly": 0,
        "Individual Medley": 0,
    }
    for s in user_sessions:
        style = s["swimming_style"]
        style_distances[style] = style_distances.get(style, 0) + s["distance_meters"]

    recent_sessions = [session_service.to_session_response(s) for s in user_sessions[:5]]

    return DashboardDto(
        fullName=profile.fullName,
        experienceLevel=profile.experienceLevel,
        preferredPool=profile.preferredPool,
        totalSessions=swim_summary.totalSessions,
        totalDistanceMeters=swim_summary.totalDistanceMeters,
        totalDurationMinutes=swim_summary.totalDurationMinutes,
        currentWeightKg=weight_summary.currentWeightKg,
        completedGoalsCount=completed_goals,
        pendingGoalsCount=pending_goals,
        weeklyDistanceMeters=swim_summary.weeklyDistanceMeters,
        monthlyDistanceMeters=swim_summary.monthlyDistanceMeters,
        averageSpeedMetersPerMin=swim_summary.averageSpeedMetersPerMin,
        checklistCompletionPercentage=checklist.completionPercentage,
        weeklyLabels=weekly_labels,
        weeklyDistances=weekly_distances,
        weeklyDurations=weekly_durations,
        styleDistances=style_distances,
        recentSessions=recent_sessions,
    )
