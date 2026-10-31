import json
from pathlib import Path
from app.services import recommender
from app.models.cases import CASES, get_case

PACKS = Path(r"D:\AI.461 project\mystery-investigation-connected\project\backend\tests\packs")  # <- edit this

class FakeStore:
    def __init__(self, actions): self.actions = actions
    def list(self, player_id, case_id): return self.actions

def act(kind, e1=None, e2=None):
    return {"action_type": kind, "evidence_id": e1, "evidence_id_2": e2}

def run(n, actions, limit=None):
    case = json.loads((PACKS / f"case-00{n}-player-data.json").read_text(encoding="utf-8"))
    private = json.loads((PACKS / f"case-00{n}-server-only.json").read_text(encoding="utf-8"))
    original = recommender.STORE
    try:
        recommender.STORE = FakeStore(actions)
        return recommender.score_recommendations(case, private, "p", limit=limit)
    finally:
        recommender.STORE = original

import pytest

SCENARIOS = json.loads((PACKS / "recommendation-scenarios.json").read_text(encoding="utf-8"))

@pytest.mark.parametrize("sc", SCENARIOS, ids=lambda s: s["name"])
def test_scenario(sc):
    case_id = sc.get("case") or sc["name"][:8]      # the PDF entry has no "case" field
    n = int(case_id[-1])
    history = [act("evidence_viewed", e) for e in sc["history"]["viewed"]]
    history += [act("pair_analyzed", a, b) for a, b in sc["history"]["analyzed_pairs"]]
    rows = run(n, history)
    assert {r["evidenceId"]: r["score"] for r in rows} == sc["expected_scores"]
    assert [r["evidenceId"] for r in rows[:3]] == sc["expected_ranked_top_three"]

def test_viewed_and_analyzed_are_excluded():
    rows = run(1, [act("evidence_viewed", "E1"), act("pair_analyzed", "E3", "E4")])
    ids = {r["evidenceId"] for r in rows}
    assert not ids & {"E1", "E3", "E4"}

def test_same_history_same_order():
    h = [act("evidence_viewed", "E1"), act("evidence_viewed", "E2")]
    assert run(1, h) == run(1, h)

def test_contradiction_outranks_unrelated():
    rows = run(3, [act("evidence_viewed", "E2")])
    assert rows[0]["evidenceId"] in {"E3", "E6"}

def test_directly_connected_clue_breaks_score_ties_then_numeric_id():
    rows = run(3, [act("evidence_viewed", "E4")])
    assert [r["evidenceId"] for r in rows[:2]] == ["E5", "E6"]
    cold = run(3, [])
    assert [r["evidenceId"] for r in cold[:3]] == ["E2", "E1", "E3"]


def test_all_authoritative_investigation_paths_recommend_the_next_step():
    for case in CASES:
        cid = case["id"]
        _, private = get_case(cid)
        for path in private["recommended_investigation_paths"]:
            for position, expected_next in enumerate(path[1:]):
                history = [act("evidence_viewed", eid) for eid in path[:position + 1]]
                rows = run(int(cid[-1]), history)
                top_three = [row["evidenceId"] for row in rows[:3]]
                assert expected_next in top_three, (cid, path[:position + 2], top_three)

def test_reasons_do_not_leak():
    for n in (1, 2, 3):
        for r in run(n, [act("evidence_viewed", "E1")]):
            text = r["reason"].lower()
            assert "red herring" not in text and "alternative lead" not in text
            assert "culprit" not in text and "guilty" not in text
