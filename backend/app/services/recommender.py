"""Rule-based "recommended next clue" ranker (no LLM). Deterministic for a given player history.

Rules: focused suspect +2, related to explored evidence +2 (direct relationship), unresolved
direct contradiction +3, red herring -1, viewed/collected and pair-analyzed evidence excluded.
For equal scores, direct links to explored evidence rank first, then numeric evidence ID.
"""
from __future__ import annotations
from .storage import STORE

STARTER_EVIDENCE = {"CASE-001": "E1", "CASE-002": "E1", "CASE-003": "E2"}

def rel_type(value: str) -> str:
    return {"support": "supporting", "context": "contextual"}.get(value, value)

def score_recommendations(case, private, player_id: str, limit: int | None = 3):
    actions = STORE.list(player_id, case["id"])
    viewed, collected = set(), set()
    for action in actions:
        eid = (action["evidence_id"] or "").upper()
        if action["action_type"] == "pair_analyzed":
            viewed.update(x.upper() for x in (action["evidence_id"], action["evidence_id_2"]) if x)
        if action["action_type"] == "evidence_viewed" and eid: viewed.add(eid)
        if action["action_type"] == "evidence_collected" and eid: collected.add(eid)
    explored = viewed
    evidence = {item["id"].upper(): item for item in case["evidence"]}
    focus = {}
    for eid in viewed:
        item = evidence.get(eid)
        if item:
            for sid in item.get("suspects", []): focus[sid] = focus.get(sid, 0) + 1
    suspect_order = {s["id"]: i for i, s in enumerate(case.get("suspects", []))}
    focused_suspect = sorted(focus, key=lambda sid: (-focus[sid], suspect_order.get(sid, 999), sid))[0] if focus else None
    relations = {}
    neighbors: dict[str, set[str]] = {}
    for rel in private.get("evidence_relationships", []):
        a, b = rel.get("evidence_id_a", "").upper(), rel.get("evidence_id_b", "").upper()
        if a and b:
            relations[frozenset((a, b))] = rel_type(rel.get("relation", ""))
            neighbors.setdefault(a, set()).add(b)
            neighbors.setdefault(b, set()).add(a)
    statuses = {k.upper(): v for k, v in private.get("evidence_status", {}).items()}

    result = []
    for eid, item in evidence.items():
        if eid in explored or eid in collected: continue
        score, reasons = 0, []
        on_focus = bool(focused_suspect and focused_suspect in item.get("suspects", []))
        if on_focus:
            score += 2; reasons.append("This clue is connected to a suspect you have been focusing on.")
        direct_links = neighbors.get(eid, set()) & explored
        if direct_links:
            score += 2; reasons.append("This clue is related to evidence you have already investigated.")
        if any(relations.get(frozenset((eid, seen))) == "contradiction" for seen in explored):
            score += 3; reasons.append("This clue may help check an unresolved conflict.")
        if statuses.get(eid) == "red_herring":
            score -= 1
        if not reasons: reasons.append("This clue may provide another useful investigative lead.")
        result.append({"evidenceId": eid, "title": item["title"], "score": score,
                       "reason": " ".join(reasons), "_direct_links": len(direct_links)})
    starter = STARTER_EVIDENCE.get(case["id"].split("#", 1)[0].upper()) if not explored else None
    for row in result:
        row["_starter"] = row["evidenceId"] == starter
        if row["_starter"]:
            row["reason"] = "Start with this opening exhibit to begin the investigation."
    result.sort(key=lambda row: (-row["score"], not row["_starter"], -row["_direct_links"], int(row["evidenceId"][1:])))
    for row in result:
        row.pop("_direct_links")
        row.pop("_starter")
    return result[:limit]
