"""In-memory dummy data store using Python lists and dictionaries (no database).

Note: All changes made while the server is running are kept in memory only
and automatically reset to the initial dummy dataset when the FastAPI server restarts.
"""

from datetime import date, datetime, timedelta, timezone
from threading import Lock
from typing import Any

from app.core.security import hash_password

DEFAULT_CHECKLIST_ITEMS: list[tuple[str, str, int]] = [
    ("BEFORE", "Pack swimming clothes.", 1),
    ("BEFORE", "Pack swimming goggles.", 2),
    ("BEFORE", "Pack swimming cap.", 3),
    ("BEFORE", "Carry a water bottle.", 4),
    ("BEFORE", "Complete a light warm-up.", 5),
    ("BEFORE", "Check pool safety rules.", 6),
    ("DURING", "Start with an easy warm-up.", 7),
    ("DURING", "Practice swimming technique.", 8),
    ("DURING", "Complete planned swimming laps.", 9),
    ("DURING", "Take breaks when required.", 10),
    ("DURING", "Stay hydrated.", 11),
    ("AFTER", "Complete a cool-down.", 12),
    ("AFTER", "Record swimming distance.", 13),
    ("AFTER", "Record swimming duration.", 14),
    ("AFTER", "Take a shower.", 15),
    ("AFTER", "Save today's swimming session.", 16),
]


