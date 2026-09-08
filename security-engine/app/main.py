"""
main.py
Dedicated QuantumShield Cryptographic & Security Analysis Microservice.
Provides deterministic risk scoring, NIST PQC advisory guidance, safe TLS inspection,
and explainability intelligence via a high-performance REST API on port 5001.
"""
import os
import sys
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

# Ensure security-engine root is in sys.path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from app.crypto.risk_engine import (
    AssetInput,
    compute_risk_score,
    evidence_ledger,
    normalize_algorithm,
    CRYPTO_USE_CASES,
    SENSITIVITY_LEVELS,
    EXPOSURE_LEVELS,
)
from app.crypto.pqc_advisor import recommend_pqc_migration
from app.scanners.tls_scanner import scan_live_tls, TLSScanError, SSRFSecurityViolation
from app.analyzers.hndl_analyzer import analyze_hndl
from app.analyzers.pqc_readiness import assess_asset_pqc, assess_pqc_readiness
from app.analyzers.recommendation_engine import (
    generate_recommendations,
    generate_data_leakage_safeguards,
    generate_org_recommendations,
)
from app.explainability.explain_service import explain_risk_score
from app.ml.sensitivity_classifier import SensitivityClassifier
from app.ml.risk_predictor import RiskPredictor

app = FastAPI(
    title="QuantumShield Cryptographic Security Engine",
    description="Dedicated microservice for deterministic quantum risk scoring and NIST PQC guidance",
    version="3.0.0"
)

# CORS: Allow internal Node backend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Model singletons
_sensitivity_classifier: Optional[SensitivityClassifier] = None
_risk_predictor: Optional[RiskPredictor] = None


def get_sensitivity_classifier() -> SensitivityClassifier:
    global _sensitivity_classifier
    if _sensitivity_classifier is None:
        _sensitivity_classifier = SensitivityClassifier()
    return _sensitivity_classifier


def get_risk_predictor() -> RiskPredictor:
    global _risk_predictor
    if _risk_predictor is None:
        _risk_predictor = RiskPredictor()
    return _risk_predictor


# --- Request Schemas ---
class AssetAnalysisRequest(BaseModel):
    asset_id: Optional[str] = Field(default="A-NEW", description="Asset identifier code")
    name: Optional[str] = Field(default="Unnamed Asset")
    asset_type: Optional[str] = Field(default="Application")
    algorithm: str = Field(description="Raw cryptographic algorithm name")
    key_size: Optional[int] = Field(default=None)
    crypto_use_case: Optional[str] = Field(default="key_establishment")
    sensitivity: Optional[str] = Field(default="High")
    confidentiality_years: Optional[int] = Field(default=10)
    exposure: Optional[str] = Field(default="Internal")
    dependencies: Optional[List[str]] = Field(default_factory=list)
    description: Optional[str] = Field(default=None)


class TLSScanRequest(BaseModel):
    target: str = Field(min_length=1, description="Hostname or IP to interrogate (e.g. 'github.com')")
    port: Optional[int] = Field(default=443, ge=1, le=65535)
    sensitivity: Optional[str] = Field(default="High")
    confidentiality_years: Optional[int] = Field(default=10)
    exposure: Optional[str] = Field(default="Internet-facing")
    asset_id: Optional[str] = Field(default=None)


class BulkPQCReadinessRequest(BaseModel):
    assets: List[Dict[str, Any]]


# --- Endpoints ---
@app.get("/health")
def health_check():
    sens = get_sensitivity_classifier()
    risk = get_risk_predictor()
    return {
        "status": "healthy",
        "service": "QuantumShield Security Microservice",
        "version": "3.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "models_loaded": {
            "sensitivity_classifier": sens.model is not None,
            "risk_predictor": risk.is_loaded(),
        }
    }


