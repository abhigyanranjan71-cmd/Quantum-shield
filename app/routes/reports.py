"""
routes/reports.py
Executive and technical risk reports data endpoints.
"""
from fastapi import APIRouter, Depends
from sqlmodel import Session

from app.database import get_session
from app.services.risk_service import get_organization_risk_overview, get_all_assets_formatted

router = APIRouter(prefix="/api/reports", tags=["Reports"])

@router.get("/quantum-risk")
def quantum_risk_report(session: Session = Depends(get_session)):
    overview = get_organization_risk_overview(session)
    assets = get_all_assets_formatted(session)
    
    return {
        "success": True,
        "data": {
            "title": "Enterprise Quantum Cryptographic Risk Assessment",
            "organization": "QuantumShield Enterprise Client",
            "overallRiskScore": overview["overallScore"],
            "riskLevel": overview["riskLevel"],
            "totalAssetsScanned": overview["totalAssets"],
            "criticalVulnerabilities": overview["criticalCount"],
            "pqcReadinessScore": overview["pqcReadiness"],
            "topVulnerableAssets": overview["topAssets"][:5],
            "recommendationCount": 6,
            "generatedAt": "2026-08-30T00:00:00Z"
        }
    }
