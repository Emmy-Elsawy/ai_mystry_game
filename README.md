# AI Mystery Investigation

A React/Vite investigation game connected to a FastAPI backend. The backend serves the built web app in single-server mode and stores player history in local SQLite by default. Three case packs, clue recommendations, progressive hints, evidence-pair analysis, theory submission, and a gated reveal are included.

## Run locally on Windows

Open two PowerShell terminals from the project folder.

Terminal 1, start the backend:

```powershell
cd "D:\AI.461 project\mystery-investigation-connected\project\backend"
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
py -m uvicorn app.main:app --reload --port 8000
```

Gemini model review is optional. To enable it, copy `backend/.env.example` to `backend/.env` and add your Google AI Studio API key as `GEMINI_API_KEY`. Keep the key in that ignored backend file; never add it to the frontend. When enabled, exhibit text, submitted theory text, and the official decisive exhibit details used for theory feedback are sent to Google; player IDs and email addresses are not included. Without a key, pair analysis and theory review use deterministic local rules.

Terminal 2, install and start the frontend:

```powershell
cd "D:\AI.461 project\mystery-investigation-connected\project\frontend"
npm ci
npm run dev
```

Open <http://localhost:3000>. The frontend proxies `/api` requests to <http://127.0.0.1:8000>. API documentation is at <http://localhost:8000/docs>.

For a local production-style single-server run (no Docker or external hosting), run `npm ci` and `npm run build` in `frontend`, then start the backend from `backend` with `py -m uvicorn app.main:app --host 127.0.0.1 --port 8000`. Open <http://localhost:8000>.

## Local administrator password recovery

This local-only project does not send reset emails. From `backend`, activate `.venv` and run `py -m app.admin reset-password`. The administrator enters the account email, then enters and confirms a new password. The command stores a fresh password hash and revokes all existing sessions for that account. It does not print or store the password in command history.

## Tests and build checks

From the project folder:

```powershell
backend\.venv\Scripts\python.exe -m pytest
```

From `frontend`:

```powershell
npm test
npm run lint
npm run build
```

## Responsive and accessibility checks

The local browser check covers desktop, tablet, and a 355px phone viewport. Headquarters, case archives, investigation, sign-in, evidence selection, and evidence details were checked for horizontal overflow and keyboard operation. Form controls and selection actions expose accessible names and state; the evidence details dialog supports Escape, contains keyboard focus, and returns focus to the control that opened it. A browser contrast scan on the inspected sign-in and investigation screens found no text below the 4.5:1 normal-text threshold. This is a practical manual check, not a formal accessibility certification or a substitute for testing with a dedicated screen reader.

## Data

- SQLite is the default and persists to `backend/player_history.db` across restarts. A fresh clone creates it automatically on first launch.
- Set `DATABASE_PATH` in the environment if you need to store the SQLite database at a different path.
- Recommendation scoring and official theory outcomes are deterministic and server-controlled. When configured, Gemini reviews exhibit pairs and gives structured feedback on submitted theories using backend case facts; the backend falls back to local rules if no key is configured or a request fails.
- The `/api/...` routes provide the React game's account and progress contract. The unprefixed routes (`/cases`, `/actions`, `/players`, `/evidence/analyze`) are the original recommendation API contract; both route families remain available.
- Registered and generated guest accounts receive opaque bearer sessions stored as hashes in SQLite. Sessions expire after one day, or 30 days when “Remember” is selected. Sign-in is rate-limited after five failed attempts per source address.
- Password reset is local administrator recovery through `py -m app.admin reset-password`; no email provider is configured.
- The project is intentionally local-only. It has not been deployed to an online host.

See [HANDOFF.md](HANDOFF.md), [backend/README.md](backend/README.md), and [frontend/README.md](frontend/README.md) for implementation and API notes.
