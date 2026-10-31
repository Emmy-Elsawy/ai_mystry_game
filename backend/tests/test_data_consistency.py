import json
from pathlib import Path

from app.models.cases import CASES, PRIVATE_BY_ID

ROOT = Path(__file__).resolve().parents[1]
PACKS = ROOT / "tests" / "packs"


def test_runtime_case_data_matches_final_player_and_server_packs():
    for case in CASES:
        cid = case["id"]
        player_pack = json.loads((PACKS / f"{cid.lower()}-player-data.json").read_text(encoding="utf-8"))
        server_pack = json.loads((PACKS / f"{cid.lower()}-server-only.json").read_text(encoding="utf-8"))
        assert case == player_pack
        private = PRIVATE_BY_ID[cid]
        assert private == server_pack

        evidence_ids = {e["id"].upper() for e in case["evidence"]}
        suspect_ids = {s["id"] for s in case["suspects"]}
        assert set(private["evidence_status"]) == evidence_ids
        assert set(private["ground_truth"]["key_evidence"]) <= evidence_ids
        assert any(s["name"] == private["ground_truth"]["culprit"] for s in case["suspects"])

        for evidence in case["evidence"]:
            assert set(evidence["suspects"]) <= suspect_ids
        for relation in private["evidence_relationships"]:
            assert relation["evidence_id_a"] in evidence_ids
            assert relation["evidence_id_b"] in evidence_ids
        for path in private["recommended_investigation_paths"]:
            assert set(path) <= evidence_ids
