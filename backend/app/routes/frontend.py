"""`/api/*` routes that serve the React frontend's contract on top of the real case data.

The older routes (`/cases`, `/actions`, ...) stay untouched; these add accounts, progress, XP,
theory submission and the gated reveal. Solution data is only read after a theory exists.
"""
from __future__ import annotations
from typing import Any
import time
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field
from ..models.cases import CASES, get_case
from ..services import game
from ..services.recommender import score_recommendations
from ..services.storage import STORE
from ..services.hints import get_hint
from ..services import ai_review
router = APIRouter(prefix="/api", tags=["frontend"], dependencies=[Depends(game.require_player_session)])
PID = Query(default="demo-player", min_length=1, max_length=128, alias="player_id")
_LOGIN_FAILURES: dict[str, list[float]] = {}


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=256)
    remember_me: bool = True
    name: str | None = Field(default=None, max_length=80)


class SignupCredentials(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=256)
    remember_me: bool = True
    name: str | None = Field(default=None, max_length=80)


class ActionBody(BaseModel):
    case_id: str
    player_id: str = Field(default="demo-player", min_length=1, max_length=128)
    action_type: str
    metadata: dict[str, Any] = Field(default_factory=dict)


class AnalyzeBody(BaseModel):
    case_id: str
    player_id: str = Field(default="demo-player", min_length=1, max_length=128)
    evidence_id_1: str
    evidence_id_2: str


class TheoryBody(BaseModel):
    player_id: str = Field(default="demo-player", min_length=1, max_length=128)
    suspect_id: str = ""
    supporting_evidence_ids: list[str] = Field(default_factory=list)
    reasoning_text: str = ""


class ReplayBody(BaseModel):
    player_id: str = Field(default="demo-player", min_length=1, max_length=128)


def _valid_ids(case: dict) -> set[str]:
    return {e["id"].upper() for e in case["evidence"]}


# ---------- auth ----------
@router.post("/auth/signup")
def signup(body: SignupCredentials):
    if "@" not in body.email:
        raise HTTPException(400, "Please enter a valid email address.")
    pid = game.signup(body.email, body.password, body.name)
    return {"success": True, "player": game.player_public(pid),
            "access_token": game.issue_session(pid, days=30 if body.remember_me else 1), "token_type": "bearer"}


@router.post("/auth/login")
def login(body: Credentials, request: Request):
    remote = request.client.host if request.client else "unknown"
    now = time.monotonic()
    failures = [stamp for stamp in _LOGIN_FAILURES.get(remote, []) if now - stamp < 900]
    _LOGIN_FAILURES[remote] = failures
    if len(failures) >= 5:
        raise HTTPException(status_code=429, detail="Too many sign-in attempts. Try again in 15 minutes.")
    try:
        pid = game.login(body.email, body.password)
    except HTTPException:
        _LOGIN_FAILURES[remote].append(now)
        raise
    _LOGIN_FAILURES.pop(remote, None)
    return {"success": True, "player": game.player_public(pid),
            "access_token": game.issue_session(pid, days=30 if body.remember_me else 1), "token_type": "bearer"}


@router.post("/auth/demo")
def demo_session():
    pid = game.create_guest()
    return {"success": True, "player": game.player_public(pid), "access_token": game.issue_session(pid), "token_type": "bearer"}


@router.post("/auth/logout")
def logout(request: Request):
    authorization = request.headers.get("authorization", "")
    token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
    if not token or not game.session_player(token):
        raise HTTPException(status_code=401, detail="No active session was found.")
    game.revoke_session(token)
    return {"success": True}


@router.get("/auth/me")
def me(request: Request, player_id: str | None = Query(default=None, min_length=1, max_length=128)):
    authorization = request.headers.get("authorization", "")
    token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
    owner = game.session_player(token) if token else None
    if not owner:
        raise HTTPException(status_code=401, detail="Session is invalid or expired. Please sign in again.")
    if player_id and player_id != owner:
        raise HTTPException(status_code=403, detail="This session does not belong to the requested player.")
    player_id = player_id or owner
    return {"player": game.player_public(player_id)}


@router.get("/player/stats")
def stats(player_id: str = PID):
    return {"player": game.player_public(player_id)}


