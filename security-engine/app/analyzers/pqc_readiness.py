"""
pqc_readiness.py
PQC readiness scorer.
"""
from typing import Dict, Any, List

def assess_asset_pqc(asset_data: Dict[str, Any]) -> Dict[str, Any]:
    """Assesses the PQC readiness of a single asset."""
    alg_raw = asset_data.get("algorithm", "Unknown")
    alg_upper = str(alg_raw).upper()
    use_case = asset_data.get("crypto_use_case", "unknown").lower()
    
    status = "NOT_READY"
    readiness_score = 0
    target_algorithm = "Unknown"
    
    if any(x in alg_upper for x in ["ML-KEM", "ML-DSA", "SLH-DSA", "PQC"]):
        status = "READY"
        readiness_score = 100
        target_algorithm = alg_raw
    elif "AES-256" in alg_upper or "SHA-384" in alg_upper or "SHA-512" in alg_upper:
        status = "READY"
        readiness_score = 100
        target_algorithm = alg_raw
    elif "AES-128" in alg_upper:
        status = "PARTIAL"
        readiness_score = 50
        target_algorithm = "AES-256"
    elif "SHA-256" in alg_upper:
        status = "PARTIAL"
        readiness_score = 50
        target_algorithm = "SHA-384/512"
    else:
        # Vulnerable
        if "key_establishment" in use_case or "tls" in alg_upper:
            target_algorithm = "ML-KEM"
        elif "digital_signature" in use_case or "pki" in use_case:
            target_algorithm = "ML-DSA"
            
    migration_priority = "MEDIUM"
    if status == "NOT_READY":
        sens = asset_data.get("sensitivity", "Low")
        if sens in ["Critical", "High"]:
            migration_priority = "HIGH"
            
    return {
        "pqc_status": status,
        "readiness_score": readiness_score,
        "migration_priority": migration_priority,
        "target_algorithm": target_algorithm
    }

def assess_pqc_readiness(assets: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Assesses organization-level PQC readiness based on a list of assets."""
    total = len(assets)
    if total == 0:
        return {
            "pqc_readiness": 0,
            "status": "NOT_STARTED",
            "total_assets": 0,
            "quantum_vulnerable": 0,
            "pqc_ready": 0,
            "hybrid_deployed": 0,
            "gaps": ["No assets tracked."],
            "recommendations": ["Start tracking cryptographic assets."],
            "category_readiness": {}
        }
        
    quantum_vulnerable = 0
    pqc_ready = 0
    hybrid_deployed = 0
    total_score = 0
    
    categories = {
        "key_establishment": {"total": 0, "ready": 0},
        "digital_signature": {"total": 0, "ready": 0},
        "symmetric_encryption": {"total": 0, "ready": 0},
        "hashing": {"total": 0, "ready": 0},
        "pki_certificates": {"total": 0, "ready": 0}
    }
    
    for asset in assets:
        use_case = asset.get("crypto_use_case", "unknown").lower()
        if use_case not in categories:
            categories[use_case] = {"total": 0, "ready": 0}
        categories[use_case]["total"] += 1
        
        assessment = assess_asset_pqc(asset)
        total_score += assessment["readiness_score"]
        
        if assessment["pqc_status"] == "READY":
            pqc_ready += 1
            categories[use_case]["ready"] += 1
        elif assessment["pqc_status"] == "NOT_READY":
            quantum_vulnerable += 1
            
        alg = str(asset.get("algorithm", "")).upper()
        if "HYBRID" in alg or ("TLS" in alg and "PQC" in alg):
            hybrid_deployed += 1
            
    avg_score = int(total_score / total)
    
    if avg_score <= 20:
        status_str = "NOT_STARTED"
    elif avg_score <= 40:
        status_str = "EARLY_STAGE"
    elif avg_score <= 60:
        status_str = "IN_PROGRESS"
    elif avg_score <= 80:
        status_str = "ADVANCED"
    else:
        status_str = "COMPLETE"
        
    category_readiness = {}
    for cat, counts in categories.items():
        if counts["total"] > 0:
            progress = int((counts["ready"] / counts["total"]) * 100)
            if progress < 30:
                cat_status = "critical"
            elif progress < 70:
                cat_status = "high"
            else:
                cat_status = "low"
                
            category_readiness[cat] = {
                "status": cat_status,
                "progress": progress,
                "description": f"{progress}% of {cat} assets are PQC ready."
            }
            
    gaps = []
    recommendations = []
    if quantum_vulnerable > 0:
        gaps.append(f"{quantum_vulnerable} assets are vulnerable to quantum attacks.")
        recommendations.append("Prioritize migration for quantum-vulnerable assets.")
    if hybrid_deployed == 0 and total > 0:
        recommendations.append("Consider deploying hybrid cryptography as a transitional step.")
        
    return {
        "pqc_readiness": avg_score,
        "status": status_str,
        "total_assets": total,
        "quantum_vulnerable": quantum_vulnerable,
        "pqc_ready": pqc_ready,
        "hybrid_deployed": hybrid_deployed,
        "gaps": gaps,
        "recommendations": recommendations,
        "category_readiness": category_readiness
    }
