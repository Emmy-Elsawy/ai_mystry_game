from fastapi import APIRouter, Depends
from ..services import actions as action_service
from ..services.game import require_player_session

router = APIRouter(tags=["players"], dependencies=[Depends(require_player_session)])

@router.get("/players/{player_id}/cases/{case_id}/history")
def player_history(player_id: str, case_id: str):
    return action_service.player_history(player_id, case_id)
