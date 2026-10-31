"""Settings read from environment variables (and an optional .env file). Never hard-code secrets."""
from __future__ import annotations
import os
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = APP_DIR.parent
DATA_DIR = APP_DIR / "data"

# Load only the backend-local environment file. Secrets never belong in the frontend.
try:
    from dotenv import load_dotenv
    load_dotenv(PROJECT_ROOT / ".env", override=False)
except ImportError:  # plain environment variables still work
    pass

DATABASE_PATH = Path(os.getenv("DATABASE_PATH", str(PROJECT_ROOT / "player_history.db")))
AI_PROVIDER = os.getenv("AI_PROVIDER", "gemini").strip().lower()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
AI_TIMEOUT_MS = max(10000, min(30000, int(os.getenv("AI_TIMEOUT_MS", "20000"))))

CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()]
