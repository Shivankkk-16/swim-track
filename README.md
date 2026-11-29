# SwimTrack — Personal Swimming Tracker & Fitness Diary

SwimTrack is a full-stack personal swimming and fitness tracker built with **Python 3.11+**, **FastAPI**, **Uvicorn**, **Pydantic**, **Bootstrap 5**, and **Chart.js**.

It uses an **in-memory dummy data store** (Python lists and dictionaries) with **no database required**—all sample data loads automatically on startup and resets cleanly when the server restarts.

## Features

- **Authentication (JWT + BCrypt)**: Sign up, log in with username or email, view current session, and log out with token revocation.
- **Dashboard & Charts**: Summary KPI cards, 7-day swimming distance bar chart, stroke breakdown doughnut chart, and recent sessions table.
- **Swimming Session Tracker**: Log, edit, delete, and filter (`all`, `daily`, `weekly`, `monthly`) swimming sessions across Freestyle, Backstroke, Breaststroke, Butterfly, and Individual Medley with automatic speed calculations (`m/min` and `km/h`).
- **Body Weight History**: Track body weight records over time with summary metrics (current, starting, net change) and a Chart.js progress line chart.
- **Personal Swimming Goals**: Create, edit, delete, and toggle completion status for swimming milestones.
- **Pre / During / After Swim Checklist**: Track readiness percentage, toggle items, add custom checklist items, delete custom items, and reset between swims.
- **Personal Profile & Swimming Guide**: Update swimmer profile details, upload/remove a profile photo, and browse the public Swimming Guide (`knowledge.html`).

## Project Structure

```text
SwimTrack/
├── backend/
│   ├── app/
│   │   ├── core/          # Settings & BCrypt/JWT security helpers
│   │   ├── models/        # Thread-safe in-memory dummy store (lists & dicts)
│   │   ├── routers/       # FastAPI REST endpoints (/api/*)
│   │   ├── schemas/       # Pydantic v2 request/response models
│   │   ├── services/      # Business logic services
│   │   ├── dependencies.py
│   │   └── main.py        # FastAPI app + static frontend mount
│   └── tests/             # Pytest API & integration tests
├── frontend/
│   ├── css/style.css
│   ├── js/                # Vanilla JS API client, auth, layout, Chart.js pages
│   └── *.html             # Bootstrap 5 UI pages
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Demo Accounts

Pre-seeded in memory on every server start:

| Username | Email | Password |
| --- | --- | --- |
| `alex_swim` | `alex@swimtrack.com` | `SwimUser@123` |
| `priya_swim` | `priya@swimtrack.com` | `SwimUser@123` |

## Prerequisites

- Python 3.11 or higher

## Setup & Run

1. **Create and activate a virtual environment** (recommended):

   ```bash
   python -m venv .venv
   # Windows PowerShell:
   .venv\Scripts\Activate.ps1
   # macOS/Linux:
   source .venv/bin/activate
   ```

2. **Install dependencies**:

   ```bash
   pip install -r requirements.txt
   ```

3. **(Optional) Configure environment variables**:

   ```bash
   copy .env.example .env   # Windows
   # cp .env.example .env   # macOS/Linux
   ```

4. **Run the FastAPI server**:

   ```bash
   uvicorn --app-dir backend app.main:app --reload --host 127.0.0.1 --port 8000
   ```

   *(Alternatively, from inside `backend/`: `uvicorn app.main:app --reload`)*

5. **Open the application**:

   - Web App: http://127.0.0.1:8000/
   - Swagger API Docs: http://127.0.0.1:8000/docs
   - Health Check: http://127.0.0.1:8000/api/health

## Running Tests

```bash
pytest backend/tests -v
```
