"""
test_ai_layer.py
Comprehensive unit and integration tests for the QuantumShield AI/ML intelligence layer.
"""
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.ml.feature_engineering import extract_features, extract_features_array, map_algorithm_to_family
from app.ml.sensitivity_classifier import SensitivityClassifier
from app.analyzers.hndl_analyzer import analyze_hndl
from app.analyzers.pqc_readiness import assess_asset_pqc, assess_pqc_readiness
from app.analyzers.recommendation_engine import generate_recommendations
from app.explainability.explain_service import explain_risk_score, explain_hndl_exposure
from app.ml.risk_predictor import RiskPredictor

client = TestClient(app)

# ---------------------------------------------------------------------------
# 1. Feature Engineering Tests
# ---------------------------------------------------------------------------

def test_feature_extraction_mapping():
    asset = {
        "algorithm": "RSA-2048",
        "sensitivity": "Critical",
        "exposure": "Internet-facing",
        "crypto_use_case": "key_establishment",
        "key_size": 2048,
        "confidentiality_years": 20,
        "dependencies": ["A02", "A03", "A04"]
    }
    feats = extract_features(asset)
    assert feats["algorithm_family"] == 0.0  # RSA
    assert feats["sensitivity"] == 4.0      # Critical
    assert feats["is_quantum_vulnerable"] == 1.0
    assert feats["is_internet_facing"] == 1.0
    assert feats["has_pqc_algorithm"] == 0.0
    assert pytest.approx(feats["key_size_normalized"], 0.01) == 0.5
    assert pytest.approx(feats["confidentiality_years_normalized"], 0.01) == 0.8
    assert pytest.approx(feats["dependency_count_normalized"], 0.01) == 0.3

def test_pqc_algorithm_feature_mapping():
    assert map_algorithm_to_family("ML-KEM-768") == "PQC"
    assert map_algorithm_to_family("ML-DSA-65") == "PQC"
    assert map_algorithm_to_family("SLH-DSA-128") == "PQC"
    assert map_algorithm_to_family("AES-256") == "AES"
    assert map_algorithm_to_family("ECDSA-P256") == "ECDSA"

# ---------------------------------------------------------------------------
# 2. Sensitivity Classifier Tests
# ---------------------------------------------------------------------------

def test_sensitivity_classifier_predict():
    classifier = SensitivityClassifier()
    res = classifier.predict({
        "algorithm": "RSA-2048",
        "exposure": "Internet-facing",
        "confidentiality_lifetime_years": 20,
        "crypto_use_case": "key_establishment"
    })
    assert "classification" in res
    assert "confidence" in res
    assert res["classification"] in ["Critical", "High", "Medium", "Low"]
    assert 0.0 <= res["confidence"] <= 1.0

def test_sensitivity_fallback():
    classifier = SensitivityClassifier(model_path="nonexistent_path.joblib")
    res = classifier._rule_based_fallback({
        "algorithm": "RSA-4096",
        "exposure": "Internet-facing",
        "confidentiality_lifetime_years": 20
    })
    assert res["classification"] == "Critical"
    assert "Rule-based" in res["reason"]

# ---------------------------------------------------------------------------
# 3. HNDL Analyzer Tests
# ---------------------------------------------------------------------------

def test_hndl_analyzer_critical_exposure():
    res = analyze_hndl({
        "algorithm": "RSA-2048",
        "sensitivity": "Critical",
        "confidentiality_lifetime_years": 20,
        "exposure": "Internet-facing"
    })
    assert res["hndl_risk"] == "CRITICAL"
    assert res["urgency_tier"] == "IMMEDIATE"
    assert res["score"] >= 80
    assert len(res["factors"]) == 4

def test_hndl_analyzer_low_exposure():
    res = analyze_hndl({
        "algorithm": "AES-256",
        "sensitivity": "Low",
        "confidentiality_lifetime_years": 1,
        "exposure": "Internal"
    })
    assert res["hndl_risk"] in ["LOW", "MEDIUM"]
    assert res["urgency_tier"] in ["LONG_TERM", "MEDIUM_TERM"]
    assert res["score"] < 45

# ---------------------------------------------------------------------------
# 4. PQC Readiness Tests
# ---------------------------------------------------------------------------

def test_pqc_asset_readiness_status():
    pqc_asset = assess_asset_pqc({"algorithm": "ML-KEM-768", "crypto_use_case": "key_establishment"})
    assert pqc_asset["pqc_status"] == "READY"
    assert pqc_asset["readiness_score"] == 100

    aes_asset = assess_asset_pqc({"algorithm": "AES-256", "crypto_use_case": "symmetric_encryption"})
    assert aes_asset["pqc_status"] == "READY"

    rsa_asset = assess_asset_pqc({"algorithm": "RSA-2048", "crypto_use_case": "key_establishment"})
    assert rsa_asset["pqc_status"] == "NOT_READY"
    assert rsa_asset["target_algorithm"] == "ML-KEM"

