"""
feature_engineering.py
Centralized feature extraction for ML models.
"""
from typing import Dict, List, Any

# Map algorithms to families
ALGORITHM_FAMILY_MAP = {
    "RSA": 0,
    "ECDHE": 1,
    "ECDSA": 2,
    "AES": 3,
    "SHA": 4,
    "PQC": 5,
    "Unknown": 6
}

SENSITIVITY_MAP = {
    "Critical": 4,
    "High": 3,
    "Medium": 2,
    "Low": 1
}

EXPOSURE_MAP = {
    "Internet-facing": 3,
    "Internet": 3,
    "Partner": 2,
    "Cloud": 2,
    "Internal": 1,
    "Offline": 0
}

CRYPTO_USE_CASE_MAP = {
    "key_establishment": 0,
    "digital_signature": 1,
    "symmetric_encryption": 2,
    "hashing": 3,
    "unknown": 4
}

FEATURE_NAMES = [
    "algorithm_family",
    "sensitivity",
    "exposure",
    "crypto_use_case",
    "is_quantum_vulnerable",
    "is_internet_facing",
    "has_pqc_algorithm",
    "key_size_normalized",
    "confidentiality_years_normalized",
    "dependency_count_normalized"
]

def map_algorithm_to_family(algorithm: str) -> str:
    alg_upper = str(algorithm).upper()
    if "RSA" in alg_upper:
        return "RSA"
    elif "ECDHE" in alg_upper:
        return "ECDHE"
    elif "ECDSA" in alg_upper or "ECC" in alg_upper:
        return "ECDSA"
    elif "AES" in alg_upper:
        return "AES"
    elif "SHA" in alg_upper:
        return "SHA"
    elif "ML-KEM" in alg_upper or "ML-DSA" in alg_upper or "SLH-DSA" in alg_upper:
        return "PQC"
    return "Unknown"

def is_vulnerable(alg_family: str) -> bool:
    return alg_family in ["RSA", "ECDHE", "ECDSA", "DH"]

def extract_features(asset_data: Dict[str, Any]) -> Dict[str, float]:
    """Takes an asset dict and returns a flat feature dict."""
    alg_raw = asset_data.get("algorithm", "Unknown")
    alg_family = map_algorithm_to_family(alg_raw)
    
    sens_raw = asset_data.get("sensitivity", "Low")
    if isinstance(sens_raw, str):
        sens_raw = sens_raw.capitalize()
    
    exp_raw = asset_data.get("exposure", "Internal")
    if isinstance(exp_raw, str):
        if "internet" in exp_raw.lower():
            exp_raw = "Internet-facing"
        elif "cloud" in exp_raw.lower() or "partner" in exp_raw.lower():
            exp_raw = "Partner"
        elif "offline" in exp_raw.lower():
            exp_raw = "Offline"
        else:
            exp_raw = "Internal"
            
    use_case_raw = asset_data.get("crypto_use_case", "unknown")
    
    alg_val = ALGORITHM_FAMILY_MAP.get(alg_family, 6)
    sens_val = SENSITIVITY_MAP.get(sens_raw, 1)
    exp_val = EXPOSURE_MAP.get(exp_raw, 1)
    use_case_val = CRYPTO_USE_CASE_MAP.get(str(use_case_raw).lower(), 4)
    
    is_quantum_vuln = 1.0 if is_vulnerable(alg_family) else 0.0
    is_internet_facing = 1.0 if exp_val == 3 else 0.0
    has_pqc = 1.0 if alg_family == "PQC" else 0.0
    
    key_size = float(asset_data.get("key_size", 0) or asset_data.get("keySize", 0) or 0)
    key_size_norm = min(key_size / 4096.0, 1.0)
    
    # Check confidentiality_years / confidentiality_lifetime_years / lifetime
    conf_years_raw = asset_data.get("confidentiality_years")
    if conf_years_raw is None:
        conf_years_raw = asset_data.get("confidentiality_lifetime_years")
    if conf_years_raw is None:
        conf_years_raw = asset_data.get("lifetime", 0)
        
    if isinstance(conf_years_raw, str):
        if "20+" in conf_years_raw or "indefinite" in conf_years_raw.lower():
            conf_years = 25.0
        elif "10-20" in conf_years_raw:
            conf_years = 15.0
        elif "5-10" in conf_years_raw:
            conf_years = 7.5
        elif "1-5" in conf_years_raw:
            conf_years = 3.0
        else:
            conf_years = 0.5
    else:
        conf_years = float(conf_years_raw or 0)
        
    conf_years_norm = min(conf_years / 25.0, 1.0)
    
    # Check dependencies or dependency_count
    deps = asset_data.get("dependencies")
    if isinstance(deps, list):
        dep_count = float(len(deps))
    else:
        dep_count = float(asset_data.get("dependency_count", 0) or 0)
        
    dep_count_norm = min(dep_count / 10.0, 1.0)
    
    return {
        "algorithm_family": float(alg_val),
        "sensitivity": float(sens_val),
        "exposure": float(exp_val),
        "crypto_use_case": float(use_case_val),
        "is_quantum_vulnerable": is_quantum_vuln,
        "is_internet_facing": is_internet_facing,
        "has_pqc_algorithm": has_pqc,
        "key_size_normalized": key_size_norm,
        "confidentiality_years_normalized": conf_years_norm,
        "dependency_count_normalized": dep_count_norm
    }

def extract_features_array(asset_data: Dict[str, Any]) -> List[float]:
    """Returns features as a flat numeric array for sklearn."""
    feat_dict = extract_features(asset_data)
    return [feat_dict[name] for name in FEATURE_NAMES]
