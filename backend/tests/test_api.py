"""Comprehensive API & frontend static-serving tests for SwimTrack."""

from datetime import date, timedelta


def test_health_and_frontend_static_pages(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["mode"] == "in-memory-dummy-data"

    for path in (
        "/",
        "/index.html",
        "/login.html",
        "/signup.html",
        "/dashboard.html",
        "/swimming.html",
        "/history.html",
        "/weight.html",
        "/goals.html",
        "/checklist.html",
        "/profile.html",
        "/knowledge.html",
        "/css/style.css",
        "/js/api.js",
        "/js/auth.js",
        "/js/layout.js",
        "/js/dashboard.js",
        "/js/swimming.js",
        "/js/history.js",
        "/js/weight.js",
        "/js/goals.js",
        "/js/checklist.js",
        "/js/profile.js",
    ):
        resp = client.get(path)
        assert resp.status_code == 200, f"Expected 200 for {path}, got {resp.status_code}"


def test_auth_register_login_me_and_logout(client):
    # Mismatched passwords -> 400
    bad_reg = client.post(
        "/api/auth/register",
        json={
            "fullName": "Sam Swimmer",
            "username": "sam_swim",
            "email": "sam@example.com",
            "password": "Password123",
            "confirmPassword": "DifferentPassword",
        },
    )
    assert bad_reg.status_code == 400
    assert "do not match" in bad_reg.json()["message"].lower()

    # Valid registration -> 201
    reg = client.post(
        "/api/auth/register",
        json={
            "fullName": "Sam Swimmer",
            "username": "sam_swim",
            "email": "sam@example.com",
            "password": "Password123",
            "confirmPassword": "Password123",
        },
    )
    assert reg.status_code == 201
    data = reg.json()
    assert data["token"]
    assert data["username"] == "sam_swim"

    # Duplicate username -> 409
    dup = client.post(
        "/api/auth/register",
        json={
            "fullName": "Sam Duplicate",
            "username": "alex_swim",
            "email": "unique@example.com",
            "password": "Password123",
            "confirmPassword": "Password123",
        },
    )
    assert dup.status_code == 409

    # /me works with token
    headers = {"Authorization": f"Bearer {data['token']}"}
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["username"] == "sam_swim"

    # Logout revokes token
    logout = client.post("/api/auth/logout", headers=headers)
    assert logout.status_code == 200
    me_after = client.get("/api/auth/me", headers=headers)
    assert me_after.status_code == 401


def test_auth_requires_token_and_rejects_bad_password(client):
    assert client.get("/api/dashboard").status_code == 401

    bad_login = client.post(
        "/api/auth/login",
        json={"identifier": "alex_swim", "password": "wrongpassword"},
    )
    assert bad_login.status_code == 401


def test_profile_get_and_update(client, alex_headers):
    res = client.get("/api/profile", headers=alex_headers)
    assert res.status_code == 200
    profile = res.json()
    assert profile["username"] == "alex_swim"
    assert profile["experienceLevel"] == "Intermediate"

    updated = client.put(
        "/api/profile",
        headers=alex_headers,
        json={
            "fullName": "Alex M.",
            "age": 22,
            "bodyWeightKg": 68.0,
            "heightCm": 175.0,
            "experienceLevel": "Advanced",
            "swimmingGoal": "2000m non-stop",
            "preferredPool": "Olympic Center",
            "profilePicture": "data:image/png;base64,iVBORw0KGgo=",
        },
    )
    assert updated.status_code == 200
    assert updated.json()["fullName"] == "Alex M."
    assert updated.json()["experienceLevel"] == "Advanced"
    assert updated.json()["profilePicture"] == "data:image/png;base64,iVBORw0KGgo="

    # Clear photo with empty string
    cleared = client.put(
        "/api/profile",
        headers=alex_headers,
        json={
            "fullName": "Alex M.",
            "experienceLevel": "Advanced",
            "profilePicture": "",
        },
    )
    assert cleared.status_code == 200
    assert cleared.json()["profilePicture"] is None


def test_swimming_sessions_crud_filters_and_isolation(client, alex_headers, priya_headers):
    # List all seeded sessions for Alex (7)
    all_res = client.get("/api/sessions?filter=all", headers=alex_headers)
    assert all_res.status_code == 200
    assert len(all_res.json()) == 7

    # Invalid filter -> 400
    bad_filter = client.get("/api/sessions?filter=yearly", headers=alex_headers)
    assert bad_filter.status_code == 400

    # Create session for today
    today_str = date.today().isoformat()
    created = client.post(
        "/api/sessions",
        headers=alex_headers,
        json={
            "sessionDate": today_str,
            "poolName": "Aquatic Arena",
            "durationMinutes": 50,
            "distanceMeters": 1500,
            "swimmingStyle": "Freestyle",
            "laps": 60,
            "notes": "Great pace",
        },
    )
    assert created.status_code == 201
    session_id = created.json()["id"]
    assert created.json()["speedMetersPerMin"] == 30.0

    # Daily filter includes today's session
    daily = client.get("/api/sessions?filter=daily", headers=alex_headers)
    assert daily.status_code == 200
    assert any(s["id"] == session_id for s in daily.json())

    # Priya cannot read, update, or delete Alex's session
    assert client.get(f"/api/sessions/{session_id}", headers=priya_headers).status_code == 404
    assert (
        client.put(
            f"/api/sessions/{session_id}",
            headers=priya_headers,
            json={
                "sessionDate": today_str,
                "poolName": "Hacked",
                "durationMinutes": 10,
                "distanceMeters": 100,
                "swimmingStyle": "Freestyle",
                "laps": 4,
            },
        ).status_code
        == 404
    )
    assert client.delete(f"/api/sessions/{session_id}", headers=priya_headers).status_code == 404

    # Update & delete by Alex
    upd = client.put(
        f"/api/sessions/{session_id}",
        headers=alex_headers,
        json={
            "sessionDate": today_str,
            "poolName": "Aquatic Arena",
            "durationMinutes": 40,
            "distanceMeters": 1600,
            "swimmingStyle": "Freestyle",
            "laps": 64,
            "notes": "Even faster",
        },
    )
    assert upd.status_code == 200
    assert upd.json()["speedMetersPerMin"] == 40.0

    summary = client.get("/api/sessions/summary", headers=alex_headers)
    assert summary.status_code == 200
    assert summary.json()["totalSessions"] == 8

    delete_res = client.delete(f"/api/sessions/{session_id}", headers=alex_headers)
    assert delete_res.status_code == 200


def test_weight_crud_and_profile_sync(client, alex_headers):
    initial = client.get("/api/weight", headers=alex_headers)
    assert initial.status_code == 200
    assert initial.json()["currentWeightKg"] == 68.4
    assert len(initial.json()["records"]) == 5

    added = client.post(
        "/api/weight",
        headers=alex_headers,
        json={
            "recordDate": date.today().isoformat(),
            "weightKg": 68.1,
            "notes": "Morning weigh-in",
        },
    )
    assert added.status_code == 201
    record_id = added.json()["id"]

    # Profile weight synced
    prof = client.get("/api/profile", headers=alex_headers)
    assert prof.json()["bodyWeightKg"] == 68.1

    updated = client.put(
        f"/api/weight/{record_id}",
        headers=alex_headers,
        json={
            "recordDate": date.today().isoformat(),
            "weightKg": 68.2,
            "notes": "Updated",
        },
    )
    assert updated.status_code == 200
    assert updated.json()["weightKg"] == 68.2

    deleted = client.delete(f"/api/weight/{record_id}", headers=alex_headers)
    assert deleted.status_code == 200
    after_del = client.get("/api/weight", headers=alex_headers)
    assert after_del.json()["currentWeightKg"] == 68.4


def test_goals_crud_and_toggle(client, alex_headers):
    listed = client.get("/api/goals", headers=alex_headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 4

    created = client.post(
        "/api/goals",
        headers=alex_headers,
        json={
            "title": "Master flip turns",
            "description": "Practice wall approach every session",
            "targetDate": (date.today() + timedelta(days=10)).isoformat(),
            "completed": False,
        },
    )
    assert created.status_code == 201
    goal_id = created.json()["id"]
    assert created.json()["completed"] is False

    toggled = client.patch(f"/api/goals/{goal_id}/toggle", headers=alex_headers)
    assert toggled.status_code == 200
    assert toggled.json()["completed"] is True
    assert toggled.json()["completedAt"] is not None

    updated = client.put(
        f"/api/goals/{goal_id}",
        headers=alex_headers,
        json={
            "title": "Master flip turns cleanly",
            "description": "Updated",
            "completed": False,
        },
    )
    assert updated.status_code == 200
    assert updated.json()["completed"] is False

    deleted = client.delete(f"/api/goals/{goal_id}", headers=alex_headers)
    assert deleted.status_code == 200


def test_checklist_toggle_custom_item_and_reset(client, alex_headers):
    initial = client.get("/api/checklist", headers=alex_headers)
    assert initial.status_code == 200
    body = initial.json()
    assert body["totalItems"] == 16
    assert body["completedItems"] == 6
    assert body["completionPercentage"] == 38

    # Default item cannot be deleted -> 400
    del_default = client.delete("/api/checklist/1", headers=alex_headers)
    assert del_default.status_code == 400

    # Add custom item
    added = client.post(
        "/api/checklist",
        headers=alex_headers,
        json={"phase": "BEFORE", "label": "Pack pull buoy"},
    )
    assert added.status_code == 201
    assert added.json()["totalItems"] == 17
    custom_item = next(i for i in added.json()["items"] if i["label"] == "Pack pull buoy")
    assert custom_item["isCustom"] is True

    # Toggle custom item
    toggled = client.put(
        f"/api/checklist/{custom_item['id']}",
        headers=alex_headers,
        json={"completed": True},
    )
    assert toggled.status_code == 200
    assert toggled.json()["completedItems"] == 7

    # Delete custom item
    deleted = client.delete(f"/api/checklist/{custom_item['id']}", headers=alex_headers)
    assert deleted.status_code == 200
    assert deleted.json()["totalItems"] == 16

    # Reset checklist
    reset_res = client.post("/api/checklist/reset", headers=alex_headers)
    assert reset_res.status_code == 200
    assert reset_res.json()["completedItems"] == 0
    assert reset_res.json()["completionPercentage"] == 0


def test_dashboard_endpoint(client, alex_headers):
    dash = client.get("/api/dashboard", headers=alex_headers)
    assert dash.status_code == 200
    d = dash.json()
    assert d["fullName"] == "Alex Morgan"
    assert d["totalSessions"] == 7
    assert d["totalDistanceMeters"] == 7550
    assert len(d["weeklyLabels"]) == 7
    assert len(d["weeklyDistances"]) == 7
    assert len(d["weeklyDurations"]) == 7
    assert len(d["recentSessions"]) == 5
    assert "Freestyle" in d["styleDistances"]
