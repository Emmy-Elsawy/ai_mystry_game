"""Player-action storage backed by the local SQLite database."""
from __future__ import annotations
import json, sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from .. import config

def dedupe_key(action_type: str, eid: str | None, eid2: str | None) -> str | None:
    if action_type in ("evidence_viewed", "evidence_collected"): return f"{action_type}:{eid}"
    if action_type == "pair_analyzed": return "pair:" + ":".join(sorted([eid or "", eid2 or ""]))
    return None  # recommendation_followed repeats are kept

class SQLiteStore:
    def __init__(self, path: Path): self.path = path
    def _conn(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(self.path); conn.row_factory = sqlite3.Row
        return conn
    def init(self):
        with self._conn() as c:
            c.execute("""CREATE TABLE IF NOT EXISTS player_actions (
                id INTEGER PRIMARY KEY AUTOINCREMENT, player_id TEXT NOT NULL, case_id TEXT NOT NULL,
                action_type TEXT NOT NULL, evidence_id TEXT, evidence_id_2 TEXT,
                metadata_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, dedupe_key TEXT)""")
            cols = [r["name"] for r in c.execute("PRAGMA table_info(player_actions)")]
            if "dedupe_key" not in cols: c.execute("ALTER TABLE player_actions ADD COLUMN dedupe_key TEXT")
            c.execute("CREATE INDEX IF NOT EXISTS idx_actions_player_case ON player_actions(player_id, case_id)")
            c.execute("CREATE UNIQUE INDEX IF NOT EXISTS uq_actions_dedupe ON player_actions(player_id, case_id, dedupe_key) WHERE dedupe_key IS NOT NULL")
            c.execute("""CREATE TABLE IF NOT EXISTS player_sessions (
                token_hash TEXT PRIMARY KEY, player_id TEXT NOT NULL, expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL)""")
    def add(self, player_id, case_id, action_type, eid, eid2, metadata) -> tuple[Any, str, bool]:
        key = dedupe_key(action_type, eid, eid2)
        with self._conn() as c:
            if key:
                row = c.execute("SELECT id, created_at FROM player_actions WHERE player_id=? AND case_id=? AND dedupe_key=?", (player_id, case_id, key)).fetchone()
                if row: return row["id"], row["created_at"], True
            now = datetime.now(timezone.utc).isoformat()
            cur = c.execute("INSERT INTO player_actions (player_id,case_id,action_type,evidence_id,evidence_id_2,metadata_json,created_at,dedupe_key) VALUES (?,?,?,?,?,?,?,?)",
                (player_id, case_id, action_type, eid, eid2, json.dumps(metadata), now, key))
            return cur.lastrowid, now, False
    def list(self, player_id, case_id) -> list[dict]:
        with self._conn() as c:
            rows = c.execute("SELECT * FROM player_actions WHERE player_id=? AND case_id=? ORDER BY id", (player_id, case_id)).fetchall()
        return [{"id": r["id"], "action_type": r["action_type"], "evidence_id": r["evidence_id"], "evidence_id_2": r["evidence_id_2"],
                 "metadata": json.loads(r["metadata_json"]), "created_at": r["created_at"]} for r in rows]

    def create_session(self, token_hash: str, player_id: str, expires_at: str) -> None:
        now = datetime.now(timezone.utc).isoformat()
        with self._conn() as c:
            c.execute("DELETE FROM player_sessions WHERE expires_at<=?", (now,))
            c.execute("INSERT INTO player_sessions (token_hash,player_id,expires_at,created_at) VALUES (?,?,?,?)",
                      (token_hash, player_id, expires_at, now))

    def session_player(self, token_hash: str) -> str | None:
        now = datetime.now(timezone.utc).isoformat()
        with self._conn() as c:
            row = c.execute("SELECT player_id,expires_at FROM player_sessions WHERE token_hash=?", (token_hash,)).fetchone()
        return row["player_id"] if row and row["expires_at"] > now else None

    def delete_session(self, token_hash: str) -> None:
        with self._conn() as c:
            c.execute("DELETE FROM player_sessions WHERE token_hash=?", (token_hash,))

    def delete_player_sessions(self, player_id: str) -> None:
        with self._conn() as c:
            c.execute("DELETE FROM player_sessions WHERE player_id=?", (player_id,))

STORE = SQLiteStore(config.DATABASE_PATH)
