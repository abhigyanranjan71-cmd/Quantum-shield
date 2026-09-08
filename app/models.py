"""
models.py

SQLModel table definitions for the QuantumShield persistence layer.

Two tables:
  - Asset: one row per inventoried asset. Deterministic risk fields
    (risk_score, raw_score, severity, risk_breakdown) are always populated
    at insert time by the existing risk_engine.py. AI (Gemini) fields are
    reserved columns that stay NULL until the AI layer is built later.
  - AssetDependency: declared one-hop connections between assets, queried
    as undirected per risk_scoring_spec.md Section 8, decision 5.

NOTE on `algorithm`: this column stores the RAW string exactly as entered
(e.g. "TLS-RSA-2048" for A12) — never the normalized form. This corrects
an inconsistency in the original schema sketch, which predates the locked
spec's explicit rule (Section 3) that raw and normalized values must never
be conflated. The normalized form is always derivable via
risk_engine.normalize_algorithm(), and is also captured per-factor inside
risk_breakdown for display.

NOTE on rank: migration rank is inventory-relative (it changes whenever
any asset is added), so it is intentionally NOT stored here. It should be
computed at query/display time by sorting on risk_score with the tie-break
rule from the spec (connection count -> confidentiality_years -> asset_id).
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from sqlmodel import JSON, Column, Field, SQLModel


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Asset(SQLModel, table=True):
    # Natural key (e.g. "A01") as primary key — keeps IDs stable and
    # human-readable everywhere (routes, Evidence Ledger, dashboard), and
    # makes seed-script upserts trivial (no separate dedup logic needed).
    id: str = Field(primary_key=True, description="Natural asset code, e.g. 'A01'")

    name: str
    asset_type: str
    description: Optional[str] = None

    # --- Declared cryptographic / inventory metadata, as imported ---
    algorithm: str = Field(description="Raw algorithm string, exactly as provided — never normalized here")
    key_size: Optional[int] = None
    crypto_use_case: str
    sensitivity: str
    confidentiality_years: int
    exposure: str
    data_category: Optional[str] = None
    scan_source: str = Field(default="demo_inventory")

    # --- Deterministic risk engine output (app/risk_engine.py) ---
    risk_score: int = Field(index=True)
    raw_score: float
    severity: str = Field(index=True)
    risk_breakdown: dict = Field(
        sa_column=Column(JSON),
        description="evidence_ledger() output: factors, limitations, ai_classification_skipped",
    )

    # --- Gemini/AI output — reserved, stays NULL until the AI layer exists ---
    ai_sensitivity: Optional[str] = None
    ai_confidence: Optional[float] = None
    ai_explanation: Optional[str] = None
    ai_migration_priority: Optional[str] = None
    ai_next_steps: Optional[list] = Field(default=None, sa_column=Column(JSON))
    ai_limitations: Optional[list] = Field(default=None, sa_column=Column(JSON))
    ai_source: Optional[str] = None  # "gemini" | "fallback"

    created_at: datetime = Field(default_factory=_utcnow)
    updated_at: datetime = Field(default_factory=_utcnow)


class AssetDependency(SQLModel, table=True):
    """
    One row per declared one-hop connection, as parsed from the CSV's
    `dependencies` column. The source CSV itself contains asymmetric/cyclic
    references (e.g. A01 lists Payment API, and Payment API separately
    lists Customer Financial Database) — so this table should always be
    queried as undirected (check both asset_id and related_asset_id),
    never assumed to be a clean directed tree.
    """

    id: Optional[int] = Field(default=None, primary_key=True)
    asset_id: str = Field(foreign_key="asset.id", index=True)
    related_asset_id: str = Field(foreign_key="asset.id", index=True)


class ScanHistory(SQLModel, table=True):
    """
    Records every scan execution — both interactive scans from the frontend
    and batch scans from the seed script. Provides the /history endpoint and
    allows the dashboard to show recent scan activity.
    """

    id: Optional[int] = Field(default=None, primary_key=True)
    asset_id: Optional[str] = Field(default=None, foreign_key="asset.id", index=True)
    asset_name: str
    algorithm: str
    risk_level: str  # Critical / High / Medium / Low
    score: float
    status: str = Field(default="completed")  # completed / in_progress / failed
    scan_source: str = Field(default="interactive")  # interactive / batch / api
    created_at: datetime = Field(default_factory=_utcnow)


class RiskAssessmentRecord(SQLModel, table=True):
    """
    Stores the full AI/ML risk assessment output for an asset. This captures
    the enriched intelligence (HNDL score, ML prediction, PQC readiness,
    explainability output) beyond what the deterministic risk_engine produces.

    One record per assessment — an asset may have multiple assessments over
    time (re-scans), ordered by created_at.
    """

    id: Optional[int] = Field(default=None, primary_key=True)
    asset_id: str = Field(foreign_key="asset.id", index=True)

    # --- Deterministic engine output (copied for historical record) ---
    risk_score: int
    raw_score: float
    severity: str

    # --- ML prediction (advisory) ---
    ml_risk_category: Optional[str] = None
    ml_confidence: Optional[float] = None
    ml_risk_score: Optional[int] = None

    # --- HNDL analysis ---
    hndl_risk: Optional[str] = None
    hndl_score: Optional[int] = None
    hndl_urgency: Optional[str] = None

    # --- PQC readiness ---
    pqc_readiness_score: Optional[int] = None
    pqc_status: Optional[str] = None

    # --- Sensitivity classification ---
    ai_sensitivity: Optional[str] = None
    ai_sensitivity_confidence: Optional[float] = None

    # --- Full assessment payload (JSON blob for flexibility) ---
    full_assessment: Optional[dict] = Field(default=None, sa_column=Column(JSON))

    created_at: datetime = Field(default_factory=_utcnow)


class Settings(SQLModel, table=True):
    """
    Platform configuration — scanning preferences, risk engine weight
    overrides, and notification settings. One row per installation
    (singleton pattern keyed on id=1).
    """

    id: int = Field(default=1, primary_key=True)
    organization_name: str = Field(default="QuantumShield Demo Organization")
    industry: str = Field(default="Financial Services")
    contact_email: str = Field(default="security@quantumshield.demo")

    # Scanning
    auto_scan: bool = Field(default=True)
    scan_frequency: str = Field(default="Weekly")  # Daily / Weekly / Monthly

    # Risk engine weight overrides (must sum to 100)
    crypto_weight: int = Field(default=35)
    sensitivity_weight: int = Field(default=25)
    lifetime_weight: int = Field(default=20)
    exposure_weight: int = Field(default=10)
    blast_radius_weight: int = Field(default=10)

    # Notifications
    email_notifications: bool = Field(default=True)
    critical_alerts: bool = Field(default=True)
    high_risk_alerts: bool = Field(default=True)
    scan_alerts: bool = Field(default=False)
    summary_alerts: bool = Field(default=True)

    # API key for CI/CD scanning
    api_key: str = Field(default="qs-demo-key-f7a2b9c1d3e5")

    created_at: datetime = Field(default_factory=_utcnow)
    updated_at: datetime = Field(default_factory=_utcnow)
