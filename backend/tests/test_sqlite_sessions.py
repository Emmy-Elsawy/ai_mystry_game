from datetime import datetime, timedelta, timezone
import hashlib

from app.services.storage import SQLiteStore


def test_sessions_survive_store_reopen_expire_and_revoke(tmp_path):
    path = tmp_path / "sessions.db"
    store = SQLiteStore(path)
    store.init()
    token_hash = hashlib.sha256(b"opaque-session").hexdigest()
    expired_hash = hashlib.sha256(b"expired-session").hexdigest()
    store.create_session(token_hash, "player-7", (datetime.now(timezone.utc) + timedelta(days=1)).isoformat())
    store.create_session(expired_hash, "old-player", (datetime.now(timezone.utc) - timedelta(seconds=1)).isoformat())

    reopened = SQLiteStore(path)
    assert reopened.session_player(token_hash) == "player-7"
    assert reopened.session_player(expired_hash) is None
    reopened.delete_session(token_hash)
    assert reopened.session_player(token_hash) is None
