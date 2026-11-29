"""Swimming session schemas."""

from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, field_validator

SwimmingStyle = Literal[
    "Freestyle",
    "Backstroke",
    "Breaststroke",
    "Butterfly",
    "Individual Medley",
]


class SwimmingSessionRequest(BaseModel):
    sessionDate: date
    poolName: str = Field(..., min_length=1, max_length=120)
    durationMinutes: int = Field(..., ge=1, le=600)
    distanceMeters: int = Field(..., ge=1, le=100_000)
    swimmingStyle: SwimmingStyle
    laps: int = Field(..., ge=1, le=5000)
    notes: str | None = Field(default=None, max_length=1000)

    @field_validator("poolName")
    @classmethod
    def validate_pool_name(cls, v: str) -> str:
        trimmed = v.strip()
        if not trimmed:
            raise ValueError("Pool name is required")
        return trimmed


class SwimmingSessionResponse(BaseModel):
    id: int
    sessionDate: date
    poolName: str
    durationMinutes: int
    distanceMeters: int
    swimmingStyle: str
    laps: int
    notes: str | None = None
    speedMetersPerMin: float


class SwimmingSummaryDto(BaseModel):
    totalSessions: int
    totalDistanceMeters: int
    totalDurationMinutes: int
    averageSpeedMetersPerMin: float
    averageSpeedKmPerHour: float
    weeklyDistanceMeters: int
    monthlyDistanceMeters: int
