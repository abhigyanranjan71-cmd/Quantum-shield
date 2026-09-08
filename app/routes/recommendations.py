"""
routes/recommendations.py
Cryptographic and PQC recommendation endpoints.
"""
from typing import Optional
from fastapi import APIRouter, Depends
from sqlmodel import Session

from app.database import get_session
from app.services.risk_service import get_all_assets_formatted, get_asset_by_id

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])

@router.get("")
def list_recommendations(assetId: Optional[str] = None, session: Session = Depends(get_session)):
    if assetId:
        asset = get_asset_by_id(assetId, session)
        if asset:
            return {"success": True, "data": asset.get("recommendations", [])}
        return {"success": True, "data": []}

    # Consolidated organization-wide recommendations
    assets = get_all_assets_formatted(session)
    recs = [
        {
            "id": "rec-1",
            "currentAlgorithm": "RSA-2048",
            "riskLevel": "critical",
            "priority": "Immediate",
            "recommendedDirection": "Migrate to ML-KEM (Kyber / FIPS 203) for Key Encapsulation",
            "category": "Key Establishment",
            "details": "RSA-2048 is vulnerable to Harvest Now, Decrypt Later attacks via Shor's algorithm. Deploy hybrid X25519 + ML-KEM-768 for TLS session key exchange during the transition."
        },
        {
            "id": "rec-2",
            "currentAlgorithm": "ECC (ECDSA P-256)",
            "riskLevel": "critical",
            "priority": "Immediate",
            "recommendedDirection": "Migrate to ML-DSA (Dilithium / FIPS 204) for Digital Signatures",
            "category": "Digital Signatures",
            "details": "Elliptic curve discrete logarithm assumption fails completely against CRQC. Replace token and identity certificate signing with ML-DSA-65."
        },
        {
            "id": "rec-3",
            "currentAlgorithm": "AES-128",
            "riskLevel": "medium",
            "priority": "Moderate",
            "recommendedDirection": "Upgrade key length from AES-128 to AES-256-GCM",
            "category": "Symmetric Encryption",
            "details": "Grover's algorithm reduces effective security of AES-128 to 64 bits. Upgrading to AES-256 restores a 128-bit quantum security margin."
        },
        {
            "id": "rec-4",
            "currentAlgorithm": "RSA-3072",
            "riskLevel": "high",
            "priority": "High",
            "recommendedDirection": "Migrate to ML-DSA or SLH-DSA (SPHINCS+ / FIPS 205)",
            "category": "Digital Signatures",
            "details": "RSA-3072 requires only modest additional quantum qubits to factor compared to RSA-2048. Plan stateful hash-based or lattice-based signature replacement."
        },
        {
            "id": "rec-5",
            "currentAlgorithm": "Unknown",
            "riskLevel": "high",
            "priority": "High",
            "recommendedDirection": "Conduct Automated Cryptographic Discovery (CBOM Audit)",
            "category": "Discovery",
            "details": "Unidentified cryptographic implementations represent enterprise blind spots. Deploy automated scanners across codebases, TLS endpoints, and dependencies."
        },
        {
            "id": "rec-6",
            "currentAlgorithm": "SHA-256",
            "riskLevel": "low",
            "priority": "Low",
            "recommendedDirection": "Maintain SHA-256; review SHA-384/512 for future-proofing",
            "category": "Hashing",
            "details": "Cryptographic hash functions are not Shor targets and possess robust pre-image and collision resistance against quantum attacks."
        }
    ]
    return {"success": True, "data": recs}
