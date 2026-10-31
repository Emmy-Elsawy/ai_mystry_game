import uuid

from fastapi.testclient import TestClient

from app.main import app
from app.models.cases import CASES


def test_hint_levels_and_empty_investigation_state():
    pid = f"hint-{uuid.uuid4().hex}"
    with TestClient(app) as client:
        for level in (1, 2, 3):
            response = client.get("/api/cases/CASE-001/hint", params={"player_id": pid, "level": level})
            assert response.status_code == 200
            assert response.json()["level"] == level
            assert response.json()["hint"]

        for evidence in CASES[0]["evidence"]:
            response = client.post("/api/actions", json={
                "case_id": "CASE-001", "player_id": pid,
                "action_type": "evidence_viewed", "metadata": {"evidence_id": evidence["id"]},
            })
            assert response.status_code == 200
        empty = client.get("/api/cases/CASE-001/hint", params={"player_id": pid, "level": 3}).json()
        assert empty["evidenceIds"] == []
        assert "examined every clue" in empty["hint"]


def test_public_routes_do_not_expose_private_case_metadata():
    forbidden = ("ground_truth", "red_herring", "key_clue", "evidence_relationships", "named in")
    with TestClient(app) as client:
        paths = [
            "/api/cases", "/api/cases/CASE-001", "/api/cases/CASE-001/recommendations",
            "/api/cases/CASE-001/hint", "/cases", "/cases/CASE-001",
            "/cases/CASE-001/evidence", "/cases/CASE-001/suspects",
            "/cases/CASE-001/recommendations", "/players/safety-test/cases/CASE-001/history",
        ]
        for path in paths:
            response = client.get(path, params={"player_id": "safety-test"})
            assert response.status_code == 200, (path, response.text)
            body = response.text.lower()
            for term in forbidden:
                assert term not in body, (path, term)
        assert client.get("/api/cases/CASE-001/reveal", params={"player_id": "safety-test"}).status_code == 403


def test_recommendation_impressions_are_validated_and_counted_in_reveal():
    pid = f"impression-{uuid.uuid4().hex}"
    with TestClient(app) as client:
        bad = client.post("/api/actions", json={"case_id": "CASE-001", "player_id": pid,
            "action_type": "recommendation_shown", "metadata": {"evidence_ids": ["E99"]}})
        assert bad.status_code == 422
        shown = client.post("/api/actions", json={"case_id": "CASE-001", "player_id": pid,
            "action_type": "recommendation_shown", "metadata": {"evidence_ids": ["E4", "E3"]}})
        assert shown.status_code == 200
        followed = client.post("/api/actions", json={"case_id": "CASE-001", "player_id": pid,
            "action_type": "recommendation_followed", "metadata": {"evidence_id": "E4"}})
        assert followed.status_code == 200
        theory = client.post("/api/cases/CASE-001/theory", json={"player_id": pid,
            "suspect_id": "daniel", "supporting_evidence_ids": ["E1"],
            "reasoning_text": "The bank evidence places Daniel there."})
        assert theory.status_code == 200
        summary = client.get("/api/cases/CASE-001/reveal", params={"player_id": pid}).json()["investigation_summary"]
        assert summary["recommendations_shown"] == 2
        assert summary["recommendation_follow_rate"] == 50
        assert summary["evidence_ignored"] == 9


def test_investigation_time_is_bounded_and_reported():
    pid = f"time-{uuid.uuid4().hex}"
    with TestClient(app) as client:
        for seconds, expected in ((0, 422), (16, 422), ("bad", 422), (15, 200)):
            response = client.post("/api/actions", json={"case_id": "CASE-001", "player_id": pid,
                "action_type": "investigation_time", "metadata": {"seconds": seconds}})
            assert response.status_code == expected
        client.post("/api/cases/CASE-001/theory", json={"player_id": pid,
            "suspect_id": "daniel", "supporting_evidence_ids": ["E1"],
            "reasoning_text": "The bank evidence places Daniel at the scene."})
        summary = client.get("/api/cases/CASE-001/reveal", params={"player_id": pid}).json()["investigation_summary"]
        assert summary["active_time_seconds"] == 15


def test_pair_analysis_counts_both_exhibits_as_explored():
    pid = f"pair-summary-{uuid.uuid4().hex}"
    with TestClient(app) as client:
        pair = client.post("/api/evidence/analyze", json={"case_id": "CASE-001", "player_id": pid,
            "evidence_id_1": "E1", "evidence_id_2": "E2"})
        assert pair.status_code == 200
        client.post("/api/cases/CASE-001/theory", json={"player_id": pid,
            "suspect_id": "daniel", "supporting_evidence_ids": ["E1"],
            "reasoning_text": "The statement conflicts with the bank footage."})
        summary = client.get("/api/cases/CASE-001/reveal", params={"player_id": pid}).json()["investigation_summary"]
        assert summary["evidence_explored"] == 2
        assert summary["evidence_ignored"] == 7
