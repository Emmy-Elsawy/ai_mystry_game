import uuid

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.models.cases import CASES, get_case


@pytest.mark.parametrize("case", CASES, ids=lambda case: case["id"])
def test_case_can_be_played_from_dossier_to_gated_reveal(case):
    pid = f"playthrough-{uuid.uuid4().hex}"
    cid = case["id"]
    private = get_case(cid)[1]
    culprit = next(s for s in case["suspects"] if s["name"] == private["ground_truth"]["culprit"])

    with TestClient(app) as client:
        dossier = client.get(f"/api/cases/{cid}", params={"player_id": pid})
        assert dossier.status_code == 200
        assert len(dossier.json()["case"]["evidence"]) == len(case["evidence"])
        assert client.get(f"/api/cases/{cid}/reveal", params={"player_id": pid}).status_code == 403

        for evidence in case["evidence"]:
            result = client.post("/api/actions", json={"case_id": cid, "player_id": pid,
                "action_type": "evidence_viewed", "metadata": {"evidence_id": evidence["id"]}})
            assert result.status_code == 200
        pair = client.post("/api/evidence/analyze", json={"case_id": cid, "player_id": pid,
            "evidence_id_1": case["evidence"][0]["id"], "evidence_id_2": case["evidence"][1]["id"]})
        assert pair.status_code == 200
        assert pair.json()["result"]["connection_type"]

        theory = client.post(f"/api/cases/{cid}/theory", json={"player_id": pid,
            "suspect_id": culprit["id"], "supporting_evidence_ids": private["ground_truth"]["key_evidence"],
            "reasoning_text": "The official key exhibits and their timeline support this suspect."})
        assert theory.status_code == 200
        assert theory.json()["ai_evaluation"]["engine"] in {"gemini", "rules"}
        assert theory.json()["ai_evaluation"]["correct_suspect"] is True
        reveal = client.get(f"/api/cases/{cid}/reveal", params={"player_id": pid})
        assert reveal.status_code == 200
        result = reveal.json()
        assert result["official_outcome"]["culprit_name"] == culprit["name"]
        assert result["investigation_summary"]["evidence_explored"] == len(case["evidence"])
        assert result["player_theory"]["solved"] is True
        assert result["player_theory"]["ai_evaluation"]["correct_suspect"] is True

        assert client.post(f"/api/cases/{cid}/replay", json={"player_id": pid}).status_code == 200
        replayed = client.get(f"/api/cases/{cid}", params={"player_id": pid}).json()
        assert replayed["investigation"]["viewed_evidence"] == []
