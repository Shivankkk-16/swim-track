"""Interactive swimming checklist schemas."""

from typing import Literal
from pydantic import BaseModel, Field, field_validator


class ChecklistItemCreateRequest(BaseModel):
    phase: Literal["BEFORE", "DURING", "AFTER"]
    label: str = Field(..., min_length=2, max_length=200)

    @field_validator("label")
    @classmethod
    def validate_label(cls, v: str) -> str:
        trimmed = v.strip()
        if len(trimmed) < 2:
            raise ValueError("Checklist label must be at least 2 characters")
        return trimmed


class ChecklistToggleRequest(BaseModel):
    completed: bool


class ChecklistItemDto(BaseModel):
    id: int
    phase: str
    label: str
    displayOrder: int
    completed: bool
    isCustom: bool = False


class ChecklistResponse(BaseModel):
    totalItems: int
    completedItems: int
    completionPercentage: int
    items: list[ChecklistItemDto]
