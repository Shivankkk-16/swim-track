"""Body weight records router."""

from fastapi import APIRouter, Depends, status

from app.dependencies import get_current_user
from app.schemas.common import MessageResponse
from app.schemas.weight import WeightRecordRequest, WeightRecordResponse, WeightSummaryDto
from app.services import weight_service

router = APIRouter(prefix="/api/weight", tags=["Body Weight"])


@router.get("", response_model=WeightSummaryDto)
def list_weight_records(current_user: dict = Depends(get_current_user)) -> WeightSummaryDto:
    return weight_service.get_weight_summary(current_user)


@router.post("", response_model=WeightRecordResponse, status_code=status.HTTP_201_CREATED)
def add_weight_record(
    request: WeightRecordRequest,
    current_user: dict = Depends(get_current_user),
) -> WeightRecordResponse:
    return weight_service.add_weight_record(current_user, request)


@router.put("/{record_id}", response_model=WeightRecordResponse)
def update_weight_record(
    record_id: int,
    request: WeightRecordRequest,
    current_user: dict = Depends(get_current_user),
) -> WeightRecordResponse:
    return weight_service.update_weight_record(current_user, record_id, request)


@router.delete("/{record_id}", response_model=MessageResponse)
def delete_weight_record(
    record_id: int,
    current_user: dict = Depends(get_current_user),
) -> MessageResponse:
    weight_service.delete_weight_record(current_user, record_id)
    return MessageResponse(message="Weight record deleted")
