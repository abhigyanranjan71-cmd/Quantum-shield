"""
routes/risk.py
Risk overview and simulation endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session

from app.database import get_session
from app.services.risk_service import get_organization_risk_overview, get_asset_by_id
from app.services.scan_service import execute_scan
from app.schemas import ScanRequest

router = APIRouter(prefix="/api/risk", tags=["Risk Analysis"])

@router.get("/overview")
def risk_overview(session: Session = Depends(get_session)):
    overview = get_organization_risk_overview(session)
    return {"success": True, "data": overview}

@router.get("/{asset_id}")
def asset_risk_by_id(asset_id: str, session: Session = Depends(get_session)):
    asset = get_asset_by_id(asset_id, session)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return {"success": True, "data": asset}

@router.post("/analyze")
def analyze_risk_parameters(req: ScanRequest, session: Session = Depends(get_session)):
    result = execute_scan(req.model_dump(), session=session, save_to_db=False)
    return {"success": True, "data": result}
