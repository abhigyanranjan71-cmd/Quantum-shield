"""
schemas.py

Pydantic request/response schemas for QuantumShield. These sit at the
validation boundary between raw input (CSV rows today, HTML forms once
POST /assets exists) and the deterministic risk_engine — every field a
caller submits is checked against the locked vocabulary in
risk_scoring_spec.md v1.1 before it ever reaches compute_risk_score().

Kept separate from models.py (SQLModel/DB tables) so validation rules can
evolve independently of storage — e.g. a future form constraint change
shouldn't require a database migration.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

from app.risk_engine import CRYPTO_USE_CASES

SensitivityLevel = Literal["Critical", "High", "Medium", "Low"]
ExposureLevel = Literal["Internet-facing", "Partner", "Internal"]
CryptoUseCase = Literal[
    "key_establishment", "digital_signature", "symmetric_encryption", "hashing", "unknown"
]
SeverityLevel = Literal["Critical", "High", "Medium", "Low"]
AISource = Literal["gemini", "fallback"]


class AssetCreate(BaseModel):
    """
    Validated input for onboarding one asset — used by the seed script today,
    and reusable by POST /assets once that route exists. Field constraints
    mirror what risk_engine.AssetInput requires, so a payload that passes
    this schema is guaranteed not to raise inside compute_risk_score().
    """

    asset_id: str = Field(min_length=1, max_length=20)
    name: str = Field(min_length=1)
    asset_type: str = Field(min_length=1)
    description: Optional[str] = None

    algorithm: str = Field(min_length=1, description="Raw algorithm string, preserved verbatim")
    key_size: Optional[int] = Field(default=None, gt=0)
    crypto_use_case: CryptoUseCase
    sensitivity: SensitivityLevel
    confidentiality_years: int = Field(ge=0)
    exposure: ExposureLevel
    data_category: Optional[str] = None
    scan_source: str = "demo_inventory"

    # Resolved asset_ids (not display names) — the caller resolves names to
    # codes before constructing this schema, same as the seed script does.
    dependencies: list[str] = Field(default_factory=list)

    @field_validator("crypto_use_case")
    @classmethod
    def _validate_use_case(cls, v: str) -> str:
        if v not in CRYPTO_USE_CASES:
            raise ValueError(f"crypto_use_case must be one of {CRYPTO_USE_CASES}")
        return v


class FactorEvidenceRead(BaseModel):
    name: str
    weight: float
    raw_input: str
    normalized_input: str
    value: int
    weighted_contribution: float
    explanation: str
    assumption: Optional[str] = None


class EvidenceLedgerRead(BaseModel):
    asset_id: str
    risk_score: int
    raw_score: float
    severity: SeverityLevel
    factors: list[FactorEvidenceRead]
    limitations: list[str]
    ai_classification_skipped: bool


class AssetRead(BaseModel):
    """Response shape for GET /assets and GET /assets/{id}, once those routes exist."""

    id: str
    name: str
    asset_type: str
    description: Optional[str] = None

    algorithm: str
    key_size: Optional[int] = None
    crypto_use_case: CryptoUseCase
    sensitivity: SensitivityLevel
    confidentiality_years: int
    exposure: ExposureLevel
    data_category: Optional[str] = None
    scan_source: str

    risk_score: int
    raw_score: float
    severity: SeverityLevel
    risk_breakdown: EvidenceLedgerRead

    ai_sensitivity: Optional[str] = None
    ai_confidence: Optional[float] = None
    ai_explanation: Optional[str] = None
    ai_migration_priority: Optional[str] = None
    ai_next_steps: Optional[list[str]] = None
    ai_limitations: Optional[list[str]] = None
    ai_source: Optional[AISource] = None

    created_at: datetime
    updated_at: datetime

    dependencies: list[str] = Field(
        default_factory=list, description="Related asset_ids (undirected one-hop connections)"
    )

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Scan & Analysis request/response schemas
# ---------------------------------------------------------------------------

class ScanRequest(BaseModel):
    """Input for scanning/analyzing an asset via POST /api/scan."""

    name: str = Field(min_length=1)
    asset_type: str = Field(min_length=1)
    algorithm: str = Field(min_length=1)
    key_size: Optional[int] = Field(default=None, gt=0)
    crypto_use_case: CryptoUseCase = "key_establishment"
    sensitivity: SensitivityLevel = "High"
    confidentiality_years: int = Field(ge=0, default=10)
    exposure: ExposureLevel = "Internal"
    description: Optional[str] = None
    data_category: Optional[str] = None
    dependencies: list[str] = Field(default_factory=list)
    size: Optional[str] = None


class RiskFactorResponse(BaseModel):
    """A single contributing risk factor with explanation."""

    factor: str
    impact: str  # HIGH / MEDIUM / LOW
    direction: str = "negative"  # positive / negative
    contribution: Optional[float] = None
    detail: str = ""


class HNDLResponse(BaseModel):
    """HNDL (Harvest Now, Decrypt Later) analysis output."""

    hndl_risk: str  # CRITICAL / HIGH / MEDIUM / LOW
    score: int  # 0-100
    factors: list[dict]
    urgency_tier: str  # IMMEDIATE / SHORT_TERM / MEDIUM_TERM / LONG_TERM
    explanation: str
    data_at_risk: str = ""


class PQCAssetStatus(BaseModel):
    """PQC readiness for a single asset."""

    pqc_status: str  # NOT_READY / PARTIAL / READY
    readiness_score: int
    migration_priority: str
    target_algorithm: str = ""


class PQCReadinessResponse(BaseModel):
    """Organization-level PQC readiness assessment."""

    pqc_readiness: int  # 0-100
    status: str  # NOT_STARTED / EARLY_STAGE / IN_PROGRESS / ADVANCED / COMPLETE
    total_assets: int
    quantum_vulnerable: int
    pqc_ready: int
    hybrid_deployed: int = 0
    gaps: list[str]
    recommendations: list[str]
    category_readiness: dict


class RecommendationItem(BaseModel):
    """A single AI-generated recommendation."""

    id: str
    priority: str  # IMMEDIATE / HIGH / MODERATE / LOW
    category: str
    title: str
    description: str
    rationale: str = ""
    effort: str = "MEDIUM"
    impact: str = "HIGH"
    steps: list[str] = Field(default_factory=list)


class MLPredictionResponse(BaseModel):
    """ML model prediction output (advisory)."""

    ml_risk_category: str
    ml_confidence: float
    ml_risk_score: int
    feature_importances: list[dict] = Field(default_factory=list)
    model_type: str = "GradientBoostingClassifier"
    is_demo_model: bool = True


class ExplainabilityResponse(BaseModel):
    """Explainable AI output for a risk assessment."""

    summary: str
    risk_factors: list[RiskFactorResponse]
    positive_factors: list[str] = Field(default_factory=list)
    negative_factors: list[str] = Field(default_factory=list)
    feature_importances: list[dict] = Field(default_factory=list)
    recommendation_summary: str = ""


class FullRiskAnalysis(BaseModel):
    """Complete AI/ML risk intelligence output for a single asset."""

    asset_id: str
    risk_score: int
    severity: str
    confidence: Optional[float] = None

    cryptography: dict
    data: dict
    hndl: HNDLResponse
    pqc: PQCAssetStatus

    risk_factors: list[RiskFactorResponse]
    explanation: str
    recommendations: list[RecommendationItem]
    ml_prediction: Optional[MLPredictionResponse] = None


class DashboardSummary(BaseModel):
    """Dashboard KPI summary."""

    overall_risk: int
    risk_label: str
    pqc_readiness: int
    total_assets: int
    quantum_vulnerable: int
    critical: int
    high: int
    medium: int
    low: int
    hndl_exposure: str = "HIGH"


class ScanResponse(BaseModel):
    """Response from POST /api/scan."""

    success: bool = True
    asset_id: str
    risk_analysis: FullRiskAnalysis


class SettingsRead(BaseModel):
    """Settings GET response."""

    organization_name: str
    industry: str
    contact_email: str
    auto_scan: bool
    scan_frequency: str
    crypto_weight: int
    sensitivity_weight: int
    lifetime_weight: int
    exposure_weight: int
    blast_radius_weight: int
    email_notifications: bool
    critical_alerts: bool
    high_risk_alerts: bool
    scan_alerts: bool
    summary_alerts: bool
    api_key: str

    model_config = {"from_attributes": True}


class SettingsUpdate(BaseModel):
    """Settings PATCH request."""

    organization_name: Optional[str] = None
    industry: Optional[str] = None
    contact_email: Optional[str] = None
    scan_frequency: Optional[str] = None
    crypto_weight: Optional[int] = None
    sensitivity_weight: Optional[int] = None
    lifetime_weight: Optional[int] = None
    exposure_weight: Optional[int] = None
    blast_radius_weight: Optional[int] = None
    email_notifications: Optional[bool] = None
    critical_alerts: Optional[bool] = None
    high_risk_alerts: Optional[bool] = None
    scan_alerts: Optional[bool] = None
    summary_alerts: Optional[bool] = None

