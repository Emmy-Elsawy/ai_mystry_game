"""Validate and record player actions; build a player's history for a case."""
from __future__ import annotations
from typing import Any
from fastapi import HTTPException
from ..models.cases import get_case
from ..schemas.actions import ActionRequest, AnalyzeRequest
from .storage import STORE

ACTION_ALIASES = {
    "VIEW_EVIDENCE": "evidence_viewed", "EVIDENCE_VIEWED": "evidence_viewed",
    "COLLECT_EVIDENCE": "evidence_collected", "EVIDENCE_COLLECTED": "evidence_collected",
    "FOLLOW_RECOMMENDATION": "recommendation_followed", "RECOMMENDATION_FOLLOWED": "recommendation_followed",
    "ANALYZE_CONNECTION": "pair_analyzed", "PAIR_ANALYZED": "pair_analyzed",
}

def _valid_ids(case: dict[str, Any]) -> set[str]:
    return {item["id"].upper() for item in case["evidence"]}

def record_action(payload: ActionRequest) -> dict[str, Any]:
    case, _ = get_case(payload.case_id)
    key = payload.action_type.strip().replace("-", "_").replace(" ", "_").upper()
    action_type = ACTION_ALIASES.get(key)
    if not action_type:
        raise HTTPException(status_code=422, detail="Unsupported action_type")
    ids = payload.evidence_ids or []
    eid = (payload.evidence_id or (ids[0] if ids else "")).upper() or None
    eid2 = (payload.evidence_id_2 or (ids[1] if len(ids) > 1 else "")).upper() or None
    if action_type == "pair_analyzed":
        if not eid or not eid2: raise HTTPException(status_code=422, detail="Pair analysis requires two evidence IDs")
        if eid == eid2: raise HTTPException(status_code=422, detail="Choose two different evidence IDs")
    elif not eid:
        raise HTTPException(status_code=422, detail="This action requires evidence_id")
    else:
        eid2 = None
    valid = _valid_ids(case)
    for candidate in (eid, eid2):
        if candidate and candidate not in valid:
            raise HTTPException(status_code=422, detail=f"Unknown evidence ID: {candidate}")
    action_id, created_at, duplicate = STORE.add(payload.player_id, case["id"], action_type, eid, eid2, payload.metadata)
    return {"id": action_id, "player_id": payload.player_id, "case_id": case["id"], "action_type": action_type,
            "evidence_id": eid, "evidence_id_2": eid2, "created_at": created_at, "duplicate": duplicate}

def analyze_pair(payload: AnalyzeRequest) -> dict[str, Any]:
    case, _ = get_case(payload.case_id)
    a, b = payload.evidence_id_a.upper(), payload.evidence_id_b.upper()
    if a == b: raise HTTPException(status_code=422, detail="Choose two different evidence IDs")
    valid = _valid_ids(case)
    if a not in valid or b not in valid: raise HTTPException(status_code=422, detail="Unknown evidence ID")
    action_id, created_at, duplicate = STORE.add(payload.player_id, case["id"], "pair_analyzed", a, b, {})
    return {"id": action_id, "player_id": payload.player_id, "case_id": case["id"], "action_type": "pair_analyzed",
            "evidence_id_a": a, "evidence_id_b": b, "created_at": created_at, "duplicate": duplicate}

def player_history(player_id: str, case_id: str) -> dict[str, Any]:
    case, _ = get_case(case_id)
    out: dict[str, Any] = {"player_id": player_id, "case_id": case["id"], "viewed": [], "collected": [],
                           "analyzed_pairs": [], "recommendations_followed": [], "actions": []}
    for r in STORE.list(player_id, case["id"]):
        t, e1, e2 = r["action_type"], r["evidence_id"], r["evidence_id_2"]
        if t == "evidence_viewed" and e1 not in out["viewed"]: out["viewed"].append(e1)
        elif t == "evidence_collected" and e1 not in out["collected"]: out["collected"].append(e1)
        elif t == "pair_analyzed" and sorted([e1, e2]) not in [sorted(p) for p in out["analyzed_pairs"]]: out["analyzed_pairs"].append([e1, e2])
        elif t == "recommendation_followed": out["recommendations_followed"].append(e1)
        out["actions"].append({"id": r["id"], "action_type": t, "evidence_id": e1, "evidence_id_2": e2,
                               "metadata": r["metadata"], "created_at": r["created_at"]})
    return out