def test_pqc_org_readiness():
    assets = [
        {"algorithm": "ML-KEM", "crypto_use_case": "key_establishment", "sensitivity": "High"},
        {"algorithm": "AES-256", "crypto_use_case": "symmetric_encryption", "sensitivity": "Medium"},
        {"algorithm": "RSA-2048", "crypto_use_case": "key_establishment", "sensitivity": "Critical"}
    ]
    res = assess_pqc_readiness(assets)
    assert res["total_assets"] == 3
    assert res["quantum_vulnerable"] == 1
    assert res["pqc_ready"] == 2
    assert res["pqc_readiness"] >= 60

# ---------------------------------------------------------------------------
# 5. Recommendation Engine Tests
# ---------------------------------------------------------------------------

def test_dynamic_recommendations():
    # Critical RSA asset
    rsa_recs = generate_recommendations(
        asset_data={"algorithm": "RSA-2048", "sensitivity": "Critical", "confidentiality_lifetime_years": 20, "exposure": "Internet-facing"},
        risk_assessment={"risk_score": 94, "risk_level": "Critical"},
        hndl_result={"hndl_risk": "CRITICAL"},
        pqc_status={"pqc_status": "NOT_READY", "target_algorithm": "ML-KEM"}
    )
    categories = [r["category"] for r in rsa_recs]
    assert "Data Leakage Prevention" in categories or "Algorithm Migration" in categories
    assert "Hybrid Cryptography" in categories

    # Low AES-128 asset
    aes_recs = generate_recommendations(
        asset_data={"algorithm": "AES-128", "sensitivity": "Low", "confidentiality_lifetime_years": 2, "exposure": "Internal"},
        risk_assessment={"risk_score": 33, "risk_level": "Low"},
        hndl_result={"hndl_risk": "LOW"},
        pqc_status={"pqc_status": "PARTIAL", "target_algorithm": "AES-256"}
    )
    aes_titles = [r["title"] for r in aes_recs]
    assert any("AES-256" in t for t in aes_titles)

# ---------------------------------------------------------------------------
# 6. Explainability Tests
# ---------------------------------------------------------------------------

def test_explain_risk_score():
    explanation = explain_risk_score(
        asset_data={"algorithm": "RSA-2048", "sensitivity": "Critical", "exposure": "Internet-facing", "confidentiality_lifetime_years": 20},
        risk_assessment={"risk_score": 94, "risk_level": "Critical", "is_vulnerable": True}
    )
    assert "Critical" in explanation["summary"]
    assert "94" in explanation["summary"]
    assert len(explanation["risk_factors"]) >= 3
    assert len(explanation["feature_importances"]) > 0

# ---------------------------------------------------------------------------
# 7. ML Risk Predictor Tests
# ---------------------------------------------------------------------------

def test_ml_risk_predictor_inference():
    predictor = RiskPredictor()
    pred = predictor.predict({
        "algorithm": "RSA-2048",
        "sensitivity": "Critical",
        "exposure": "Internet-facing",
        "confidentiality_years": 20,
        "crypto_use_case": "key_establishment"
    })
    assert "ml_risk_category" in pred
    assert "ml_confidence" in pred
    assert 0.0 <= pred["ml_confidence"] <= 1.0
    assert pred["is_demo_model"] is True

# ---------------------------------------------------------------------------
# 8. API Integration Tests
# ---------------------------------------------------------------------------

def test_api_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert "models_loaded" in data

def test_api_analyze_asset_workflow():
    payload = {
        "asset_id": "TEST-01",
        "name": "Integration Test API",
        "asset_type": "API Gateway",
        "algorithm": "RSA-2048",
        "key_size": 2048,
        "crypto_use_case": "key_establishment",
        "sensitivity": "Critical",
        "confidentiality_years": 20,
        "exposure": "Internet-facing",
        "dependencies": ["DEP-1", "DEP-2", "DEP-3", "DEP-4"],
        "description": "Integration test endpoint."
    }
    res = client.post("/analyze/asset", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["risk_assessment"]["risk_score"] == 94
    assert data["risk_assessment"]["severity"] == "Critical"
    assert "hndl_analysis" in data
    assert "pqc_readiness" in data
    assert "recommendations" in data
    assert len(data["recommendations"]) > 0

def test_api_bulk_pqc_readiness():
    payload = {
        "assets": [
            {"algorithm": "RSA-2048", "crypto_use_case": "key_establishment", "sensitivity": "Critical"},
            {"algorithm": "ML-KEM-768", "crypto_use_case": "key_establishment", "sensitivity": "High"},
        ]
    }
    res = client.post("/analyze/pqc-readiness", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "pqc_readiness" in data
    assert "status" in data
    assert data["total_assets"] == 2
