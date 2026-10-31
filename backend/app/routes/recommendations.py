from fastapi import APIRouter, Depends, Query
from ..models.cases import get_case
from ..services.recommender import score_recommendations
from ..services.game import require_player_session

router = APIRouter(tags=["recommendations"], dependencies=[Depends(require_player_session)])

@router.get("/cases/{case_id}/recommendations")
def recommendations(case_id: str, player_id: str = Query(min_length=1, max_length=128)):
    case, private = get_case(case_id)
    return score_recommendations(case, private, player_id)
