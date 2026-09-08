"""
routes/settings.py
Platform configuration, scan schedules, and risk factor weights endpoints.
"""
from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from app.database import get_session
from app.models import Settings
from app.schemas import SettingsRead, SettingsUpdate

router = APIRouter(prefix="/api/settings", tags=["Settings"])

def _get_or_create_settings(session: Session) -> Settings:
    settings = session.exec(select(Settings).where(Settings.id == 1)).first()
    if not settings:
        settings = Settings(id=1)
        session.add(settings)
        session.commit()
        session.refresh(settings)
    return settings

@router.get("")
def get_settings_endpoint(session: Session = Depends(get_session)):
    settings = _get_or_create_settings(session)
    return {
        "success": True,
        "data": {
            "organizationName": settings.organization_name,
            "industry": settings.industry,
            "contactEmail": settings.contact_email,
            "autoScan": settings.auto_scan,
            "scanFrequency": settings.scan_frequency,
            "emailNotifs": settings.email_notifications,
            "cryptoWeight": settings.crypto_weight,
            "sensitivityWeight": settings.sensitivity_weight,
            "lifetimeWeight": settings.lifetime_weight,
            "exposureWeight": settings.exposure_weight,
            "blastRadiusWeight": settings.blast_radius_weight,
            "criticalAlerts": settings.critical_alerts,
            "highRiskAlerts": settings.high_risk_alerts,
            "scanAlerts": settings.scan_alerts,
            "summaryAlerts": settings.summary_alerts,
            "apiKey": settings.api_key
        }
    }

@router.patch("")
def update_settings_endpoint(req: SettingsUpdate, session: Session = Depends(get_session)):
    settings = _get_or_create_settings(session)
    data = req.model_dump(exclude_unset=True)
    for k, v in data.items():
        if hasattr(settings, k):
            setattr(settings, k, v)
    session.add(settings)
    session.commit()
    session.refresh(settings)
    return {
        "success": True,
        "data": {
            "organizationName": settings.organization_name,
            "industry": settings.industry,
            "contactEmail": settings.contact_email,
            "scanFrequency": settings.scan_frequency,
            "cryptoWeight": settings.crypto_weight,
            "sensitivityWeight": settings.sensitivity_weight,
            "lifetimeWeight": settings.lifetime_weight,
            "exposureWeight": settings.exposure_weight
        }
    }
