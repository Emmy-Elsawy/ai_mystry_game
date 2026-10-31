"""Game layer for the web frontend: progress, XP, ranks, achievements, theory scoring.

Nothing is kept in memory. All state is derived from the rows in the local SQLite
`player_actions` table. A "replay" appends a `case_reset` row and later
actions are stored under `CASE-001#1`, `CASE-001#2`, ... so the one-time dedupe rules in the
store do not swallow the new attempt.
"""
from __future__ import annotations
import hashlib, hmac, os, secrets
from datetime import datetime, timedelta, timezone
from typing import Any
from fastapi import HTTPException, Request
from ..models.cases import get_case, public_case
from .storage import STORE

PROFILE_CASE = "_profile"
STAGES = 7
TARGET_XP = {"CASE-001": 350, "CASE-002": 450, "CASE-003": 600}
LEVELS = {"Easy": ("ROOKIE DETECTIVE", 1), "Medium": ("FIELD INVESTIGATOR", 2), "Hard": ("MASTER INVESTIGATOR", 3)}
BANNERS = {
    "CASE-001": "/src/assets/images/case_forged_check_1793085508345.jpg",
    "CASE-002": "/src/assets/images/case_fake_pilot_1793085507995.jpg",
    "CASE-003": "/src/assets/images/case_identity_fraud_1793085509058.jpg",
}
TYPE_MAP = {
    "surveillance": "digital", "digital record": "digital", "system log": "digital", "access record": "digital",
    "interview": "statement", "witness note": "statement",
    "physical evidence": "physical", "inventory log": "physical",
    "financial record": "financial", "bank record": "financial",
    "forensics": "forensic", "document": "document",
}
ACHIEVEMENTS = [
    ("first_clue", "First Clue", "Inspect your first piece of forensic evidence.", "Search"),
    ("evidence_collector", "Evidence Collector", "Collect at least 4 key exhibits in an investigation.", "Briefcase"),
    ("pattern_finder", "Pattern Finder", "Analyze evidence connections on the interactive board.", "Share2"),
    ("contradiction_hunter", "Contradiction Hunter", "Uncover a critical factual conflict between clues.", "AlertTriangle"),
    ("careful_investigator", "Careful Investigator", "Submit a theory supported by 3+ verified exhibits.", "FileCheck"),
    ("case_closed", "Case Closed", "Successfully identify the culprit and solve a case.", "Award"),
    ("master_detective", "Master Detective", "Solve all three official criminal investigations.", "ShieldCheck"),
]
ACHIEVEMENT_XP = {"first_clue": 50, "evidence_collector": 50, "pattern_finder": 50, "contradiction_hunter": 75}
XP_VIEW, XP_COLLECT, XP_FOLLOW, XP_PAIR, XP_STAGE = 10, 15, 15, 20, 25


def rank_for(xp: int) -> str:
    for floor, name in ((1200, "Master Investigator"), (800, "Senior Detective"), (450, "Field Investigator"), (200, "Junior Investigator")):
        if xp >= floor:
            return name
    return "Rookie Detective"


def norm_id(value: Any) -> str:
    return str(value or "").strip().upper()


# ---------- case shaping (backend data -> frontend contract) ----------
def _suspect_view(case: dict, s: dict) -> dict:
    linked = [e for e in case["evidence"] if s["id"] in e.get("suspects", [])]
    statement = next((e["description"] for e in linked if e["type"] in ("Interview", "Witness note")), "")
    return {
        "id": s["id"], "case_id": case["id"].lower(), "name": s["name"], "role": s["role"], "avatar_code": s.get("initials", s["name"][:2].upper()),
        "background": f"{s['role']}.",
        "statement": statement, "alibi": "",
    }


def _evidence_view(case: dict, e: dict) -> dict:
    return {
        "id": e["id"], "case_id": case["id"].lower(), "title": e["title"], "description": e["description"],
        "type": TYPE_MAP.get(e["type"].lower(), "document"), "source": e["type"], "timestamp": e.get("time", ""), "tags": list(e.get("suspects", [])),
    }


def case_summary(case: dict) -> dict:
    pub = public_case(case)
    level_name, level_number = LEVELS.get(pub["difficulty"], ("ROOKIE DETECTIVE", 1))
    return {
        "id": pub["id"].lower(), "case_number": pub["id"], "title": pub["title"], "difficulty": pub["difficulty"].upper(),
        "level_name": level_name, "level_number": level_number, "summary": pub["intro"], "incident_time": pub.get("date", ""),
        "location": pub.get("location", ""), "evidence_count": len(case["evidence"]), "banner_image": BANNERS.get(pub["id"], ""),
        "target_xp": TARGET_XP.get(pub["id"], 300),
    }


def case_detail(case: dict) -> dict:
    out = case_summary(case)
    out["incident_report"] = case["intro"]
    out["suspects"] = [_suspect_view(case, s) for s in case["suspects"]]
    out["evidence"] = [_evidence_view(case, e) for e in case["evidence"]]
    return out


