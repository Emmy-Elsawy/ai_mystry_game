# AI Mystery Investigation — Backend

FastAPI backend with player-safe case data, private server-side solutions, action tracking, deterministic recommendations, hints, theory scoring, and gated case reveals. Player history is stored locally in SQLite.

## Run (Windows PowerShell, from this folder)

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
py -m uvicorn app.main:app --reload --port 8000
```

Open <http://127.0.0.1:8000/docs>. The database is created automatically at `player_history.db`. Override its location with `DATABASE_PATH` if needed.

To enable Gemini pair analysis and theory feedback, copy `.env.example` to `.env` and set `GEMINI_API_KEY` to a key from Google AI Studio. The key remains backend-only. If it is absent or the provider call fails, the API uses deterministic local review. The official suspect decision and game score always come from backend case data.

Local administrators can reset a registered player's password with `py -m app.admin reset-password` from this folder. The command prompts for the account email and new password, stores a fresh salted password hash, and revokes that player's sessions. It does not send email.

## Endpoints

- `GET /health`
- `GET /cases`, `GET /cases/{case_id}`, `GET /cases/{case_id}/suspects`, `GET /cases/{case_id}/evidence`
- `POST /actions` — record evidence views, collection, pair analysis, recommendation follows, and game progress
- `POST /evidence/analyze` — analyze a pair of evidence IDs
- `GET /cases/{case_id}/recommendations?player_id=` — up to three ranked clues
- `GET /players/{player_id}/cases/{case_id}/history` — player action history
- `/api/...` — the React game's accounts, progress, theory, replay, and reveal API

The unprefixed routes are the original recommendation API contract. The `/api/...` routes serve the frontend. Both route families are intentional. Public case routes omit the culprit, solution, clue importance labels, and relationship graph. A reveal returns 403 until the player submits a theory.

## Storage

SQLite stores all player accounts and actions in `player_history.db`; data persists when the server restarts. The file is ignored by Git. To reset local demo data, stop the backend and remove `player_history.db`; the app creates a new empty database next time it starts.

## Recommendation rules

Recommendations are deterministic and run locally. Suspect focus, direct evidence relationships, unresolved contradictions, red-herring labels, and clue history contribute to rank. Evidence already viewed, collected, or pair-analyzed is excluded. Directly connected clues break equal-score ties, followed by numeric evidence ID. New investigations start with a case-specific opening clue. Every red herring receives the documented -1 penalty. The original worked example has two inconsistencies with its written rules (E5's score assumes a two-hop relation, and E8 omits the red-herring penalty); this implementation follows the direct-link and penalty rules and tests those results. Recommendation explanations do not identify the culprit. Optional Gemini review receives only the two selected exhibit texts for pair analysis. Theory feedback receives the submitted reasoning and server-supplied case evidence; truth-sensitive fields and the official score are calculated locally.

## Limits

Login and guest entry issue opaque bearer tokens stored as hashes in SQLite. Every player-specific request requires a valid matching session. Sign-in attempts are limited after five failures per source address. Password recovery email is not configured. Review HTTPS and session security before exposing the app publicly.

The root README contains the full frontend/backend run steps and test commands. Run backend tests from the project folder with `py -m pytest`.
