from fastapi.testclient import TestClient
from app.main import app

import pytest

@pytest.fixture(autouse=True)
def client():
    global c
    with TestClient(app) as c:
        yield

def act(pid, t, **meta):
    r = c.post("/api/actions", json={"case_id": "case-001", "player_id": pid, "action_type": t, "metadata": meta}); assert r.status_code == 200, r.text
    return r.json()

def test_cases_and_no_leaks():
    d = c.get("/api/cases?player_id=p1").json()
    assert [x["id"] for x in d["cases"]] == ["case-001", "case-002", "case-003"]
    body = c.get("/api/cases/case-001?player_id=p1").text.lower()
    assert "culprit" not in body and "key_clue" not in body and "red_herring" not in body
    assert c.get("/api/cases/case-001/reveal?player_id=p1").status_code == 403

def test_progress_theory_reveal_replay():
    pid = "p2"
    act(pid, "evidence_viewed", evidence_id="E1"); act(pid, "evidence_viewed", evidence_id="E2")
    assert act(pid, "evidence_viewed", evidence_id="E1")["player_stats"]["xp"] == 70  # 2 views + first_clue, repeat ignored
    rec = c.get(f"/api/cases/case-001/recommendations?player_id={pid}").json()["recommendations"]
    assert rec[0]["evidence_id"] == "E4"  # matches PDF scenario (E1+E2 viewed -> E4 first)
    a = c.post("/api/evidence/analyze", json={"case_id": "case-001", "player_id": pid, "evidence_id_1": "E2", "evidence_id_2": "E1"}).json()
    assert a["result"]["connection_type"] == "contradiction"
    bad = c.post("/api/cases/case-001/theory", json={"player_id": pid, "suspect_id": "sarah", "supporting_evidence_ids": ["E6"], "reasoning_text": "x" * 30}).json()
    assert bad["solved"] is False
    assert c.post("/api/cases/case-001/theory", json={"player_id": pid, "suspect_id": "daniel", "supporting_evidence_ids": ["E1"], "reasoning_text": "x" * 30}).status_code == 409
    rv = c.get(f"/api/cases/case-001/reveal?player_id={pid}").json()
    assert rv["official_outcome"]["culprit_name"] == "Daniel Reed"
    c.post("/api/cases/case-001/replay", json={"player_id": pid})
    inv = c.get(f"/api/cases/case-001?player_id={pid}").json()
    assert inv["investigation"]["viewed_evidence"] == [] and "theory_submitted" not in inv["investigation"]
    assert act(pid, "evidence_viewed", evidence_id="E1")["success"]  # re-view works after replay
    good = c.post("/api/cases/case-001/theory", json={"player_id": pid, "suspect_id": "daniel", "supporting_evidence_ids": ["E1", "E3", "E4", "E5", "E9"], "reasoning_text": "Daniel lied about going home." * 3}).json()
    assert good["solved"] and good["score"] >= 70
    assert c.get(f"/api/cases/case-001?player_id={pid}").json()["is_completed"]

def test_auth():
    assert c.post("/api/auth/login", json={"email": "a@b.co", "password": "pw"}).status_code == 401
    r = c.post("/api/auth/signup", json={"email": "a@b.co", "password": "passphrase8", "name": "Ann"}); assert r.json()["player"]["name"] == "Ann"
    assert r.json()["access_token"] and r.json()["token_type"] == "bearer"
    assert c.post("/api/auth/signup", json={"email": "a@b.co", "password": "passphrase8"}).status_code == 409
    assert c.post("/api/auth/login", json={"email": "a@b.co", "password": "bad"}).status_code == 401
    login = c.post("/api/auth/login", json={"email": "A@B.co", "password": "passphrase8"}).json()
    assert login["player"]["name"] == "Ann" and login["access_token"]
    pid = r.json()["player"]["id"]
    assert c.get(f"/api/cases?player_id={pid}", headers={"X-Skip-Test-Auth": "1"}).status_code == 401
    auth = {"Authorization": f"Bearer {login['access_token']}"}
    assert c.get(f"/api/cases?player_id={pid}", headers=auth).status_code == 200
    assert c.get("/api/auth/me", headers=auth).json()["player"]["id"] == pid
    assert c.get("/api/cases?player_id=someone-else", headers=auth).status_code == 403
    assert c.post("/api/auth/logout", headers=auth).status_code == 200
    assert c.get(f"/api/cases?player_id={pid}", headers=auth).status_code == 401
    assert c.get("/api/cases?player_id=unregistered-player", headers={"X-Skip-Test-Auth": "1"}).status_code == 401


def test_login_rate_limit():
    from fastapi.testclient import TestClient
    with TestClient(app, client=("198.51.100.41", 50000)) as limited:
        for _ in range(5):
            assert limited.post("/api/auth/login", json={"email": "missing@example.test", "password": "wrong"}).status_code == 401
        response = limited.post("/api/auth/login", json={"email": "missing@example.test", "password": "wrong"})
        assert response.status_code == 429
