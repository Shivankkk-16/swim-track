"""Pytest fixtures for SwimTrack FastAPI tests."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.security import clear_revoked_tokens  # noqa: E402
from app.main import app  # noqa: E402
from app.models.store import store  # noqa: E402


@pytest.fixture(autouse=True)
def reset_in_memory_state():
    """Restore fresh dummy data and clear revoked tokens before every test."""
    store.reset()
    clear_revoked_tokens()
    yield
    store.reset()
    clear_revoked_tokens()


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)


def login_and_get_headers(client: TestClient, identifier: str, password: str) -> dict[str, str]:
    resp = client.post(
        "/api/auth/login",
        json={"identifier": identifier, "password": password},
    )
    assert resp.status_code == 200, resp.text
    token = resp.json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def alex_headers(client: TestClient) -> dict[str, str]:
    return login_and_get_headers(client, "alex_swim", "SwimUser@123")


@pytest.fixture()
def priya_headers(client: TestClient) -> dict[str, str]:
    return login_and_get_headers(client, "priya@swimtrack.com", "SwimUser@123")
