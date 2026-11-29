"""Personal swimming goal schemas."""

from datetime import date, datetime
from pydantic import BaseModel, Field, field_validator


class GoalRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=500)
    targetDate: date | None = None
    completed: bool | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        trimmed = v.strip()
        if len(trimmed) < 2:
            raise ValueError("Goal title must be at least 2 characters")
        return trimmed


class GoalResponse(BaseModel):
    id: int
    title: str
    description: str | None = None
    targetDate: date | None = None
    completed: bool
    createdAt: datetime
    completedAt: datetime | None = None