# ---------- cases ----------
@router.get("/cases")
def list_cases(player_id: str = PID):
    out = []
    for case in CASES:
        _, private = get_case(case["id"])
        cs = game.case_state(player_id, case, private)
        cur = cs["current"]
        out.append({**game.case_summary(case), "is_unlocked": True, "is_completed": cs["completed"], "current_stage": cur["stage"],
                    "progress_percentage": 100 if cs["completed"] else round(cur["stage"] / game.STAGES * 100),
                    "evidence_collected_count": len(cur["collected"])})
    return {"cases": out, "player": game.player_public(player_id)}


@router.get("/cases/{case_id}")
def read_case(case_id: str, player_id: str = PID):
    case, private = get_case(case_id)
    cs = game.case_state(player_id, case, private)
    cur = cs["current"]
    inv: dict[str, Any] = {"viewed_evidence": cur["viewed"], "collected_evidence": cur["collected"], "analyzed_pairs": cur["pairs"],
                           "followed_recommendations": cur["followed"], "hints_requested": cur["hints"]}
    if cur["theory"]:
        t = cur["theory"]
        inv["theory_submitted"] = {"suspect_id": t["suspect_id"], "evidence_ids": t["evidence_ids"], "reasoning": t["reasoning"],
                                   "score": t["score"], "solved": t["solved"], "ai_evaluation": t.get("ai_evaluation"),
                                   "submitted_at": t["submitted_at"]}
    return {"case": game.case_detail(case), "investigation": inv, "current_stage": cur["stage"], "is_completed": cs["completed"]}


@router.get("/cases/{case_id}/recommendations")
def recommendations(case_id: str, player_id: str = PID):
    case, private = get_case(case_id)
    key = game.storage_key(player_id, case["id"])
    rows = score_recommendations({**case, "id": key}, private, player_id)
    out = [{"evidence_id": r["evidenceId"], "title": r["title"], "reason": r["reason"],
            "priority": "CRITICAL" if r["score"] >= 5 else "HIGH" if r["score"] >= 3 else "RECOMMENDED"} for r in rows]
    return {"case_id": case["id"].lower(), "recommendations": out, "count": len(out)}

@router.get("/cases/{case_id}/hint")
def hint(case_id: str, player_id: str = PID, level: int = Query(1, ge=1, le=3)):
    case, private = get_case(case_id)
    key = game.storage_key(player_id, case["id"])
    result = get_hint({**case, "id": key}, private, player_id, level)
    STORE.add(player_id, key, "hint_requested", None, None, {"level": level})
    return {"case_id": case["id"].lower(), **result}
# ---------- actions ----------
@router.post("/actions")
def record_action(body: ActionBody):
    case, private = get_case(body.case_id)
    t = body.action_type.strip().lower()
    meta = body.metadata
    key = game.storage_key(body.player_id, case["id"])
    eid = eid2 = None
    if t in ("evidence_viewed", "evidence_collected", "recommendation_followed"):
        eid = game.norm_id(meta.get("evidence_id"))
        if eid not in _valid_ids(case):
            raise HTTPException(422, f"Unknown evidence ID: {eid or '(missing)'}")
    elif t == "pair_analyzed":
        eid, eid2 = game.norm_id(meta.get("evidence_1")), game.norm_id(meta.get("evidence_2"))
        if eid == eid2 or not {eid, eid2} <= _valid_ids(case):
            raise HTTPException(422, "Pair analysis needs two different, valid evidence IDs")
    elif t == "stage_transition":
        if not 1 <= int(meta.get("new_stage") or 0) <= game.STAGES:
            raise HTTPException(422, "new_stage must be between 1 and 7")
    elif t == "recommendation_shown":
        ids = meta.get("evidence_ids", [])
        if not isinstance(ids, list) or not set(map(game.norm_id, ids)) <= _valid_ids(case):
            raise HTTPException(422, "recommendation_shown needs a list of valid evidence IDs")
        meta = {"evidence_ids": list(dict.fromkeys(map(game.norm_id, ids)))}
    elif t == "investigation_time":
        try:
            seconds = int(meta.get("seconds", 0))
        except (TypeError, ValueError):
            raise HTTPException(422, "investigation_time seconds must be between 1 and 15")
        if not 1 <= seconds <= 15:
            raise HTTPException(422, "investigation_time seconds must be between 1 and 15")
        meta = {"seconds": seconds}
    else:
        raise HTTPException(422, "Unsupported action_type")
    STORE.add(body.player_id, key, t, eid, eid2, meta)
    cs = game.case_state(body.player_id, case, private)
    totals = game.player_totals(body.player_id)
    return {"success": True, "player_stats": {"xp": totals["xp"], "rank": totals["rank"], "current_stage": cs["current"]["stage"]}}


