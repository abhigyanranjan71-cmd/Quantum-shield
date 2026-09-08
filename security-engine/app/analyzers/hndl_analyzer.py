"""
hndl_analyzer.py
Harvest Now Decrypt Later risk engine.
"""
from typing import Dict, Any

def analyze_hndl(asset_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analyzes HNDL (Harvest Now, Decrypt Later) risk.
    
    HNDL scoring methodology:
    - Quantum vulnerability of algorithm: 30% weight
    - Data sensitivity: 25% weight
    - Confidentiality lifetime: 25% weight
    - Exposure surface: 15% weight
    - Asset criticality: 5% weight
    """
    
    alg_raw = asset_data.get("algorithm", "Unknown")
    alg_upper = str(alg_raw).upper()
    
    # Map algorithm to quantum vulnerability (0-100)
    vuln_score = 10
    if any(x in alg_upper for x in ["RSA", "ECDHE", "ECDSA", "ECC", "DH"]):
        vuln_score = 100
    elif "AES-128" in alg_upper:
        vuln_score = 40
    elif "AES-256" in alg_upper:
        vuln_score = 15
    elif "SHA" in alg_upper:
        vuln_score = 10
    elif any(x in alg_upper for x in ["ML-KEM", "ML-DSA", "SLH-DSA", "PQC"]):
        vuln_score = 0
        
    # Map sensitivity (0-100)
    sens_raw = asset_data.get("sensitivity", "Low")
    sens_score = 20
    if sens_raw == "Critical":
        sens_score = 100
    elif sens_raw == "High":
        sens_score = 75
    elif sens_raw == "Medium":
        sens_score = 50
        
    # Map lifetime (0-100)
    lt_raw = asset_data.get("confidentiality_lifetime_years", 0)
    lt_score = 10
    if isinstance(lt_raw, str):
        lt_str = lt_raw.lower()
        if "20+" in lt_str or "indefinite" in lt_str:
            lt_score = 100
        elif "10-20" in lt_str:
            lt_score = 80
        elif "5-10" in lt_str:
            lt_score = 55
        elif "1-5" in lt_str:
            lt_score = 30
    else:
        lt_val = float(lt_raw or 0)
        if lt_val >= 20:
            lt_score = 100
        elif lt_val >= 10:
            lt_score = 80
        elif lt_val >= 5:
            lt_score = 55
        elif lt_val >= 1:
            lt_score = 30
            
    # Map exposure (0-100)
    exp_raw = asset_data.get("exposure", "Offline")
    exp_str = str(exp_raw).lower()
    exp_score = 10
    if "internet" in exp_str:
        exp_score = 100
    elif "partner" in exp_str or "cloud" in exp_str:
        exp_score = 65
    elif "internal" in exp_str:
        exp_score = 30

    # Map asset criticality (0-100)
    # Using sensitivity as a proxy for asset criticality if not explicitly provided
    crit_score = sens_score 
        
    # Calculate weighted score
    score_float = (vuln_score * 0.30) + (sens_score * 0.25) + (lt_score * 0.25) + (exp_score * 0.15) + (crit_score * 0.05)
    score = int(round(score_float))
    
    # Risk Tier
    if score >= 80:
        hndl_risk = "CRITICAL"
        urgency_tier = "IMMEDIATE"
    elif score >= 60:
        hndl_risk = "HIGH"
        urgency_tier = "SHORT_TERM"
    elif score >= 40:
        hndl_risk = "MEDIUM"
        urgency_tier = "MEDIUM_TERM"
    else:
        hndl_risk = "LOW"
        urgency_tier = "LONG_TERM"
        
    # Factors
    factors = [
        {"factor": "Algorithm Vulnerability", "impact": "HIGH" if vuln_score > 50 else "LOW", "contribution": int(vuln_score * 0.30)},
        {"factor": "Data Sensitivity", "impact": "HIGH" if sens_score > 50 else "LOW", "contribution": int(sens_score * 0.25)},
        {"factor": "Confidentiality Lifetime", "impact": "HIGH" if lt_score > 50 else "LOW", "contribution": int(lt_score * 0.25)},
        {"factor": "Exposure Surface", "impact": "HIGH" if exp_score > 50 else "LOW", "contribution": int(exp_score * 0.15)}
    ]
    
    explanation = f"This asset faces {hndl_risk} HNDL risk due to its use of {alg_raw}, which is vulnerable to quantum attacks. The data has {sens_raw} sensitivity with a confidentiality lifetime of {lt_raw}."
    
    return {
        "hndl_risk": hndl_risk,
        "score": score,
        "factors": factors,
        "urgency_tier": urgency_tier,
        "explanation": explanation,
        "data_at_risk": f"{sens_raw} sensitivity data"
    }
