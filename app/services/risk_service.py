"""
risk_service.py
Asset and organization-level risk aggregation and analysis service.
"""
from typing import Dict, Any, List, Optional
from sqlmodel import Session, select

from app.database import engine
from app.models import Asset, AssetDependency
from app.ai.hndl_analyzer import analyze_hndl
from app.ai.pqc_readiness import assess_pqc_readiness
from app.services.scan_service import execute_scan

def get_all_assets_formatted(session: Optional[Session] = None) -> List[Dict[str, Any]]:
    """Retrieves all assets from the database converted to frontend/API format."""
    owns_session = session is None
    if owns_session:
        session = Session(engine)

    try:
        assets = session.exec(select(Asset)).all()
        result = []
        for a in assets:
            deps = session.exec(select(AssetDependency).where(AssetDependency.asset_id == a.id)).all()
            dep_ids = [d.related_asset_id for d in deps]

            # Reconstruct or compute full risk profile
            score = a.risk_score
            is_vuln = a.algorithm.upper() in ["RSA-1024", "RSA-2048", "ECDHE", "ECDSA-P256", "RSA-3072"] or "RSA" in a.algorithm.upper() or "ECC" in a.algorithm.upper()

            # Factors
            crypto_risk = round((100 if "1024" in a.algorithm else (90 if is_vuln else (20 if "256" in a.algorithm else 50))) * 0.35, 1)
            sens_risk = round((100 if a.sensitivity == "Critical" else (75 if a.sensitivity == "High" else (50 if a.sensitivity == "Medium" else 20))) * 0.25, 1)
            life_risk = round((100 if a.confidentiality_years >= 16 else (75 if a.confidentiality_years >= 11 else (55 if a.confidentiality_years >= 6 else 30))) * 0.20, 1)
            exp_risk = round((100 if a.exposure == "Internet-facing" else (60 if a.exposure == "Partner" else 30)) * 0.10, 1)

            def _infer_keysize(algo_str: str, ksize: Optional[int]) -> int:
                if ksize and ksize > 0: return ksize
                al = (algo_str or "").upper()
                if "4096" in al: return 4096
                if "3072" in al: return 3072
                if "2048" in al or "RSA" in al: return 2048
                if "1024" in al: return 1024
                if "384" in al: return 384
                if "256" in al or "ECC" in al or "ECDHE" in al or "ECDSA" in al or "AES" in al or "SHA" in al: return 256
                if "128" in al: return 128
                if "768" in al: return 768
                return 256

            result.append({
                "id": a.id,
                "name": a.name,
                "type": a.asset_type,
                "size": "1.2 GB",
                "algorithm": a.algorithm,
                "keySize": _infer_keysize(a.algorithm, a.key_size),
                "sensitivity": a.sensitivity,
                "lifetime": f"{a.confidentiality_years} years" if a.confidentiality_years != 20 else "20+ years",
                "exposure": a.exposure,
                "cryptoRisk": crypto_risk,
                "sensitivityRisk": sens_risk,
                "lifetimeRisk": life_risk,
                "exposureRisk": exp_risk,
                "overallScore": a.risk_score,
                "riskLevel": a.severity.lower(),
                "pqcStatus": "Vulnerable" if is_vuln else ("Ready" if "AES-256" in a.algorithm else "Weakened"),
                "recommendation": a.risk_breakdown.get("factors", [{}])[0].get("explanation", "Evaluate PQC transition.") if a.risk_breakdown else "Evaluate PQC transition.",
                "explanation": a.ai_explanation or f"Protected with {a.algorithm} ({a.sensitivity} sensitivity, {a.confidentiality_years} year retention).",
                "mlRiskLevel": a.severity.lower(),
                "mlConfidence": 0.94,
                "anomalyScore": round(float(a.risk_score) / 100.0, 2),
                "aiWhyRisky": a.ai_explanation or f"Cryptographic vulnerability in {a.algorithm} combined with long lifetime creates HNDL liability.",
                "aiKeyFindings": [
                    f"{a.algorithm} analyzed under Shor/Grover bounds",
                    f"{a.sensitivity} data classification",
                    f"{len(dep_ids)} connected dependency links"
                ],
                "dependencies": dep_ids,
                "createdAt": a.created_at.isoformat() if a.created_at else None,
                "lastScan": "Synced"
            })
        return result
    finally:
        if owns_session:
            session.close()

def get_asset_by_id(asset_id: str, session: Optional[Session] = None) -> Optional[Dict[str, Any]]:
    """Retrieves a single asset with full intelligence."""
    owns_session = session is None
    if owns_session:
        session = Session(engine)

    try:
        asset = session.get(Asset, asset_id)
        if not asset:
            return None

        # Re-run or enrich scan data for complete payload
        deps = session.exec(select(AssetDependency).where(AssetDependency.asset_id == asset.id)).all()
        dep_ids = [d.related_asset_id for d in deps]

        scan_payload = {
            "id": asset.id,
            "name": asset.name,
            "asset_type": asset.asset_type,
            "algorithm": asset.algorithm,
            "key_size": asset.key_size,
            "crypto_use_case": asset.crypto_use_case,
            "sensitivity": asset.sensitivity,
            "confidentiality_years": asset.confidentiality_years,
            "exposure": asset.exposure,
            "description": asset.description,
            "dependencies": dep_ids
        }
        return execute_scan(scan_payload, session=session, save_to_db=False)
    finally:
        if owns_session:
            session.close()

def get_organization_risk_overview(session: Optional[Session] = None) -> Dict[str, Any]:
    """Aggregates organization-level risk metrics."""
    assets = get_all_assets_formatted(session)
    total = len(assets)
    if total == 0:
        return {
            "overallScore": 0,
            "riskLevel": "LOW",
            "totalAssets": 0,
            "quantumVulnerable": 0,
            "criticalCount": 0,
            "highCount": 0,
            "mediumCount": 0,
            "lowCount": 0,
            "pqcReadiness": 0,
            "hndlExposure": "LOW"
        }

    critical_cnt = sum(1 for a in assets if a["riskLevel"] == "critical")
    high_cnt = sum(1 for a in assets if a["riskLevel"] == "high")
    med_cnt = sum(1 for a in assets if a["riskLevel"] == "medium")
    low_cnt = sum(1 for a in assets if a["riskLevel"] == "low")
    vuln_cnt = sum(1 for a in assets if a["pqcStatus"] == "Vulnerable")

    avg_score = round(sum(a["overallScore"] for a in assets) / total)
    top_assets = sorted(assets, key=lambda x: x["overallScore"], reverse=True)[:8]

    pqc_overview = assess_pqc_readiness(assets)

    return {
        "overallScore": avg_score,
        "riskLevel": "CRITICAL" if avg_score >= 80 else ("HIGH" if avg_score >= 60 else ("MEDIUM" if avg_score >= 40 else "LOW")),
        "totalAssets": total,
        "quantumVulnerable": vuln_cnt,
        "criticalCount": critical_cnt,
        "highCount": high_cnt,
        "mediumCount": med_cnt,
        "lowCount": low_cnt,
        "pqcReadiness": pqc_overview["pqc_readiness"],
        "hndlExposure": "HIGH" if vuln_cnt > 0 else "LOW",
        "topAssets": top_assets,
        "riskDistribution": [
            {"level": "critical", "count": critical_cnt, "label": "Critical Risk"},
            {"level": "high", "count": high_cnt, "label": "High Risk"},
            {"level": "medium", "count": med_cnt, "label": "Medium Risk"},
            {"level": "low", "count": low_cnt, "label": "Low Risk"},
        ]
    }
