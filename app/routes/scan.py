"""
routes/scan.py
Interactive asset and live TLS host scanning endpoints.
"""
from typing import Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlmodel import Session

from app.database import get_session
from app.services.scan_service import execute_scan
from app.services.tls_scanner import scan_live_tls_endpoint
from app.schemas import ScanRequest

router = APIRouter(prefix="/api/scan", tags=["Scanner"])

class LiveScanRequest(BaseModel):
    host: str = Field(min_length=1, examples=["github.com", "api.stripe.com:443"])
    port: Optional[int] = Field(default=443)
    sensitivity: Optional[str] = Field(default="High")
    lifetime: Optional[str] = Field(default="10-20 years")
    exposure: Optional[str] = Field(default="Internet-facing")

@router.post("")
def run_scan(req: ScanRequest, session: Session = Depends(get_session)):
    result = execute_scan(req.model_dump(), session=session, save_to_db=True)
    return {
        "success": True,
        "asset_id": result["id"],
        "data": result
    }

@router.post("/live")
def run_live_tls_scan(req: LiveScanRequest, session: Session = Depends(get_session)):
    conf_years = 20 if "20" in req.lifetime or "indefinite" in req.lifetime.lower() else (15 if "10-20" in req.lifetime else 7)
    target = f"{req.host}:{req.port}" if req.port and ":" not in req.host else req.host
    result = scan_live_tls_endpoint(
        target=target,
        sensitivity=req.sensitivity,
        confidentiality_years=conf_years,
        exposure=req.exposure
    )
    return {
        "success": True,
        "asset_id": result["id"],
        "data": result
    }
