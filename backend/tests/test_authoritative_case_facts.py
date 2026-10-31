from app.models.cases import CASES, PRIVATE_BY_ID


OFFICIAL_FACTS = {
    "CASE-001": {
        "culprit": "Daniel Reed",
        "key_evidence": {"E1", "E3", "E4", "E5", "E9"},
        "key_clue_labels": {"E1", "E2", "E3", "E4", "E5", "E9"},
    },
    "CASE-002": {
        "culprit": "Alex Turner",
        "key_evidence": {"E3", "E4", "E5", "E9"},
        "key_clue_labels": {"E1", "E2", "E3", "E4", "E5", "E9"},
    },
    "CASE-003": {
        "culprit": "Victor Hayes",
        "key_evidence": {"E3", "E4", "E5", "E6", "E7"},
        "key_clue_labels": {"E1", "E2", "E3", "E4", "E5", "E6", "E7"},
    },
}


def test_case_truth_matches_the_authoritative_case_document():
    for case in CASES:
        cid = case["id"]
        expected = OFFICIAL_FACTS[cid]
        private = PRIVATE_BY_ID[cid]
        assert private["ground_truth"]["culprit"] == expected["culprit"]
        assert set(private["ground_truth"]["key_evidence"]) == expected["key_evidence"]
        labels = {eid for eid, kind in private["evidence_status"].items() if kind == "key_clue"}
        assert labels == expected["key_clue_labels"]


def test_key_clue_classification_and_decisive_ground_truth_are_distinct():
    # The source document deliberately distinguishes a clue's type from the smaller
    # set of exhibits used as decisive evidence in the official solution.
    assert PRIVATE_BY_ID["CASE-001"]["evidence_status"]["E2"] == "key_clue"
    assert "E2" not in PRIVATE_BY_ID["CASE-001"]["ground_truth"]["key_evidence"]
