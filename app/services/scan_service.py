"""
scan_service.py
Orchestrates the complete cryptographic scan and risk intelligence pipeline.
"""
from typing import Dict, Any, Optional, List
from datetime import datetime, timezone
import uuid

from sqlmodel import Session, select

from app.database import engine
from app.models import Asset, ScanHistory, RiskAssessmentRecord, AssetDependency
from app.risk_engine import AssetInput, compute_risk_score, evidence_ledger, normalize_algorithm
from app.pqc_advisor import recommend_pqc_migration
from app.ai.feature_engineering import extract_features
from app.ai.sensitivity_classifier import SensitivityClassifier
from app.ai.hndl_analyzer import analyze_hndl
from app.ai.pqc_readiness import assess_asset_pqc
from app.ai.recommendation_engine import generate_recommendations, generate_data_leakage_safeguards
from app.ai.explainability import explain_risk_score
from app.ml.risk_predictor import RiskPredictor

# Lazy singleton model instances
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

def execute_scan(asset_data: Dict[str, Any], session: Optional[Session] = None, save_to_db: bool = True) -> Dict[str, Any]:
    """
    Executes the full scan pipeline:
    1. Validation & input preparation
    2. Deterministic risk calculation (locked risk_engine.py)
    3. Curated PQC migration advice (locked pqc_advisor.py)
    4. ML sensitivity classification (advisory)
    5. HNDL exposure assessment
    6. PQC readiness assessment
    7. ML risk prediction (advisory)
    8. Explainability analysis
    9. Recommendation generation
    10. Database persistence
    """
    asset_id = asset_data.get("id") or asset_data.get("asset_id") or f"A-{uuid.uuid4().hex[:6].upper()}"
    name = asset_data.get("name") or asset_data.get("asset_name") or f"Asset_{asset_id}"
    algorithm = asset_data.get("algorithm", "Unknown")
    key_size = asset_data.get("key_size") or asset_data.get("keySize")
    if key_size is not None:
        try:
            key_size = int(key_size)
        except (ValueError, TypeError):
            key_size = None

    use_case = asset_data.get("crypto_use_case", "key_establishment")
    if use_case not in ["key_establishment", "digital_signature", "symmetric_encryption", "hashing", "unknown"]:
        use_case = "unknown"

    sensitivity = asset_data.get("sensitivity", "High")
    if isinstance(sensitivity, str):
        sensitivity = sensitivity.capitalize()
    if sensitivity not in ["Critical", "High", "Medium", "Low"]:
        sensitivity = "High"

    conf_years_raw = asset_data.get("confidentiality_years")
    if conf_years_raw is None:
        conf_years_raw = asset_data.get("confidentiality_lifetime_years")
    if conf_years_raw is None:
        conf_years_raw = asset_data.get("lifetime", 10)

    if isinstance(conf_years_raw, str):
        if "20+" in conf_years_raw or "indefinite" in conf_years_raw.lower():
            conf_years = 20
        elif "10-20" in conf_years_raw:
            conf_years = 15
        elif "5-10" in conf_years_raw:
            conf_years = 7
        elif "1-5" in conf_years_raw:
            conf_years = 3
        else:
            conf_years = 1
    else:
        try:
            conf_years = max(0, int(conf_years_raw))
        except (ValueError, TypeError):
            conf_years = 10

    exposure = asset_data.get("exposure", "Internal")
    if isinstance(exposure, str):
        exp_lower = exposure.lower()
        if "internet" in exp_lower:
            exposure = "Internet-facing"
        elif "partner" in exp_lower or "cloud" in exp_lower:
            exposure = "Partner"
        else:
            exposure = "Internal"
    if exposure not in ["Internet-facing", "Partner", "Internal"]:
        exposure = "Internal"

    deps = asset_data.get("dependencies", [])
    if isinstance(deps, str):
        deps = [d.strip() for d in deps.split("|") if d.strip()]
    elif not isinstance(deps, list):
        deps = []

    description = asset_data.get("description")
    asset_type = asset_data.get("asset_type") or asset_data.get("type") or "Application"
    data_category = asset_data.get("data_category") or "General"
    size = asset_data.get("size") or "10 MB"

    # 1. Deterministic risk calculation
    asset_input = AssetInput(
        asset_id=asset_id,
        algorithm=algorithm,
        crypto_use_case=use_case,
        sensitivity=sensitivity,
        confidentiality_years=conf_years,
        exposure=exposure,
        dependencies=deps,
        key_size=key_size,
        description=description,
    )
    assessment = compute_risk_score(asset_input)
    ledger = evidence_ledger(assessment)

    # 2. Curated PQC advisor guidance
    pqc_rec = recommend_pqc_migration(asset_input, assessment)

    # 3. Normalized algorithm & vulnerability check
    norm_algo, is_recognized = normalize_algorithm(algorithm)
    is_vuln = is_recognized and norm_algo in ["RSA-1024", "RSA-2048", "ECDHE", "ECDSA-P256"]

    # 4. ML Sensitivity classification (advisory)
    sens_classifier = get_sensitivity_classifier()
    ml_sens = sens_classifier.predict({
        "algorithm": algorithm,
        "exposure": exposure,
        "confidentiality_lifetime_years": conf_years,
        "key_size": key_size,
        "crypto_use_case": use_case
    })

    # 5. HNDL Analysis
    hndl_result = analyze_hndl({
        "algorithm": algorithm,
        "sensitivity": sensitivity,
        "confidentiality_lifetime_years": conf_years,
        "exposure": exposure,
        "dependency_count": len(deps)
    })

    # 6. PQC Asset Status
    pqc_asset_status = assess_asset_pqc({
        "algorithm": algorithm,
        "crypto_use_case": use_case,
        "sensitivity": sensitivity
    })

    # 7. ML Risk Prediction (advisory)
    risk_pred = get_risk_predictor()
    ml_risk_res = risk_pred.predict({
        "algorithm": algorithm,
        "sensitivity": sensitivity,
        "exposure": exposure,
        "crypto_use_case": use_case,
        "key_size": key_size,
        "confidentiality_lifetime_years": conf_years,
        "dependency_count": len(deps)
    })

    # 8. Explainability
    explanation_res = explain_risk_score(
        asset_data={
            "algorithm": algorithm,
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

    # 9. Dynamic AI Recommendations
    recommendations = generate_recommendations(
        asset_data={
            "algorithm": algorithm,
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
        pqc_status=pqc_asset_status
    )

    # 10. Synthesize elaborate Data Leakage & HNDL Safeguards
    data_leakage_safeguards = generate_data_leakage_safeguards(
        asset_data={
            "name": name,
            "algorithm": algorithm,
            "sensitivity": sensitivity,
            "confidentiality_lifetime_years": conf_years,
            "exposure": exposure
        },
        risk_assessment={
            "risk_score": assessment.final_score,
            "risk_level": assessment.severity
        },
        hndl_result=hndl_result,
        pqc_status=pqc_asset_status
    )

    # Calculate individual factor points for frontend visual meters
    crypto_factor_val = next((f["value"] for f in ledger["factors"] if f["name"] == "Cryptographic vulnerability"), 70)
    sens_factor_val = next((f["value"] for f in ledger["factors"] if f["name"] == "Data sensitivity"), 75)
    life_factor_val = next((f["value"] for f in ledger["factors"] if f["name"] == "Confidentiality lifetime"), 55)
    exp_factor_val = next((f["value"] for f in ledger["factors"] if f["name"] == "Exposure"), 30)

    # Convert factor 0-100 scale to dimension point caps (40, 25, 20, 15)
    crypto_risk_pts = round(crypto_factor_val * 0.35, 1)
    sens_risk_pts = round(sens_factor_val * 0.25, 1)
    life_risk_pts = round(life_factor_val * 0.20, 1)
    exp_risk_pts = round(exp_factor_val * 0.10, 1)

    result_payload = {
        "id": asset_id,
        "name": name,
        "type": asset_type,
        "size": size,
        "algorithm": algorithm,
        "keySize": key_size or 0,
        "sensitivity": sensitivity,
        "lifetime": f"{conf_years} years" if conf_years != 20 else "20+ years",
        "exposure": exposure,
        "cryptoRisk": crypto_risk_pts,
        "sensitivityRisk": sens_risk_pts,
        "lifetimeRisk": life_risk_pts,
        "exposureRisk": exp_risk_pts,
        "overallScore": assessment.final_score,
        "riskLevel": assessment.severity.lower(),
        "pqcStatus": "Vulnerable" if is_vuln else ("Ready" if "AES-256" in algorithm or "ML" in algorithm else "Weakened"),
        "recommendation": pqc_rec.recommended_direction,
        "explanation": explanation_res["summary"],
        "mlRiskLevel": ml_risk_res.get("ml_risk_category", assessment.severity).lower(),
        "mlConfidence": ml_risk_res.get("ml_confidence", 0.90),
        "anomalyScore": round(float(hndl_result["score"]) / 100.0, 2),
        "aiWhyRisky": hndl_result["explanation"],
        "aiKeyFindings": [f["factor"] + ": " + f.get("detail", "") for f in explanation_res["risk_factors"] if f.get("detail")] or [
            f"{algorithm} quantum risk analysis",
            f"{sensitivity} sensitivity classification",
            f"{conf_years} year retention liability"
        ],
        "hndl": hndl_result,
        "pqc": pqc_asset_status,
        "risk_factors": explanation_res["risk_factors"],
        "recommendations": recommendations,
        "data_leakage_safeguards": data_leakage_safeguards,
        "ml_prediction": ml_risk_res,
        "evidence_ledger": ledger,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "lastScan": "Just now"
    }

    # 10. Database persistence
    if save_to_db:
        _persist_scan_to_db(asset_input, assessment, ledger, ml_sens, hndl_result, pqc_asset_status, ml_risk_res, result_payload, session)

    return result_payload

def _persist_scan_to_db(asset_input: AssetInput, assessment, ledger, ml_sens, hndl_result, pqc_asset_status, ml_risk_res, full_payload, session: Optional[Session]):
    owns_session = session is None
    if owns_session:
        session = Session(engine)

    try:
        # Upsert Asset
        asset = session.get(Asset, asset_input.asset_id)
        if asset is None:
            asset = Asset(id=asset_input.asset_id)

        asset.name = full_payload["name"]
        asset.asset_type = full_payload["type"]
        asset.description = asset_input.description
        asset.algorithm = asset_input.algorithm
        asset.key_size = asset_input.key_size
        asset.crypto_use_case = asset_input.crypto_use_case
        asset.sensitivity = asset_input.sensitivity
        asset.confidentiality_years = asset_input.confidentiality_years
        asset.exposure = asset_input.exposure
        asset.scan_source = "interactive_scan"

        asset.risk_score = assessment.final_score
        asset.raw_score = assessment.raw_score
        asset.severity = assessment.severity
        asset.risk_breakdown = ledger

        # AI/ML columns
        asset.ai_sensitivity = ml_sens.get("classification")
        asset.ai_confidence = ml_sens.get("confidence")
        asset.ai_explanation = full_payload["explanation"]
        asset.ai_migration_priority = assessment.severity
        asset.ai_source = "ml_engine"
        asset.updated_at = datetime.now(timezone.utc)

        session.add(asset)

        # Record ScanHistory
        scan_log = ScanHistory(
            asset_id=asset_input.asset_id,
            asset_name=full_payload["name"],
            algorithm=asset_input.algorithm,
            risk_level=assessment.severity,
            score=float(assessment.final_score),
            status="completed",
            scan_source="interactive_scan",
            created_at=datetime.now(timezone.utc)
        )
        session.add(scan_log)

        # Record RiskAssessmentRecord
        risk_record = RiskAssessmentRecord(
            asset_id=asset_input.asset_id,
            risk_score=assessment.final_score,
            raw_score=assessment.raw_score,
            severity=assessment.severity,
            ml_risk_category=ml_risk_res.get("ml_risk_category"),
            ml_confidence=ml_risk_res.get("ml_confidence"),
            ml_risk_score=ml_risk_res.get("ml_risk_score"),
            hndl_risk=hndl_result.get("hndl_risk"),
            hndl_score=hndl_result.get("score"),
            hndl_urgency=hndl_result.get("urgency_tier"),
            pqc_readiness_score=pqc_asset_status.get("readiness_score"),
            pqc_status=pqc_asset_status.get("pqc_status"),
            ai_sensitivity=ml_sens.get("classification"),
            ai_sensitivity_confidence=ml_sens.get("confidence"),
            full_assessment=full_payload,
            created_at=datetime.now(timezone.utc)
        )
        session.add(risk_record)

        session.commit()
    finally:
        if owns_session:
            session.close()