# ---------- state derivation ----------
def attempts(player_id: str, base: str) -> list[str]:
    resets = sum(1 for a in STORE.list(player_id, base) if a["action_type"] == "case_reset")
    return [base] + [f"{base}#{i}" for i in range(1, resets + 1)]


def storage_key(player_id: str, base: str) -> str:
    return attempts(player_id, base)[-1]


def _attempt_state(player_id: str, key: str, case: dict, relations: dict) -> dict:
    st: dict[str, Any] = {"viewed": [], "collected": [], "pairs": [], "followed": [], "stage": 1, "stage_ups": 0, "theory": None,
                          "xp": 0, "ach_at": {}, "actions": [], "hints": 0, "time_spent_seconds": 0}
    for a in STORE.list(player_id, key):
        t, e1, e2, meta = a["action_type"], a["evidence_id"], a["evidence_id_2"], a.get("metadata") or {}
        st["actions"].append(a)
        at = a["created_at"]
        if t == "evidence_viewed" and e1 not in st["viewed"]:
            st["viewed"].append(e1); st["xp"] += XP_VIEW; st["ach_at"].setdefault("first_clue", at)
        elif t == "evidence_collected" and e1 not in st["collected"]:
            st["collected"].append(e1); st["xp"] += XP_COLLECT
            if len(st["collected"]) >= 4: st["ach_at"].setdefault("evidence_collector", at)
        elif t == "recommendation_followed" and e1 not in st["followed"]:
            st["followed"].append(e1); st["xp"] += XP_FOLLOW
        elif t == "pair_analyzed" and e1 and e2 and sorted([e1, e2]) not in [sorted(p) for p in st["pairs"]]:
            st["pairs"].append([e1, e2]); st["xp"] += XP_PAIR; st["ach_at"].setdefault("pattern_finder", at)
            for eid in (e1, e2):
                if eid not in st["viewed"]:
                    st["viewed"].append(eid)
            if relations.get(frozenset((e1, e2))) == "contradiction": st["ach_at"].setdefault("contradiction_hunter", at)
        elif t == "hint_requested":
            st["hints"] += 1
        elif t == "investigation_time":
            st["time_spent_seconds"] += max(0, min(15, int(meta.get("seconds") or 0)))
        elif t == "stage_transition":
            n = int(meta.get("new_stage") or 0)
            if n > st["stage"]:
                st["stage"] = min(n, STAGES); st["stage_ups"] += 1; st["xp"] += XP_STAGE
        elif t == "theory_submitted":
            st["theory"] = {"suspect_id": meta.get("suspect_id"), "evidence_ids": meta.get("evidence_ids", []), "reasoning": meta.get("reasoning", ""),
                            "score": meta.get("score", 0), "solved": bool(meta.get("solved")),
                            "ai_evaluation": meta.get("ai_evaluation"), "submitted_at": at}
            st["stage"] = STAGES
            if len(meta.get("evidence_ids", [])) >= 3: st["ach_at"].setdefault("careful_investigator", at)
    return st


def relation_map(private: dict) -> dict:
    out = {}
    for r in private.get("evidence_relationships", []):
        rel = {"support": "supportive", "context": "neutral"}.get(r["relation"], r["relation"])
        out[frozenset((norm_id(r["evidence_id_a"]), norm_id(r["evidence_id_b"])))] = rel
    return out


def case_state(player_id: str, case: dict, private: dict) -> dict:
    """Current attempt state plus whether the case was ever solved (any attempt)."""
    rel = relation_map(private)
    keys = attempts(player_id, case["id"])
    states = [_attempt_state(player_id, k, case, rel) for k in keys]
    cur = states[-1]
    return {"current": cur, "all": states, "completed": any(s["theory"] and s["theory"]["solved"] for s in states), "key": keys[-1]}


def player_totals(player_id: str) -> dict:
    from ..models.cases import CASES
    xp, ach_at, completed, in_progress, examined = 0, {}, [], 0, 0
    solved_at = []
    for case in CASES:
        _, private = get_case(case["id"])
        cs = case_state(player_id, case, private)
        for st in cs["all"]:
            xp += st["xp"]; examined += len(st["viewed"])
            for k, v in st["ach_at"].items(): ach_at[k] = min(v, ach_at.get(k, v))
            if st["theory"] and st["theory"]["solved"]: solved_at.append(st["theory"]["submitted_at"])
        if cs["completed"]:
            completed.append(case["id"]); xp += TARGET_XP.get(case["id"], 300)
        else:
            in_progress += 1
    if solved_at: ach_at["case_closed"] = min(solved_at)
    if len(completed) >= len(CASES): ach_at["master_detective"] = max(solved_at)
    xp += sum(ACHIEVEMENT_XP.get(k, 0) for k in ach_at)
    return {"xp": xp, "rank": rank_for(xp), "ach_at": ach_at, "completed": completed, "in_progress": in_progress, "examined": examined}


