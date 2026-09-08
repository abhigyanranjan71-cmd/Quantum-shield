"""
routes/pqc.py
Post-Quantum Cryptography readiness and roadmap endpoints.
"""
from fastapi import APIRouter, Depends
from sqlmodel import Session

from app.database import get_session
from app.services.risk_service import get_all_assets_formatted
from app.ai.pqc_readiness import assess_pqc_readiness
from app.services.dashboard_service import get_readiness_categories

router = APIRouter(prefix="/api/pqc", tags=["PQC Readiness"])

@router.get("/readiness")
def pqc_readiness_overview(session: Session = Depends(get_session)):
    assets = get_all_assets_formatted(session)
    readiness = assess_pqc_readiness(assets)
    categories = get_readiness_categories(session)
    
    return {
        "success": True,
        "data": {
            "pqc_readiness": readiness["pqc_readiness"],
            "status": readiness["status"],
            "total_assets": readiness["total_assets"],
            "quantum_vulnerable": readiness["quantum_vulnerable"],
            "pqc_ready": readiness["pqc_ready"],
            "hybrid_deployed": readiness["hybrid_deployed"],
            "gaps": readiness["gaps"],
            "recommendations": readiness["recommendations"],
            "categories": categories["categories"]
        }
    }
