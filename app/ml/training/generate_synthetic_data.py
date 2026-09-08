import os
import random
import numpy as np
import pandas as pd
from app.risk_engine import AssetInput, compute_risk_score

def generate_training_data(n_samples: int = 300) -> pd.DataFrame:
    """
    Generate realistic synthetic training data for ML models.
    """
    np.random.seed(42)
    random.seed(42)

    algorithms = [
        "RSA-2048", "RSA-1024", "ECDHE", "ECDSA-P256", 
        "AES-256", "AES-128", "SHA-256", "RSA-3072", 
        "ML-KEM", "Unknown"
    ]
    alg_probs = [0.25, 0.05, 0.15, 0.15, 0.15, 0.08, 0.07, 0.05, 0.03, 0.02]

    sensitivities = ["Critical", "High", "Medium", "Low"]
    sens_probs = [0.20, 0.30, 0.30, 0.20]

    exposures = ["Internet-facing", "Partner", "Internal"]
    exp_probs = [0.30, 0.25, 0.45]

    asset_types = [
        "database", "API", "web application", "service", 
        "file storage", "certificate", "cloud_storage", 
        "email_server", "vpn_gateway", "payment_system"
    ]

    data_categories = [
        "Financial data", "PII", "Authentication", "Operational", 
        "Public", "Healthcare", "IP", "Government"
    ]

    crypto_use_cases = [
        "key_establishment", "digital_signature", 
        "symmetric_encryption", "hashing", "unknown"
    ]
    
    # helper for key size based on alg
    def get_key_size(alg):
        if "RSA" in alg:
            return int(alg.split("-")[1]) if "-" in alg else 2048
        elif "256" in alg:
            return 256
        elif "128" in alg:
            return 128
        return 0
    
    data = []
    for i in range(n_samples):
        alg = np.random.choice(algorithms, p=alg_probs)
        sens = np.random.choice(sensitivities, p=sens_probs)
        exp = np.random.choice(exposures, p=exp_probs)
        atype = random.choice(asset_types)
        dcat = random.choice(data_categories)
        use_case = random.choice(crypto_use_cases)
        ksize = get_key_size(alg)
        
        conf_years = int(np.random.randint(1, 26))
        dep_count = int(np.random.randint(0, 10))
        
        asset_id = f"SYN-{i:04d}"
        asset_name = f"{atype.replace(' ', '_')}_{i:03d}"
        desc = f"A {sens.lower()} sensitivity {atype} for {dcat.lower()}."

        # Compute deterministic risk score using existing locked risk_engine
        deps = [f"DEP-{j}" for j in range(dep_count)]
        asset_input = AssetInput(
            asset_id=asset_id,
            algorithm=alg,
            crypto_use_case=use_case,
            sensitivity=sens,
            confidentiality_years=conf_years,
            exposure=exp,
            dependencies=deps,
            key_size=ksize if ksize > 0 else None,
            description=desc
        )
        score_result = compute_risk_score(asset_input)
        risk_score = score_result.final_score
        severity = score_result.severity

        data.append({
            "asset_id": asset_id,
            "asset_name": asset_name,
            "asset_type": atype,
            "algorithm": alg,
            "key_size": ksize,
            "crypto_use_case": use_case,
            "sensitivity": sens,
            "confidentiality_years": conf_years,
            "exposure": exp,
            "description": desc,
            "data_category": dcat,
            "dependency_count": dep_count,
            "risk_score": risk_score,
            "severity": severity,
            "sensitivity_label": sens
        })

    df = pd.DataFrame(data)
    
    out_dir = os.path.dirname(__file__)
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    df.to_csv(os.path.join(out_dir, "synthetic_training_data.csv"), index=False)
    
    return df

if __name__ == "__main__":
    print("Generating synthetic data...")
    df = generate_training_data()
    print(f"Generated {len(df)} samples. Saved to synthetic_training_data.csv")
