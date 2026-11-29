"""Dashboard summary and chart data schema."""

from pydantic import BaseModel
from app.schemas.session import SwimmingSessionResponse


class DashboardDto(BaseModel):
    fullName: str
    experienceLevel: str
    preferredPool: str | None = None
    totalSessions: int
    totalDistanceMeters: int
    totalDurationMinutes: int
    currentWeightKg: float | None = None
    completedGoalsCount: int
    pendingGoalsCount: int
    weeklyDistanceMeters: int
    monthlyDistanceMeters: int
    averageSpeedMetersPerMin: float
    checklistCompletionPercentage: int
    weeklyLabels: list[str]
    weeklyDistances: list[int]
    weeklyDurations: list[int]
    styleDistances: dict[str, int]
    recentSessions: list[SwimmingSessionResponse]
