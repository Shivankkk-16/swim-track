"""Authentication service (signup, login, logout)."""

from datetime import datetime, timezone
from fastapi import HTTPException, status

from app.core.security import create_access_token, hash_password, revoke_token, verify_password
from app.models.store import store
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest


def register_user(request: RegisterRequest) -> AuthResponse:
    with store.lock:
        for existing in store.users:
            if existing["username"].lower() == request.username.lower():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Username is already taken",
                )
            if existing["email"].lower() == request.email.lower():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Email is already registered",
                )

        user_id = store.next_id("users")
        new_user = {
            "id": user_id,
            "full_name": request.fullName,
            "username": request.username,
            "email": request.email,
            "password_hash": hash_password(request.password),
            "created_at": datetime.now(timezone.utc),
        }
        store.users.append(new_user)

        store.profiles[user_id] = {
            "user_id": user_id,
            "full_name": request.fullName,
            "age": None,
            "body_weight_kg": None,
            "height_cm": None,
            "experience_level": "Beginner",
            "swimming_goal": None,
            "preferred_pool": None,
            "profile_picture": None,
        }
        store.checklist_progress[user_id] = {}

    token = create_access_token(new_user["username"], user_id)
    return AuthResponse(
        token=token,
        userId=user_id,
        fullName=new_user["full_name"],
        username=new_user["username"],
        email=new_user["email"],
    )


def login_user(request: LoginRequest) -> AuthResponse:
    identifier = request.identifier.strip().lower()
    matched_user = None

    with store.lock:
        for user in store.users:
            if user["email"].lower() == identifier or user["username"].lower() == identifier:
                matched_user = user
                break

    if not matched_user or not verify_password(request.password, matched_user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/username or password",
        )

    token = create_access_token(matched_user["username"], matched_user["id"])
    return AuthResponse(
        token=token,
        userId=matched_user["id"],
        fullName=matched_user["full_name"],
        username=matched_user["username"],
        email=matched_user["email"],
    )


def logout_user(authorization: str | None) -> None:
    if authorization and authorization.startswith("Bearer "):
        token = authorization[7:].strip()
        revoke_token(token)
