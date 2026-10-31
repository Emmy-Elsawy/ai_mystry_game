"""Case data: public player-facing content plus private server-only solution metadata."""
from __future__ import annotations
import json
from typing import Any
from fastapi import HTTPException
from ..config import DATA_DIR

with (DATA_DIR / "cases.json").open(encoding="utf-8") as f:
    CASES: list[dict[str, Any]] = json.load(f)
CASE_BY_ID = {case["id"].upper(): case for case in CASES}

PRIVATE_BY_ID: dict[str, dict[str, Any]] = {}
for path in (DATA_DIR / "private_cases").glob("case-*-server-only.json"):
    with path.open(encoding="utf-8") as f:
        item = json.load(f)
    PRIVATE_BY_ID[item["case_id"].upper()] = item

PUBLIC_CASE_KEYS = ("id", "title", "subtitle", "difficulty", "duration", "chapter", "accent", "cover", "intro", "location", "date")

def get_case(case_id: str) -> tuple[dict[str, Any], dict[str, Any]]:
    key = case_id.upper()
    case, private = CASE_BY_ID.get(key), PRIVATE_BY_ID.get(key)
    if case is None or private is None:
        raise HTTPException(status_code=404, detail="Case not found")
    return case, private

def public_case(case: dict[str, Any]) -> dict[str, Any]:
    # Explicit allowlist: private solution metadata is never merged into public responses.
    return {key: case[key] for key in PUBLIC_CASE_KEYS if key in case}