@router.get("/actions")
def action_timeline(case_id: str | None = None, player_id: str = PID):
    cases = [get_case(case_id)[0]] if case_id else CASES
    rows = []
    for case in cases:
        for a in STORE.list(player_id, game.storage_key(player_id, case["id"])):
            meta = dict(a.get("metadata") or {})
            if a["evidence_id"]: meta.setdefault("evidence_id", a["evidence_id"])
            rows.append({"id": str(a["id"]), "case_id": case["id"].lower(), "player_id": player_id, "action_type": a["action_type"],
                         "metadata": meta, "timestamp": a["created_at"]})
    rows.sort(key=lambda r: r["timestamp"], reverse=True)
    return {"actions": rows[:50]}


@router.post("/evidence/analyze")
def analyze(body: AnalyzeBody):
    case, private = get_case(body.case_id)
    a, b = game.norm_id(body.evidence_id_1), game.norm_id(body.evidence_id_2)
    ev = {e["id"].upper(): e for e in case["evidence"]}
    if a == b or a not in ev or b not in ev:
        raise HTTPException(422, "Choose two different, valid evidence IDs")
    STORE.add(body.player_id, game.storage_key(body.player_id, case["id"]), "pair_analyzed", a, b, {})
    rel = game.relation_map(private).get(frozenset((a, b)), "neutral")
    analysis = ai_review.analyze_pair(ev[a], ev[b], rel)
    disc = "CRITICAL CONTRADICTION UNCOVERED" if analysis["connection_type"] == "contradiction" else (
        "CORROBORATING LEAD CONFIRMED" if analysis["connection_type"] == "supportive" else None)
    totals = game.player_totals(body.player_id)
    result = {"evidence_1": a, "evidence_2": b, **analysis}
    result["analysis_engine"] = result.pop("engine")
    if disc: result["key_discovery"] = disc
    return {"result": result, "player_xp": totals["xp"], "player_rank": totals["rank"]}


# ---------- theory / reveal / replay ----------
@router.post("/cases/{case_id}/theory")
def submit_theory(case_id: str, body: TheoryBody):
    case, private = get_case(case_id)
    if not body.suspect_id:
        raise HTTPException(400, "Please select a primary suspect.")
    if body.suspect_id not in {s["id"] for s in case["suspects"]}:
        raise HTTPException(422, "Unknown suspect.")
    ids = [game.norm_id(e) for e in body.supporting_evidence_ids]
    if not ids:
        raise HTTPException(400, "Please attach at least one supporting evidence exhibit.")
    if not set(ids) <= _valid_ids(case):
        raise HTTPException(422, "Unknown evidence ID in theory.")
    if len(body.reasoning_text.strip()) < 20:
        raise HTTPException(400, "Please elaborate your deductive reasoning (at least 20 characters).")
    key = game.storage_key(body.player_id, case["id"])
    if game.case_state(body.player_id, case, private)["current"]["theory"]:
        raise HTTPException(409, "A theory was already submitted for this attempt. Replay the case to try again.")
    score, solved = game.score_theory(case, private, body.suspect_id, ids, body.reasoning_text)
    evidence = {item["id"].upper(): item for item in case["evidence"]}
    key_ids = [game.norm_id(eid) for eid in private["ground_truth"]["key_evidence"]]
    culprit = next((suspect for suspect in case["suspects"]
                    if suspect["name"].casefold() == private["ground_truth"]["culprit"].casefold()), None)
    ai_evaluation = ai_review.evaluate_theory(
        reasoning=body.reasoning_text,
        selected_evidence=[{"id": eid, "title": evidence[eid]["title"], "text": evidence[eid]["description"]} for eid in ids],
        official_findings=[{"id": eid, "title": evidence[eid]["title"], "text": evidence[eid]["description"]}
                           for eid in key_ids if eid in evidence],
        correct_suspect=bool(culprit and culprit["id"] == body.suspect_id),
        selected_ids=ids,
        key_ids=key_ids,
    )
    STORE.add(body.player_id, key, "theory_submitted", None, None,
              {"suspect_id": body.suspect_id, "evidence_ids": ids, "reasoning": body.reasoning_text,
               "score": score, "solved": solved, "ai_evaluation": ai_evaluation})
    totals = game.player_totals(body.player_id)
    return {"success": True, "solved": solved, "score": score, "ai_evaluation": ai_evaluation,
            "xp_awarded": game.TARGET_XP.get(case["id"], 300) if solved else 0,
            "can_reveal": True, "player_stats": {"xp": totals["xp"], "rank": totals["rank"], "completed_cases": [c.lower() for c in totals["completed"]]}}


