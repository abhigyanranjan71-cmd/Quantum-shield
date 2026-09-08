"""
routes/assets.py
Asset query, filtering, detail, and analysis endpoints.
"""
from typing import Optional, List
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlmodel import Session

from app.database import get_session
from app.services.risk_service import get_all_assets_formatted, get_asset_by_id
from app.services.scan_service import execute_scan
from app.schemas import ScanRequest

router = APIRouter(prefix="/api/assets", tags=["Assets"])

@router.get("")
def list_assets(
    search: Optional[str] = None,
    riskLevel: Optional[str] = None,
    algorithm: Optional[str] = None,
    sensitivity: Optional[str] = None,
    exposure: Optional[str] = None,
    sort: Optional[str] = None,
    dir: Optional[str] = "asc",
    session: Session = Depends(get_session)
):
    assets = get_all_assets_formatted(session)

    if search:
        s = search.lower()
        assets = [a for a in assets if s in a["name"].lower() or s in a["algorithm"].lower() or s in a["id"].lower()]
    if riskLevel and riskLevel.lower() != "all":
        assets = [a for a in assets if a["riskLevel"].lower() == riskLevel.lower()]
    if algorithm and algorithm.lower() != "all":
        assets = [a for a in assets if algorithm.lower() in a["algorithm"].lower()]
    if sensitivity and sensitivity.lower() != "all":
        assets = [a for a in assets if a["sensitivity"].lower() == sensitivity.lower()]
    if exposure and exposure.lower() != "all":
        assets = [a for a in assets if exposure.lower() in a["exposure"].lower()]

    if sort:
        reverse = (dir == "desc")
        if sort == "risk":
            assets.sort(key=lambda x: x.get("overallScore", 0), reverse=reverse)
        elif sort == "name":
            assets.sort(key=lambda x: x.get("name", ""), reverse=reverse)
        elif sort == "algorithm":
            assets.sort(key=lambda x: x.get("algorithm", ""), reverse=reverse)

    return {"success": True, "data": assets}

@router.get("/{asset_id}")
def get_asset(asset_id: str, session: Session = Depends(get_session)):
    asset = get_asset_by_id(asset_id, session)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return {"success": True, "data": asset}

@router.get("/{asset_id}/risk")
def get_asset_risk_details(asset_id: str, session: Session = Depends(get_session)):
    asset = get_asset_by_id(asset_id, session)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return {
        "success": True,
        "data": {
            "cryptoRisk": asset["cryptoRisk"],
            "sensitivityRisk": asset["sensitivityRisk"],
            "lifetimeRisk": asset["lifetimeRisk"],
            "exposureRisk": asset["exposureRisk"],
            "overallScore": asset["overallScore"],
            "riskLevel": asset["riskLevel"],
            "mlRiskLevel": asset["mlRiskLevel"],
            "mlConfidence": asset["mlConfidence"],
            "anomalyScore": asset["anomalyScore"],
            "hndl": asset.get("hndl"),
            "pqc": asset.get("pqc")
        }
    }

@router.get("/{asset_id}/recommendations")
def get_asset_recommendations(asset_id: str, session: Session = Depends(get_session)):
    asset = get_asset_by_id(asset_id, session)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return {"success": True, "data": asset.get("recommendations", [])}

@router.post("/analyze")
def analyze_new_asset(req: ScanRequest, session: Session = Depends(get_session)):
    result = execute_scan(req.model_dump(), session=session, save_to_db=True)
    return {"success": True, "data": result}
