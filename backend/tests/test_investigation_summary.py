import uuid
from fastapi.testclient import TestClient
from app.main import app

CASE = "CASE-001"

def _post(c, path, body):
    r = c.post(f"/api{path}", json=body)
    assert r.status_code == 200, (path, r.status_code, r.text)
    return r

def test_investigation_summary_numbers():
    pid = f"summary-test-{uuid.uuid4().hex[:8]}"   # fresh player every run
    with TestClient(app) as c:
        for e in ("E1", "E2", "E3", "E4"):
            _post(c, "/actions", {"case_id": CASE, "player_id": pid,
                                  "action_type": "evidence_viewed", "metadata": {"evidence_id": e}})
        _post(c, "/actions", {"case_id": CASE, "player_id": pid, "action_type": "pair_analyzed",
                              "metadata": {"evidence_1": "E2", "evidence_2": "E4"}})
        _post(c, "/actions", {"case_id": CASE, "player_id": pid, "action_type": "recommendation_followed",
                              "metadata": {"evidence_id": "E5"}})
        _post(c, "/actions", {"case_id": CASE, "player_id": pid, "action_type": "investigation_time",
                              "metadata": {"seconds": 15}})
        for lvl in (1, 2):
            assert c.get(f"/api/cases/{CASE}/hint", params={"player_id": pid, "level": lvl}).status_code == 200
        _post(c, f"/cases/{CASE}/theory", {
            "player_id": pid, "suspect_id": "daniel",
            "supporting_evidence_ids": ["E1", "E4", "E9"],
            "reasoning_text": "Daniel said he went home, but the office CCTV shows him taking the checkbook."})
        s = c.get(f"/api/cases/{CASE}/reveal", params={"player_id": pid}).json()["investigation_summary"]

    assert s == {
        "evidence_explored": 4, "evidence_total": 9,
        "key_clues_found": 3, "key_clues_total": 5,
        "suspects_investigated": 2, "suspects_total": 4,
        "pairs_analyzed": 1,
        "contradictions_found": 1, "contradictions_total": 2,
        "recommendations_followed": 1,
        "recommendations_shown": 0,
        "recommendation_follow_rate": 0,
        "evidence_ignored": 5,
        "hints_requested": 2,
        "active_time_seconds": 15,
    }

def test_reveal_is_locked_before_theory():
    pid = f"summary-test-{uuid.uuid4().hex[:8]}"
    with TestClient(app) as c:
        r = c.get(f"/api/cases/{CASE}/reveal", params={"player_id": pid})
    assert r.status_code == 403   # no culprit or summary leaks before a theory exists

def test_public_case_does_not_leak_answers():
    with TestClient(app) as c:
        text = c.get(f"/api/cases/{CASE}", params={"player_id": "demo-player"}).text.lower()
    for word in ("culprit", "red_herring", "key_clue", "ground_truth", "named in"):
        assert word not in text
