"""User profile schemas."""

from typing import Literal
from pydantic import BaseModel, Field, field_validator


class ProfileDto(BaseModel):
    username: str | None = None
    email: str | None = None
    fullName: str = Field(..., min_length=2, max_length=100)
    age: int | None = Field(default=None, ge=5, le=120)
    bodyWeightKg: float | None = Field(default=None, ge=20.0, le=300.0)
    heightCm: float | None = Field(default=None, ge=80.0, le=250.0)
    experienceLevel: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    swimmingGoal: str | None = Field(default=None, max_length=255)
    preferredPool: str | None = Field(default=None, max_length=120)
    profilePicture: str | None = Field(default=None, max_length=1_000_000)

    @field_validator("fullName")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        trimmed = v.strip()
        if len(trimmed) < 2:
            raise ValueError("Full name must be at least 2 characters")
        return trimmed