@app.post("/analyze/asset")
def analyze_asset(req: AssetAnalysisRequest) -> Dict[str, Any]:
    """
    Executes the complete deterministic cryptographic & PQC risk analysis pipeline:
    1. Input sanitization & normalization
    2. Deterministic Quantum Migration Risk Score calculation (Spec v1.1)
    3. Curated NIST FIPS 203/204/205 PQC migration advice
    4. HNDL longevity & exposure index calculation
    5. PQC asset readiness evaluation
    6. Explainable AI factor contribution attribution
    7. Multi-phase data leakage & exfiltration safeguards
    8. Advisory ML predictions (enriching without overriding deterministic math)
    """
    asset_id = req.asset_id or "A-NEW"
    algo = req.algorithm.strip() if req.algorithm else "Unknown"
    key_size = req.key_size
    use_case = req.crypto_use_case if req.crypto_use_case in CRYPTO_USE_CASES else "unknown"
    sensitivity = req.sensitivity if req.sensitivity in SENSITIVITY_LEVELS else "High"
    conf_years = max(0, req.confidentiality_years or 10)
    exposure = req.exposure if req.exposure in EXPOSURE_LEVELS else "Internal"
    deps = req.dependencies or []

    # 1. Deterministic risk engine calculation
    asset_input = AssetInput(
        asset_id=asset_id,
        algorithm=algo,
        crypto_use_case=use_case,
        sensitivity=sensitivity,
        confidentiality_years=conf_years,
        exposure=exposure,
        dependencies=deps,
        key_size=key_size,
        description=req.description,
    )
    assessment = compute_risk_score(asset_input)
    ledger = evidence_ledger(assessment)

    # 2. Curated PQC advisor guidance
    pqc_rec = recommend_pqc_migration(asset_input, assessment)

    # 3. Normalized algorithm & quantum vulnerability check
    norm_algo, is_recognized = normalize_algorithm(algo)
    is_vuln = is_recognized and norm_algo in ["RSA-1024", "RSA-2048", "ECDHE", "ECDSA-P256"]

    # 4. HNDL Analysis
    hndl_result = analyze_hndl({
        "algorithm": algo,
        "sensitivity": sensitivity,
        "confidentiality_lifetime_years": conf_years,
        "exposure": exposure,
        "dependency_count": len(deps)
    })

    # 5. PQC Readiness
    pqc_status = assess_asset_pqc({
        "algorithm": algo,
        "crypto_use_case": use_case,
        "sensitivity": sensitivity
    })

    # 6. ML Advisory Models
    sens_classifier = get_sensitivity_classifier()
    ml_sens = sens_classifier.predict({
        "algorithm": algo,
        "exposure": exposure,
        "confidentiality_lifetime_years": conf_years,
        "key_size": key_size,
        "crypto_use_case": use_case
    })

    risk_pred = get_risk_predictor()
    ml_risk_res = risk_pred.predict({
        "algorithm": algo,
        "sensitivity": sensitivity,
        "exposure": exposure,
        "crypto_use_case": use_case,
        "key_size": key_size,
        "confidentiality_lifetime_years": conf_years,
        "dependency_count": len(deps)
    })

    # 7. Explainability
    explanation = explain_risk_score(
        asset_data={
            "algorithm": algo,
            "sensitivity": sensitivity,
            "exposure": exposure,
            "confidentiality_lifetime_years": conf_years
        },
        risk_assessment={
            "risk_score": assessment.final_score,
            "risk_level": assessment.severity,
            "is_vulnerable": is_vuln
        },
        ml_prediction=ml_risk_res
    )

    # 8. Dynamic Recommendations & Data Leakage Safeguards
    recommendations = generate_recommendations(
        asset_data={
            "algorithm": algo,
            "sensitivity": sensitivity,
            "confidentiality_lifetime_years": conf_years,
            "exposure": exposure,
            "dependency_count": len(deps)
        },
        risk_assessment={
            "risk_score": assessment.final_score,
            "risk_level": assessment.severity
        },
        hndl_result=hndl_result,
        pqc_status=pqc_status
    )

    safeguards = generate_data_leakage_safeguards(
        asset_data={
            "name": req.name,
            "algorithm": algo,
            "sensitivity": sensitivity,
            "confidentiality_lifetime_years": conf_years,
            "exposure": exposure
        },
        risk_assessment={
            "risk_score": assessment.final_score,
            "risk_level": assessment.severity
        },
        hndl_result=hndl_result,
        pqc_status=pqc_status
    )

    # Calculate factor contribution points
    crypto_val = next((f["value"] for f in ledger["factors"] if f["name"] == "Cryptographic vulnerability"), 70)
    sens_val = next((f["value"] for f in ledger["factors"] if f["name"] == "Data sensitivity"), 75)
    life_val = next((f["value"] for f in ledger["factors"] if f["name"] == "Confidentiality lifetime"), 55)
    exp_val = next((f["value"] for f in ledger["factors"] if f["name"] == "Exposure"), 30)
    blast_val = next((f["value"] for f in ledger["factors"] if f["name"] == "Connected-system blast radius"), 0)

    return {
        "asset_id": asset_id,
        "algorithm": algo,
        "normalized_algorithm": norm_algo,
        "is_algorithm_recognized": is_recognized,
        "key_size": key_size,
        "crypto_use_case": use_case,
        "sensitivity": sensitivity,
        "confidentiality_years": conf_years,
        "exposure": exposure,
        "dependencies": deps,
        "risk_assessment": {
            "risk_score": assessment.final_score,
            "raw_score": assessment.raw_score,
            "severity": assessment.severity,
            "pqc_status": "Vulnerable" if is_vuln else ("Ready" if "AES-256" in algo or "ML" in algo else "Weakened"),
            "is_vulnerable": is_vuln,
            "factor_scores": {
                "crypto": round(crypto_val * 0.35, 1),
                "sensitivity": round(sens_val * 0.25, 1),
                "lifetime": round(life_val * 0.20, 1),
                "exposure": round(exp_val * 0.10, 1),
                "blast_radius": round(blast_val * 0.10, 1),
            },
            "evidence_ledger": ledger,
        },
        "pqc_advisor": {
            "recommended_direction": pqc_rec.recommended_direction,
            "rationale": pqc_rec.rationale,
            "immediate_next_steps": pqc_rec.immediate_next_steps,
            "caution_note": pqc_rec.caution_note,
            "dependency_impact": pqc_rec.dependency_impact,
        },
        "hndl_analysis": hndl_result,
        "pqc_readiness": pqc_status,
        "explainability": explanation,
        "recommendations": recommendations,
        "safeguards": safeguards,
        "ml_advisory": {
            "ml_sensitivity": ml_sens,
            "ml_risk_prediction": ml_risk_res,
        },
        "analyzed_at": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/analyze/tls")
def analyze_tls_endpoint(req: TLSScanRequest) -> Dict[str, Any]:
    """
    Safely interrogates an authorized live TLS endpoint with SSRF protections,
    extracts certificate telemetry, and runs the result through full cryptographic analysis.
    """
    try:
        telemetry = scan_live_tls(req.target, req.port)
    except SSRFSecurityViolation as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except TLSScanError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # Pipe extracted TLS parameters through full analysis pipeline
    analysis_req = AssetAnalysisRequest(
        asset_id=req.asset_id or f"TLS-{telemetry['host'].replace('.', '-')}",
        name=f"Live TLS: {telemetry['host']}",
        asset_type="API / Web Server",
        algorithm=telemetry["public_key_algo"],
        key_size=telemetry["key_size"],
        crypto_use_case="key_establishment",
        sensitivity=req.sensitivity or "High",
        confidentiality_years=req.confidentiality_years or 10,
        exposure=req.exposure or "Internet-facing",
        description=f"Live TLS endpoint on {telemetry['endpoint']} running {telemetry['tls_version']} with {telemetry['cipher_suite']}.",
    )
    result = analyze_asset(analysis_req)
    result["tls_telemetry"] = telemetry
    return result


@app.post("/analyze/pqc-readiness")
def bulk_pqc_readiness(req: BulkPQCReadinessRequest) -> Dict[str, Any]:
    """Evaluates portfolio-level PQC readiness across 5 cryptographic domains."""
    return assess_pqc_readiness(req.assets)


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 5001))
    uvicorn.run("app.main:app", host="127.0.0.1", port=port, reload=False)
