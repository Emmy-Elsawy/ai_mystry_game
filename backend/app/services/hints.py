from __future__ import annotations
from . import recommender

REL_PRIORITY = {"contradiction": 0, "support": 1, "context": 2, "false contradiction": 3}

def _num(eid: str) -> int:
    return int(eid[1:])

def _viewed(actions) -> set[str]:
    out = set()
    for a in actions:
        t = a["action_type"]
        if t == "pair_analyzed":
            out.update(x.upper() for x in (a["evidence_id"], a["evidence_id_2"]) if x)
        elif t in ("evidence_viewed", "evidence_collected") and a["evidence_id"]:
            out.add(a["evidence_id"].upper())
    return out

def get_hint(case, private, player_id: str, level: int):
    level = max(1, min(3, level))
    rows = recommender.score_recommendations(case, private, player_id, limit=1)
    if not rows:
        return {"level": level, "evidenceIds": [],
                "hint": "You have examined every clue. Review your notes and submit your theory."}

    evidence = {e["id"].upper(): e for e in case["evidence"]}
    names = {s["id"]: s["name"] for s in case["suspects"]}
    target_id = rows[0]["evidenceId"]
    target = evidence[target_id]
    actions = recommender.STORE.list(player_id, case["id"])
    viewed = _viewed(actions)

    if level == 1:
        return {"level": 1, "evidenceIds": [],
                "hint": f"Look for a {target['type'].lower()} record around {target['time']}."}

    # suspect the player has examined most among the target's suspects
    counts = {}
    for eid in viewed:
        for sid in evidence.get(eid, {}).get("suspects", []):
            counts[sid] = counts.get(sid, 0) + 1
    candidates = target.get("suspects", [])
    suspect = max(candidates, key=lambda s: (counts.get(s, 0), -candidates.index(s))) if candidates else None
    suspect_hint = (f"Look more closely at clues connected to {names[suspect]}."
                    if suspect else "Look for a clue you have not examined yet.")

    if level == 2:
        return {"level": 2, "evidenceIds": [], "hint": suspect_hint}

    # level 3: pair the target with the viewed clue it is most strongly related to
    best = None
    for rel in private.get("evidence_relationships", []):
        a, b = rel["evidence_id_a"].upper(), rel["evidence_id_b"].upper()
        other = b if a == target_id else a if b == target_id else None
        if other and other in viewed:
            key = (REL_PRIORITY.get(rel["relation"], 9), _num(other))
            if best is None or key < best[0]:
                best = (key, other)
    if best is None:
        return {"level": 3, "evidenceIds": [target_id], "hint": suspect_hint}
    other = best[1]
    return {"level": 3, "evidenceIds": [target_id, other],
            "hint": f"Compare '{evidence[other]['title']}' with '{target['title']}'."}