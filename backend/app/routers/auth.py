"""Authentication router: register, login, logout, and current user."""

from fastapi import APIRouter, Depends, Header, status

from app.dependencies import get_current_user
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest
from app.schemas.common import MessageResponse
from app.services import auth_service

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(request: RegisterRequest) -> AuthResponse:
    return auth_service.register_user(request)


@router.post("/login", response_model=AuthResponse)
def login(request: LoginRequest) -> AuthResponse:
    return auth_service.login_user(request)


@router.post("/logout", response_model=MessageResponse)
def logout(authorization: str | None = Header(default=None)) -> MessageResponse:
    auth_service.logout_user(authorization)
    return MessageResponse(message="Logged out successfully")


@router.get("/me", response_model=AuthResponse)
def get_me(current_user: dict = Depends(get_current_user)) -> AuthResponse:
    return AuthResponse(
        token=None,
        userId=current_user["id"],
        fullName=current_user["full_name"],
        username=current_user["username"],
        email=current_user["email"],
    )
