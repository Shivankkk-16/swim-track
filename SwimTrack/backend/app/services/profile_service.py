"""User profile service."""

from app.models.store import store
from app.schemas.profile import ProfileDto


def _trim_or_none(value: str | None) -> str | None:
    if value is None:
        return None
    trimmed = value.strip()
    return trimmed if trimmed else None


def get_profile(user: dict) -> ProfileDto:
    user_id = user["id"]
    with store.lock:
        profile = store.profiles.get(user_id)
        if profile is None:
            profile = {
                "user_id": user_id,
                "full_name": user["full_name"],
                "age": None,
                "body_weight_kg": None,
                "height_cm": None,
                "experience_level": "Beginner",
                "swimming_goal": None,
                "preferred_pool": None,
                "profile_picture": None,
            }
            store.profiles[user_id] = profile

        return ProfileDto(
            username=user["username"],
            email=user["email"],
            fullName=profile["full_name"],
            age=profile["age"],
            bodyWeightKg=profile["body_weight_kg"],
            heightCm=profile["height_cm"],
            experienceLevel=profile["experience_level"] or "Beginner",
            swimmingGoal=profile["swimming_goal"],
            preferredPool=profile["preferred_pool"],
            profilePicture=profile["profile_picture"],
        )


def update_profile(user: dict, dto: ProfileDto) -> ProfileDto:
    user_id = user["id"]
    with store.lock:
        user["full_name"] = dto.fullName
        profile = store.profiles.setdefault(
            user_id,
            {
                "user_id": user_id,
                "full_name": dto.fullName,
                "age": None,
                "body_weight_kg": None,
                "height_cm": None,
                "experience_level": "Beginner",
                "swimming_goal": None,
                "preferred_pool": None,
                "profile_picture": None,
            },
        )
        profile["full_name"] = dto.fullName
        profile["age"] = dto.age
        profile["body_weight_kg"] = dto.bodyWeightKg
        profile["height_cm"] = dto.heightCm
        profile["experience_level"] = dto.experienceLevel or "Beginner"
        profile["swimming_goal"] = _trim_or_none(dto.swimmingGoal)
        profile["preferred_pool"] = _trim_or_none(dto.preferredPool)
        if dto.profilePicture is not None:
            profile["profile_picture"] = _trim_or_none(dto.profilePicture)

    return get_profile(user)
