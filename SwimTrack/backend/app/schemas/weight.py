"""Body weight record schemas."""

from datetime import date
from pydantic import BaseModel, Field


class WeightRecordRequest(BaseModel):
    recordDate: date
    weightKg: float = Field(..., ge=20.0, le=300.0)
    notes: str | None = Field(default=None, max_length=255)


class WeightRecordResponse(BaseModel):
    id: int
    recordDate: date
    weightKg: float
    notes: str | None = None


class WeightSummaryDto(BaseModel):
    currentWeightKg: float | None = None
    startingWeightKg: float | None = None
    changeKg: float | None = None
    records: list[WeightRecordResponse]
