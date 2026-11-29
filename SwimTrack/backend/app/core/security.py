"""BCrypt password hashing and JWT authentication helpers."""

from datetime import datetime, timedelta, timezone
from threading import Lock

import bcrypt
import jwt

from app.core.config import get_settings

_revoked_tokens: dict[str, datetime] = {}
_revocation_lock = Lock()


def hash_password(plain_password: str) -> str:
    """Hash a plain-text password using BCrypt."""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plain-text password against a stored BCrypt hash."""
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(username: str, user_id: int) -> str:
    """Create a signed JWT token for an authenticated user."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=settings.JWT_EXPIRATION_MINUTES)
    payload = {
        "sub": username,
        "userId": user_id,
        "iat": now,
        "exp": expires_at,
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    """Decode and validate a JWT token, raising PyJWTError if invalid or expired."""
    settings = get_settings()
    return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])


def revoke_token(token: str | None) -> None:
    """Revoke a JWT token on logout until its natural expiration."""
    if not token:
        return
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
            options={"verify_exp": False},
        )
        exp_ts = payload.get("exp")
        expiry = (
            datetime.fromtimestamp(exp_ts, tz=timezone.utc)
            if exp_ts
            else datetime.now(timezone.utc) + timedelta(minutes=settings.JWT_EXPIRATION_MINUTES)
        )
        with _revocation_lock:
            _cleanup_expired_revocations()
            _revoked_tokens[token] = expiry
    except jwt.PyJWTError:
        pass


def is_token_revoked(token: str) -> bool:
    with _revocation_lock:
        _cleanup_expired_revocations()
        return token in _revoked_tokens


def clear_revoked_tokens() -> None:
    """Clear revoked tokens (used by automated tests)."""
    with _revocation_lock:
        _revoked_tokens.clear()


def _cleanup_expired_revocations() -> None:
    now = datetime.now(timezone.utc)
    expired = [tok for tok, exp in _revoked_tokens.items() if exp <= now]
    for tok in expired:
        del _revoked_tokens[tok]