class InMemoryStore:
    """Thread-safe in-memory storage holding sample users and fitness records."""

    def __init__(self) -> None:
        self.lock = Lock()
        self.users: list[dict[str, Any]] = []
        self.profiles: dict[int, dict[str, Any]] = {}
        self.sessions: list[dict[str, Any]] = []
        self.weights: list[dict[str, Any]] = []
        self.goals: list[dict[str, Any]] = []
        self.checklist_items: list[dict[str, Any]] = []
        # Keyed by user_id -> {checklist_item_id: bool}
        self.checklist_progress: dict[int, dict[int, bool]] = {}
        self._counters: dict[str, int] = {}
        self.reset()

    def next_id(self, entity_name: str) -> int:
        current = self._counters.get(entity_name, 0) + 1
        self._counters[entity_name] = current
        return current

    def reset(self) -> None:
        """Restore predefined dummy data."""
        with self.lock:
            self.users = []
            self.profiles = {}
            self.sessions = []
            self.weights = []
            self.goals = []
            self.checklist_items = []
            self.checklist_progress = {}
            self._counters = {
                "users": 0,
                "sessions": 0,
                "weights": 0,
                "goals": 0,
                "checklist_items": 0,
            }
            self._seed_dummy_data()

    def _seed_dummy_data(self) -> None:
        now = datetime.now(timezone.utc)
        today = date.today()

        # Seed standard checklist items
        for phase, label, order in DEFAULT_CHECKLIST_ITEMS:
            item_id = self.next_id("checklist_items")
            self.checklist_items.append(
                {
                    "id": item_id,
                    "phase": phase,
                    "label": label,
                    "display_order": order,
                    "owner_user_id": None,  # Shared default item
                }
            )

        # Sample User 1: Primary Demo Account (alex_swim / SwimUser@123)
        alex_id = self.next_id("users")
        self.users.append(
            {
                "id": alex_id,
                "full_name": "Alex Morgan",
                "username": "alex_swim",
                "email": "alex@swimtrack.com",
                "password_hash": hash_password("SwimUser@123"),
                "created_at": now - timedelta(days=30),
            }
        )
        self.profiles[alex_id] = {
            "user_id": alex_id,
            "full_name": "Alex Morgan",
            "age": 21,
            "body_weight_kg": 68.4,
            "height_cm": 174.0,
            "experience_level": "Intermediate",
            "swimming_goal": "Swim 1,500m continuously with smooth bilateral breathing",
            "preferred_pool": "City Aquatic Center",
            "profile_picture": None,
        }

        demo_sessions = [
            (today - timedelta(days=22), "City Aquatic Center", 35, 800, "Freestyle", 32, "Focused on steady breathing rhythm."),
            (today - timedelta(days=18), "University Pool", 40, 1000, "Breaststroke", 40, "Worked on smooth glide after each kick."),
            (today - timedelta(days=13), "City Aquatic Center", 45, 1200, "Backstroke", 48, "Maintained straight arm entry and hip rotation."),
            (today - timedelta(days=9), "City Aquatic Center", 50, 1400, "Freestyle", 56, "Consistent pace across all laps."),
            (today - timedelta(days=5), "University Pool", 30, 600, "Butterfly", 24, "Short drills with kickboard and two-beat rhythm."),
            (today - timedelta(days=3), "City Aquatic Center", 45, 1300, "Individual Medley", 52, "Alternated all four strokes for endurance."),
            (today - timedelta(days=1), "City Aquatic Center", 40, 1250, "Freestyle", 50, "Strong finish with 5-minute easy cool-down."),
        ]
        for s_date, pool, duration, distance, style, laps, notes in demo_sessions:
            self.sessions.append(
                {
                    "id": self.next_id("sessions"),
                    "user_id": alex_id,
                    "session_date": s_date,
                    "pool_name": pool,
                    "duration_minutes": duration,
                    "distance_meters": distance,
                    "swimming_style": style,
                    "laps": laps,
                    "notes": notes,
                }
            )

        demo_weights = [
            (today - timedelta(days=28), 69.8, "Baseline measurement"),
            (today - timedelta(days=21), 69.4, "After week 1 regular swims"),
            (today - timedelta(days=14), 69.0, "Steady hydration and routine"),
            (today - timedelta(days=7), 68.7, "Morning check-in"),
            (today - timedelta(days=1), 68.4, "Feeling energetic after workouts"),
        ]
        for w_date, weight_kg, notes in demo_weights:
            self.weights.append(
                {
                    "id": self.next_id("weights"),
                    "user_id": alex_id,
                    "record_date": w_date,
                    "weight_kg": weight_kg,
                    "notes": notes,
                }
            )

        demo_goals = [
            ("Swim 3 times every week", "Build a steady Monday-Wednesday-Friday swimming routine.", today + timedelta(days=14), True),
            ("Practice Backstroke technique", "Complete 10 focused laps concentrating on shoulder rotation.", today - timedelta(days=2), True),
            ("Complete 1,500m Freestyle session", "Maintain relaxed breathing without long pauses.", today + timedelta(days=21), False),
            ("Learn Butterfly timing drills", "Practice dolphin kick and rhythmic breathing.", today + timedelta(days=30), False),
        ]
        for title, desc, target_dt, completed in demo_goals:
            self.goals.append(
                {
                    "id": self.next_id("goals"),
                    "user_id": alex_id,
                    "title": title,
                    "description": desc,
                    "target_date": target_dt,
                    "completed": completed,
                    "created_at": now - timedelta(days=15),
                    "completed_at": (now - timedelta(days=2)) if completed else None,
                }
            )

        self.checklist_progress[alex_id] = {
            item["id"]: (item["phase"] == "BEFORE")
            for item in self.checklist_items
        }

        # Sample User 2: Second Demo User for multi-user isolation demo (priya_swim / SwimUser@123)
        priya_id = self.next_id("users")
        self.users.append(
            {
                "id": priya_id,
                "full_name": "Priya Nair",
                "username": "priya_swim",
                "email": "priya@swimtrack.com",
                "password_hash": hash_password("SwimUser@123"),
                "created_at": now - timedelta(days=10),
            }
        )
        self.profiles[priya_id] = {
            "user_id": priya_id,
            "full_name": "Priya Nair",
            "age": 20,
            "body_weight_kg": 56.5,
            "height_cm": 163.0,
            "experience_level": "Beginner",
            "swimming_goal": "Complete 500m Breaststroke comfortably",
            "preferred_pool": "Metro Sports Pool",
            "profile_picture": None,
        }
        self.sessions.append(
            {
                "id": self.next_id("sessions"),
                "user_id": priya_id,
                "session_date": today - timedelta(days=2),
                "pool_name": "Metro Sports Pool",
                "duration_minutes": 25,
                "distance_meters": 450,
                "swimming_style": "Breaststroke",
                "laps": 18,
                "notes": "Practiced calm breathing and glide.",
            }
        )
        self.weights.append(
            {
                "id": self.next_id("weights"),
                "user_id": priya_id,
                "record_date": today - timedelta(days=2),
                "weight_kg": 56.5,
                "notes": "Initial record",
            }
        )
        self.goals.append(
            {
                "id": self.next_id("goals"),
                "user_id": priya_id,
                "title": "Swim twice a week",
                "description": "Stay consistent on Tuesday and Saturday mornings.",
                "target_date": today + timedelta(days=20),
                "completed": False,
                "created_at": now - timedelta(days=5),
                "completed_at": None,
            }
        )
        self.checklist_progress[priya_id] = {}


store = InMemoryStore()