def achievements(ach_at: dict) -> list[dict]:
    return [{"id": i, "title": t, "description": d, "icon": ic, **({"unlocked_at": ach_at[i]} if i in ach_at else {})} for i, t, d, ic in ACHIEVEMENTS]


# ---------- accounts ----------
def player_id_for(email: str) -> str:
    return "user-" + hashlib.sha256(email.strip().lower().encode()).hexdigest()[:16]


def _hash(password: str, salt: bytes) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120_000).hex()


def get_profile(player_id: str) -> dict | None:
    rows = [r for r in STORE.list(player_id, PROFILE_CASE) if r["action_type"] == "profile"]
    return rows[-1]["metadata"] if rows else None


def signup(email: str, password: str, name: str | None) -> str:
    pid = player_id_for(email)
    if get_profile(pid):
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    salt = os.urandom(16)
    STORE.add(pid, PROFILE_CASE, "profile", None, None,
              {"email": email.strip().lower(), "name": name or "Detective " + email.split("@")[0], "salt": salt.hex(), "hash": _hash(password, salt)})
    return pid


def login(email: str, password: str) -> str:
    pid = player_id_for(email)
    prof = get_profile(pid)
    if not prof or not hmac.compare_digest(prof["hash"], _hash(password, bytes.fromhex(prof["salt"]))):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    return pid


def reset_password_locally(email: str, password: str) -> str:
    """Administrator-only recovery for the local deployment; no email is sent."""
    if len(password) < 8:
        raise ValueError("The password must contain at least 8 characters.")
    pid = player_id_for(email)
    profile = get_profile(pid)
    if not profile or profile.get("guest"):
        raise ValueError("No registered account was found for that email address.")
    salt = os.urandom(16)
    updated = {**profile, "salt": salt.hex(), "hash": _hash(password, salt)}
    STORE.add(pid, PROFILE_CASE, "profile", None, None, updated)
    STORE.delete_player_sessions(pid)
    return pid


def create_guest() -> str:
    player_id = "guest-" + secrets.token_hex(12)
    STORE.add(player_id, PROFILE_CASE, "profile", None, None,
              {"name": "Guest Detective", "guest": True})
    return player_id


def issue_session(player_id: str, days: int = 14) -> str:
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    expiry = (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()
    STORE.create_session(token_hash, player_id, expiry)
    return token


def session_player(token: str) -> str | None:
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    return STORE.session_player(token_hash)


def revoke_session(token: str) -> None:
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    STORE.delete_session(token_hash)


async def require_player_session(request: Request) -> None:
    """Require a valid session for registered accounts and all newly issued guest IDs."""
    if request.url.path.startswith("/api/auth/"):
        return

    player_id = request.path_params.get("player_id") or request.query_params.get("player_id")
    if not player_id and request.method in ("POST", "PUT", "PATCH"):
        try:
            body = await request.json()
            player_id = body.get("player_id") if isinstance(body, dict) else None
        except Exception:
            player_id = None

    authorization = request.headers.get("authorization", "")
    token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
    is_frontend_api = request.url.path.startswith("/api/")
    if token:
        owner = session_player(token)
        if not owner:
            raise HTTPException(status_code=401, detail="Session is invalid or expired. Please sign in again.")
        if is_frontend_api and not player_id:
            raise HTTPException(status_code=400, detail="player_id is required for this request.")
        if player_id and owner != player_id:
            raise HTTPException(status_code=403, detail="This session does not belong to the requested player.")
        return

    if is_frontend_api or player_id:
        raise HTTPException(status_code=401, detail="A valid session is required for this player.")


def player_public(player_id: str) -> dict:
    prof = get_profile(player_id) or {}
    t = player_totals(player_id)
    return {"id": player_id, "email": prof.get("email", f"{player_id}@investigation.gov"),
            "name": prof.get("name") or ("Detective J. Vance" if player_id == "demo-player" else f"Agent {player_id[:6]}"),
            "rank": t["rank"], "xp": t["xp"], "completed_cases_count": len(t["completed"]), "in_progress_count": t["in_progress"],
            "evidence_examined_count": t["examined"], "achievements": achievements(t["ach_at"])}


# ---------- theory ----------
def score_theory(case: dict, private: dict, suspect_id: str, evidence_ids: list[str], reasoning: str) -> tuple[int, bool]:
    truth = private["ground_truth"]
    culprit = next((s for s in case["suspects"] if s["name"].lower() == truth["culprit"].lower()), None)
    correct = bool(culprit and culprit["id"] == suspect_id)
    key = {norm_id(e) for e in truth["key_evidence"]}
    ratio = len(key & {norm_id(e) for e in evidence_ids}) / max(len(key), 1)
    if correct:
        score = 50 + round(ratio * 35) + min(15, round(len(reasoning) / 15))
    else:
        score = max(15, round(ratio * 25))
    score = min(100, score)
    return score, correct and score >= 70
