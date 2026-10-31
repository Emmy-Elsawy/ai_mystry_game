import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
from fastapi.testclient import TestClient
from app.main import app
from app.models.cases import get_case
from app.services.recommender import score_recommendations

client = TestClient(app)
PRIVATE_KEYS = {"culprit", "solution", "key", "keyEvidence", "links", "ground_truth", "evidence_status", "evidence_relationships"}

def act(pid, case, eid, kind="evidence_viewed"):
    r = client.post("/actions", json={"player_id": pid, "case_id": case, "action_type": kind, "evidence_id": eid})
    assert r.status_code == 201, r.text

def test_case001_recommendation_acceptance_scenario():
    scenario = json.loads((ROOT / "tests" / "recommendation-scenarios.json").read_text())[0]
    with TestClient(app):
        for e in scenario["history"]["viewed"]: act("pdf-p", "CASE-001", e)
        top = client.get("/cases/CASE-001/recommendations", params={"player_id": "pdf-p"}).json()
    assert [r["evidenceId"] for r in top] == scenario["expected_ranked_top_three"]
    exp = scenario["expected_scores"]
    assert [r["score"] for r in top] == [exp[r["evidenceId"]] for r in top]

def test_all_expected_scores_case001():
    scenario = json.loads((ROOT / "tests" / "recommendation-scenarios.json").read_text())[0]
    with TestClient(app):
        for e in scenario["history"]["viewed"]: act("pdf-full", "CASE-001", e)
    case, private = get_case("CASE-001")
    scores = {r["evidenceId"]: r["score"] for r in score_recommendations(case, private, "pdf-full", limit=None)}
    assert scores == scenario["expected_scores"]

def test_viewed_excluded_and_deterministic():
    for e in ("E1", "E2"): act("det", "CASE-001", e)
    a = client.get("/cases/CASE-001/recommendations", params={"player_id": "det"}).json()
    b = client.get("/cases/CASE-001/recommendations", params={"player_id": "det"}).json()
    assert a == b and len(a) <= 3
    act("det", "CASE-001", a[0]["evidenceId"])
    c = client.get("/cases/CASE-001/recommendations", params={"player_id": "det"}).json()
    assert a[0]["evidenceId"] not in {r["evidenceId"] for r in c}

def test_pair_analysis_excludes_and_focuses():
    r = client.post("/evidence/analyze", json={"player_id": "pair", "case_id": "CASE-001", "evidence_id_a": "E1", "evidence_id_b": "E2"})
    assert r.status_code == 201
    ids = {x["evidenceId"] for x in client.get("/cases/CASE-001/recommendations", params={"player_id": "pair"}).json()}
    assert not ids & {"E1", "E2"}

def test_public_routes_leak_nothing():
    for path in ("/cases", "/cases/CASE-001", "/cases/CASE-001/evidence", "/cases/CASE-001/suspects"):
        body = json.dumps(client.get(path).json())
        for k in PRIVATE_KEYS: assert f'"{k}"' not in body, (path, k)
    for case_id in ("CASE-002", "CASE-003"):
        assert client.get(f"/cases/{case_id}/recommendations", params={"player_id": "x"}).status_code == 200

def test_actions_deduped_and_history():
    pid = "hist"
    r1 = client.post("/actions", json={"player_id": pid, "case_id": "CASE-001", "action_type": "evidence_viewed", "evidence_id": "E1"})
    r2 = client.post("/actions", json={"player_id": pid, "case_id": "CASE-001", "action_type": "evidence_viewed", "evidence_id": "E1"})
    assert (r1.status_code, r2.status_code) == (201, 200) and r2.json()["duplicate"] and r1.json()["id"] == r2.json()["id"]
    a = client.post("/evidence/analyze", json={"player_id": pid, "case_id": "CASE-001", "evidence_id_a": "E1", "evidence_id_b": "E2"})
    b = client.post("/evidence/analyze", json={"player_id": pid, "case_id": "CASE-001", "evidence_id_a": "E2", "evidence_id_b": "E1"})
    assert (a.status_code, b.status_code) == (201, 200)
    act(pid, "CASE-001", "E4", "recommendation_followed")
    act(pid, "CASE-001", "E4", "recommendation_followed")
    h = client.get(f"/players/{pid}/cases/CASE-001/history").json()
    assert h["viewed"] == ["E1"] and h["analyzed_pairs"] == [["E1", "E2"]] and h["recommendations_followed"] == ["E4", "E4"]
    assert client.get("/players/nobody/cases/CASE-001/history").json()["actions"] == []
    assert client.get(f"/players/{pid}/cases/CASE-009/history").status_code == 404

def test_history_is_per_case_and_player():
    act("p-a", "CASE-001", "E1"); act("p-a", "CASE-002", "E1")
    assert client.get("/players/p-a/cases/CASE-002/history").json()["viewed"] == ["E1"]
    assert client.get("/players/p-b/cases/CASE-001/history").json()["viewed"] == []

