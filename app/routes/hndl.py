"""
routes/hndl.py
Harvest Now, Decrypt Later (HNDL) intelligence endpoints.
"""
from fastapi import APIRouter, Depends
from sqlmodel import Session

from app.database import get_session
from app.services.risk_service import get_all_assets_formatted

router = APIRouter(prefix="/api/hndl", tags=["HNDL Analysis"])

@router.get("/overview")
def hndl_overview(session: Session = Depends(get_session)):
    assets = get_all_assets_formatted(session)
    
    hndl_assets = [a for a in assets if a.get("overallScore", 0) >= 60 and a.get("pqcStatus") == "Vulnerable"]
    
    categories = [
        {"category": "Financial Records & Ledgers", "score": 94, "urgency": "IMMEDIATE", "volume": "2.4 GB", "threat": "Critical Shor Factoring"},
        {"category": "Customer Identity & PII", "score": 91, "urgency": "IMMEDIATE", "volume": "14.2 GB", "threat": "ECC Signature Forgery"},
        {"category": "Payment API Gateway", "score": 94, "urgency": "IMMEDIATE", "volume": "55 MB", "threat": "Real-time Traffic Tapping"},
        {"category": "Executive HR & Payroll", "score": 75, "urgency": "SHORT_TERM", "volume": "850 MB", "threat": "Internal Vault Exfiltration"},
        {"category": "Quantum R&D IP Repository", "score": 76, "urgency": "SHORT_TERM", "volume": "5.6 GB", "threat": "Nation-State Long-term Hoarding"},
        {"category": "Executive Email Archives", "score": 73, "urgency": "SHORT_TERM", "volume": "88 GB", "threat": "Passive Cloud Storage Intercept"}
    ]
    
    return {
        "success": True,
        "data": {
            "totalVulnerableAssets": len(hndl_assets),
            "threatHorizonYears": "8-10 Years",
            "estimatedDataAtRisk": "111.1 GB",
            "categories": categories,
            "vulnerableAssets": hndl_assets
        }
    }
