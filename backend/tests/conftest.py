import os, sys, tempfile
import re
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
# Tests use a throwaway SQLite file so the real player history is not changed.
os.environ["DATABASE_PATH"] = str(Path(tempfile.mkdtemp()) / "test.db")
os.environ["AI_PROVIDER"] = "rules"  # Test suites stay offline even when developers have a local Gemini key.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# Game endpoint tests represent authenticated players by attaching real temporary local
# session tokens. Tests marked with X-Skip-Test-Auth exercise unauthorized requests directly.
import fastapi.testclient
_OriginalTestClient = fastapi.testclient.TestClient


class SessionTestClient(_OriginalTestClient):
    def request(self, method, url, *args, **kwargs):
        headers = dict(kwargs.get("headers") or {})
        skip_auth = headers.pop("X-Skip-Test-Auth", None)
        has_authorization = any(name.lower() == "authorization" for name in headers)
        parsed_url = urlsplit(str(url))
        path = parsed_url.path
        player_id = (kwargs.get("params") or {}).get("player_id")
        if not player_id:
            player_id = parse_qs(parsed_url.query).get("player_id", [None])[0]
        body = kwargs.get("json")
        if not player_id and isinstance(body, dict):
            player_id = body.get("player_id")
        if not player_id:
            match = re.match(r"/players/([^/]+)", path)
            player_id = match.group(1) if match else None
        if not skip_auth and not has_authorization and player_id and not path.startswith("/api/auth/"):
            from app.services.game import issue_session
            from app.services.storage import STORE
            STORE.init()
            headers["Authorization"] = f"Bearer {issue_session(player_id)}"
        kwargs["headers"] = headers
        return super().request(method, url, *args, **kwargs)


fastapi.testclient.TestClient = SessionTestClient
