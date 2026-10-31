from app.services import ai_review


def _pair():
    return (
        {"id": "E1", "title": "Witness statement", "description": "The witness saw the suspect at 9:00 PM."},
        {"id": "E2", "title": "Access log", "description": "The suspect badge was used at 8:00 PM."},
    )


def test_pair_review_falls_back_without_a_key(monkeypatch):
    monkeypatch.setattr(ai_review.config, "GEMINI_API_KEY", "")
    first, second = _pair()

    result = ai_review.analyze_pair(first, second, "neutral")

    assert result["engine"] == "rules"
    assert result["connection_type"] == "neutral"


def test_pair_review_accepts_only_quotes_grounded_in_both_exhibits(monkeypatch):
    first, second = _pair()
    monkeypatch.setattr(ai_review, "_generate_json", lambda *_: {
        "contradiction": True,
        "confidence": 0.9,
        "explanation": "The times differ by one hour.",
        "evidence_1_quote": "at 9:00 PM",
        "evidence_2_quote": "at 8:00 PM",
    })

    result = ai_review.analyze_pair(first, second, "neutral")

    assert result == {
        "connection_type": "contradiction", "confidence": "High",
        "explanation": "The times differ by one hour.", "engine": "gemini",
    }


def test_pair_review_rejects_invented_quotes_and_honors_authoritative_links(monkeypatch):
    first, second = _pair()
    monkeypatch.setattr(ai_review, "_generate_json", lambda *_: {
        "contradiction": True, "confidence": 0.95,
        "explanation": "They contradict.", "evidence_1_quote": "invented phrase",
        "evidence_2_quote": "at 8:00 PM",
    })
    ungrounded = ai_review.analyze_pair(first, second, "neutral")
    assert ungrounded["engine"] == "rules"
    assert ungrounded["connection_type"] == "neutral"

    monkeypatch.setattr(ai_review, "_generate_json", lambda *_: {
        "contradiction": False, "confidence": 0.8,
        "explanation": "No conflict found.", "evidence_1_quote": "", "evidence_2_quote": "",
    })
    authoritative = ai_review.analyze_pair(first, second, "contradiction")
    assert authoritative["engine"] == "rules"
    assert authoritative["connection_type"] == "contradiction"


def test_theory_review_truth_fields_are_computed_from_case_data(monkeypatch):
    monkeypatch.setattr(ai_review, "_generate_json", lambda *_: {
        "consistency_percent": 84,
        "feedback": "Connect the timestamp to the statement directly.",
        "weak_assumptions": ["The motive is asserted without a cited exhibit."],
    })

    result = ai_review.evaluate_theory(
        reasoning="The timeline and records establish what occurred.",
        selected_evidence=[{"id": "E1", "title": "Record", "text": "A verified record."}],
        official_findings=[{"id": "E1", "title": "Record", "text": "A verified record."},
                           {"id": "E2", "title": "Log", "text": "A time entry."}],
        correct_suspect=True,
        selected_ids=["E1"],
        key_ids=["E1", "E2"],
    )

    assert result["engine"] == "gemini"
    assert result["consistency_percent"] == 84
    assert result["correct_suspect"] is True
    assert result["supporting_evidence_ids"] == ["E1"]
    assert result["missed_evidence_ids"] == ["E2"]
    assert result["weak_assumptions"] == ["The motive is asserted without a cited exhibit."]


def test_invalid_theory_review_uses_deterministic_fallback(monkeypatch):
    monkeypatch.setattr(ai_review, "_generate_json", lambda *_: {
        "consistency_percent": 140, "feedback": "bad", "weak_assumptions": [],
    })

    result = ai_review.evaluate_theory(
        reasoning="The available record supports this conclusion.", selected_evidence=[],
        official_findings=[{"id": "E1"}], correct_suspect=False,
        selected_ids=[], key_ids=["E1"],
    )

    assert result["engine"] == "rules"
    assert result["consistency_percent"] == 0
    assert result["correct_suspect"] is False
    assert result["missed_evidence_ids"] == ["E1"]


def test_google_sdk_request_uses_structured_json_and_bounded_timeout(monkeypatch):
    from google import genai

    calls = {}

    class FakeModels:
        def generate_content(self, **kwargs):
            calls.update(kwargs)
            return type("Response", (), {"parsed": {"ok": True}, "text": '{"ok": true}'})()

    class FakeClient:
        def __init__(self, **kwargs):
            calls["client"] = kwargs
            self.models = FakeModels()

        def close(self):
            calls["closed"] = True

    monkeypatch.setattr(ai_review.config, "GEMINI_API_KEY", "unit-test-key")
    monkeypatch.setattr(ai_review.config, "AI_PROVIDER", "gemini")
    monkeypatch.setattr(ai_review.config, "GEMINI_MODEL", "gemini-test-model")
    monkeypatch.setattr(genai, "Client", FakeClient)

    result = ai_review._generate_json("inspect the two supplied exhibits", ai_review.PAIR_SCHEMA)

    assert result == {"ok": True}
    assert calls["client"]["api_key"] == "unit-test-key"
    assert calls["client"]["http_options"].timeout == ai_review.config.AI_TIMEOUT_MS
    assert calls["model"] == "gemini-test-model"
    assert calls["config"].response_mime_type == "application/json"
    assert calls["config"].response_json_schema == ai_review.PAIR_SCHEMA
    assert calls["closed"] is True
