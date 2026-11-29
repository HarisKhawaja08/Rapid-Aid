# Backend

From this directory, create an isolated Python environment and start FastAPI.

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --reload
```

Python 3.12 is the local verification version. If FastAPI and Uvicorn are already installed for it, run `python3.12 -m uvicorn app.main:app --reload` directly.

Open http://127.0.0.1:8000/docs for Swagger UI or run `curl -fsS http://127.0.0.1:8000/health` to check startup.

The API allows credentialed GET and JSON POST requests from `localhost` and `127.0.0.1` on ports 3000 and 3100 by default. Set `FRONTEND_ORIGIN` in the server environment to use a single custom origin. Direct browser clients on the same site must use `credentials: "include"` with cross-origin requests. The Next.js proxy lets the browser use a same-origin session.

## Initialize SQLite

From `backend/`, run `.venv/bin/python -m app.init_db` after installing the requirements. If you use the existing Python 3.12 packages, run `python3.12 -m app.init_db`.

This creates the `users`, `emergency_reports`, `report_responses`, `user_profiles`, `profile_photos`, and `account_sessions` tables in `backend/rapid_aid.sqlite3` and can be rerun safely. Set `RAPID_AID_DB_PATH` to use another database file. Use the same path for initialization and the application. SQLAlchemy enables foreign key enforcement on every connection.

The initializer upgrades existing report tables and assesses reports with no assigned priority. Run it before restarting the backend when updating an existing checkout.

## Office access

After initializing SQLite, run `python3.12 -m app.create_admin` from `backend/` (or use `.venv/bin/python`). It prompts for the administrator’s name, email, and password. Public signup always creates user accounts. The frontend links to Office from the intro page.

Use fictional details for simulation profiles. Account sessions expire after eight hours. Set `RAPID_AID_SECURE_COOKIES=1` when serving the application over HTTPS.

Signup photo processing requires `ffmpeg` on the backend's PATH. The app stores a resized JPEG without embedded metadata.

Office administrators can review simulation reports and record dated responses with a status change. These records remain in the app and do not initiate dispatch.

## Operator access and priority

Run `python3.12 -m app.create_operator` from `backend/` to create an operator. Operators sign in at `/operations`, review the priority-sorted queue, and record review notes.

The priority engine checks immediate danger first, then critical severity, then high severity with three or more people affected. Each of those cases assigns Critical priority. Other reports use the reported severity. The engine stores its rule ID and explanation with the report. Run `python3.12 -m unittest discover -s tests` to check the rule cases.
