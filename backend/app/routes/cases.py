from fastapi import APIRouter
from ..models.cases import CASES, get_case, public_case

router = APIRouter(tags=["cases"])

@router.get("/cases")
def list_cases():
    return [public_case(case) for case in CASES]

@router.get("/cases/{case_id}")
def read_case(case_id: str):
    case, _ = get_case(case_id)
    return public_case(case)

@router.get("/cases/{case_id}/suspects")
def list_suspects(case_id: str):
    case, _ = get_case(case_id)
    return case.get("suspects", [])

@router.get("/cases/{case_id}/evidence")
def list_evidence(case_id: str):
    case, _ = get_case(case_id)
    return case.get("evidence", [])
