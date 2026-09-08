"""
explainability.py
Explainable AI module.
"""
from typing import Dict, Any, List

def explain_risk_score(asset_data: Dict[str, Any], risk_assessment: Dict[str, Any], ml_prediction: Dict[str, Any] = None) -> Dict[str, Any]:
    """Provides a human-readable explanation of an asset's risk score."""
    score = risk_assessment.get("risk_score", 0)
    level = risk_assessment.get("risk_level", "Unknown")
    
    alg_raw = asset_data.get("algorithm", "Unknown")
    sens = asset_data.get("sensitivity", "Low")
    
    summary = f"This asset has a {level} quantum risk score of {score}/100 because it uses {alg_raw} to protect {sens} sensitivity data."
    
    risk_factors = []
    positive_factors = []
    
    if risk_assessment.get("is_vulnerable", False):
        risk_factors.append({
            "factor": "Quantum-vulnerable algorithm",
            "impact": "HIGH",
            "direction": "negative",
            "contribution": 40,
            "detail": f"{alg_raw} can be broken by Shor's algorithm on a cryptographically relevant quantum computer."
        })
    else:
        positive_factors.append(f"Uses quantum-safe or symmetric algorithm ({alg_raw}).")
        
    if sens in ["Critical", "High"]:
        risk_factors.append({
            "factor": "Data Sensitivity",
            "impact": "HIGH",
            "direction": "negative",
            "contribution": 30,
            "detail": f"Protects {sens} sensitivity data, which increases the impact of a breach."
        })
    else:
        positive_factors.append(f"Protects lower sensitivity data ({sens}).")
        
    exposure = str(asset_data.get("exposure", "")).lower()
    if "internet" in exposure:
        risk_factors.append({
            "factor": "Exposure Surface",
            "impact": "MEDIUM",
            "direction": "negative",
            "contribution": 20,
            "detail": "Asset is internet-facing, making it highly accessible to attackers."
        })
        
    lt = str(asset_data.get("confidentiality_lifetime_years", ""))
    if "20" in lt or "indefinite" in lt.lower():
        risk_factors.append({
            "factor": "Confidentiality Lifetime",
            "impact": "MEDIUM",
            "direction": "negative",
            "contribution": 10,
            "detail": "Data requires long-term confidentiality, increasing Harvest Now, Decrypt Later (HNDL) risk."
        })
        
    feature_importances = []
    if ml_prediction and ml_prediction.get("model_type") == "RandomForest":
        # Placeholder for actual feature importances if passed
        feature_importances = ml_prediction.get("feature_importances", [])
    else:
        # Deterministic weights based on risk engine
        feature_importances = [
            {"feature": "algorithm_vulnerability", "importance": 0.40},
            {"feature": "data_sensitivity", "importance": 0.30},
            {"feature": "exposure", "importance": 0.20},
            {"feature": "confidentiality_lifetime", "importance": 0.10}
        ]
        
    recommendation_summary = "Prioritize migration based on the provided recommendations."
        
    return {
        "summary": summary,
        "risk_factors": risk_factors,
        "positive_factors": positive_factors,
        "negative_factors": [rf["detail"] for rf in risk_factors],
        "feature_importances": feature_importances,
        "recommendation_summary": recommendation_summary
    }

def explain_hndl_exposure(hndl_result: Dict[str, Any]) -> str:
    """Returns a human-readable HNDL explanation."""
    return hndl_result.get("explanation", "HNDL analysis not available.")