@router.get("/cases/{case_id}/reveal")
def reveal(case_id: str, player_id: str = PID):
    case, private = get_case(case_id)
    cs = game.case_state(player_id, case, private)
    theory = cs["current"]["theory"]
    if not theory:
        raise HTTPException(403, "ACCESS DENIED: The Official Case Reveal is locked until you submit your formal investigative theory in Stage 6.")
    truth = private["ground_truth"]
    ev = {e["id"].upper(): e for e in case["evidence"]}
    culprit = next((s for s in case["suspects"] if s["name"].lower() == truth["culprit"].lower()), None)
    key_ids = [game.norm_id(e) for e in truth["key_evidence"]]
    contradictions = []
    for pair, rel in game.relation_map(private).items():
        if rel == "contradiction":
            a, b = sorted(pair)
            contradictions.append({"evidence_1": a, "evidence_2": b, "type": "contradiction",
                                   "explanation": f"“{ev[a]['title']}” conflicts with “{ev[b]['title']}”."})
        cur = cs["current"]
    viewed = {game.norm_id(e) for e in cur["viewed"]}
    investigated = {s for i in viewed for s in ev.get(i, {}).get("suspects", [])}
    rel = game.relation_map(private)
    found = sum(1 for a, b in cur["pairs"]
                if rel.get(frozenset((game.norm_id(a), game.norm_id(b)))) == "contradiction")
    recommendation_impressions = sum(
        len((a.get("metadata") or {}).get("evidence_ids", []))
        for a in cur["actions"] if a["action_type"] == "recommendation_shown"
    )
    summary = {
        "evidence_explored": len(viewed), "evidence_total": len(ev),
        "evidence_ignored": len(ev) - len(viewed),
        "key_clues_found": len(viewed & set(key_ids)), "key_clues_total": len(key_ids),
        "suspects_investigated": len(investigated), "suspects_total": len(case["suspects"]),
        "pairs_analyzed": len(cur["pairs"]),
        "contradictions_found": found, "contradictions_total": len(contradictions),
        "recommendations_followed": len(cur["followed"]),
        "recommendations_shown": recommendation_impressions,
        "recommendation_follow_rate": round(100 * len(cur["followed"]) / recommendation_impressions) if recommendation_impressions else 0,
        "hints_requested": cur["hints"],
        "active_time_seconds": cur["time_spent_seconds"],
    }
    totals = game.player_totals(player_id)
    return {
        "investigation_summary": summary,
        "case_id": case["id"].lower(), "solved": theory["solved"], "score": theory["score"], "player_theory": theory,
        "official_outcome": {
            "culprit_id": culprit["id"] if culprit else "", "culprit_name": truth["culprit"], "culprit_role": culprit["role"] if culprit else "Perpetrator",
            "motive": truth["solution"], "official_debrief": truth["solution"],
            "key_findings": [f"{ev[i]['title']}: {ev[i]['description']}" for i in key_ids if i in ev],
            "decisive_evidence": [{"id": i, "title": ev[i]["title"], "description": ev[i]["description"]} for i in key_ids if i in ev],
            "contradictions": contradictions,
        },
        "player_rewards": {"xp_earned": game.TARGET_XP.get(case["id"], 300) if theory["solved"] else 0, "total_xp": totals["xp"],
                           "current_rank": totals["rank"],
                           "next_case_unlocked": next((c["id"].lower() for c in CASES if c["id"] not in totals["completed"]), None)},
    }


@router.post("/cases/{case_id}/replay")
def replay(case_id: str, body: ReplayBody):
    case, _ = get_case(case_id)
    STORE.add(body.player_id, case["id"], "case_reset", None, None, {})
    return {"success": True, "message": "Case investigation reset for replay."}
