from fastapi import APIRouter, Depends, Response
from ..schemas.actions import ActionRequest, AnalyzeRequest
from ..services import actions as action_service
from ..services.game import require_player_session

router = APIRouter(tags=["actions"], dependencies=[Depends(require_player_session)])

@router.post("/actions", status_code=201)
def record_action(payload: ActionRequest, response: Response):
    result = action_service.record_action(payload)
    if result["duplicate"]: response.status_code = 200
    return result

@router.post("/evidence/analyze", status_code=201)
def analyze_evidence(payload: AnalyzeRequest, response: Response):
    result = action_service.analyze_pair(payload)
    if result["duplicate"]: response.status_code = 200
    return result
