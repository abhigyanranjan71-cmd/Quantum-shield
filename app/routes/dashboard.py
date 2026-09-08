"""
routes/dashboard.py
Executive dashboard metrics, algorithms, readiness, and ML insights.
"""
from fastapi import APIRouter, Depends
from sqlmodel import Session

from app.database import get_session
from app.services.dashboard_service import (
    get_dashboard_summary,
    get_algorithm_distribution,
    get_readiness_categories,
    get_ml_insights
)
from app.services.risk_service import get_all_assets_formatted

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get("/summary")
def dashboard_summary(session: Session = Depends(get_session)):
    data = get_dashboard_summary(session)
    return {"success": True, "data": data}

@router.get("/risk-distribution")
def risk_distribution(session: Session = Depends(get_session)):
    summary = get_dashboard_summary(session)
    dist = [
        {"level": "critical", "count": summary["criticalRisks"], "label": "Critical Risk"},
        {"level": "high", "count": summary["highRisks"], "label": "High Risk"},
        {"level": "medium", "count": summary["mediumRisks"], "label": "Medium Risk"},
        {"level": "low", "count": summary["lowRisks"], "label": "Low Risk"}
    ]
    return {"success": True, "data": dist}

@router.get("/algorithms")
def algorithm_distribution(session: Session = Depends(get_session)):
    algos = get_algorithm_distribution(session)
    return {"success": True, "data": algos}

@router.get("/recent-findings")
def recent_findings(session: Session = Depends(get_session)):
    assets = get_all_assets_formatted(session)
    top_critical = sorted(assets, key=lambda x: x.get("overallScore", 0), reverse=True)[:8]
    return {"success": True, "data": top_critical}

@router.get("/readiness")
def pqc_readiness(session: Session = Depends(get_session)):
    readiness = get_readiness_categories(session)
    return {"success": True, "data": readiness}

@router.get("/ml-insights")
def ml_insights(session: Session = Depends(get_session)):
    insights = get_ml_insights(session)
    return {"success": True, "data": insights}
