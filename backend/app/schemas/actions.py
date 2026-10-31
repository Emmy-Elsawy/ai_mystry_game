from __future__ import annotations
from typing import Any
from pydantic import BaseModel, Field

class ActionRequest(BaseModel):
    player_id: str = Field(min_length=1, max_length=128)
    case_id: str
    action_type: str
    evidence_id: str | None = None
    evidence_id_2: str | None = None
    evidence_ids: list[str] | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)

class AnalyzeRequest(BaseModel):
    player_id: str = Field(min_length=1, max_length=128)
    case_id: str
    evidence_id_a: str
    evidence_id_b: str
