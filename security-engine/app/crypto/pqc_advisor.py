"""
pqc_advisor.py

Curated, rule-based PQC Migration Advisor. No LLM call in this module —
Gemini is never asked to invent migration guidance; it only narrates
what this curated knowledge base already decided (per architecture rule:
"Gemini must not ... replace the curated PQC knowledge base").

Recommendations always use "evaluate," "test," or "plan" language, never
claim instant production migration, and never present ML-KEM as a
signature replacement or ML-DSA as a key-establishment replacement.
"""

from __future__ import annotations

from dataclasses import dataclass

try:
    from app.crypto.risk_engine import AssetInput, RiskAssessment, CRYPTO_USE_CASES
except ImportError:
    from .risk_engine import AssetInput, RiskAssessment, CRYPTO_USE_CASES


@dataclass
class PQCRecommendation:
    asset_id: str
    crypto_use_case: str
    migration_priority: str  # mirrors RiskAssessment.severity
    recommended_direction: str
    rationale: str
    immediate_next_steps: list[str]
    caution_note: str
    dependency_impact: str


PQC_KNOWLEDGE_BASE = {
    "key_establishment": {
        "direction": "Evaluate ML-KEM (NIST-standardized post-quantum key establishment).",
        "rationale": (
            "This asset uses {algorithm} for key establishment, which relies on "
            "mathematical assumptions that a sufficiently capable quantum computer "
            "could break using Shor's algorithm. Data protected today by this "
            "key-establishment method can be harvested now and decrypted later."
        ),
        "next_steps": [
            "Inventory all dependencies and services relying on this key-establishment method.",
            "Identify applications and libraries currently using {algorithm}.",
            "Test ML-KEM interoperability in a non-production environment.",
            "Plan a phased rollout alongside the existing algorithm.",
            "Maintain crypto-agility so the algorithm can be swapped without a full redesign.",
        ],
        "caution": (
            "ML-KEM addresses key establishment only — it does not replace digital "
            "signature schemes. Do not apply this recommendation to signing or "
            "authentication use cases."
        ),
    },
    "digital_signature": {
        "direction": "Evaluate ML-DSA; consider SLH-DSA where appropriate.",
        "rationale": (
            "This asset uses {algorithm} for digital signatures, which is vulnerable "
            "to Shor's algorithm on a sufficiently capable quantum computer. Signed "
            "artifacts, certificates, or trust chains issued under this scheme could "
            "eventually be forged."
        ),
        "next_steps": [
            "Identify certificates, signing services, and document workflows that depend on this algorithm.",
            "Test signature compatibility with ML-DSA in a non-production environment.",
            "Plan certificate and trust-chain changes, including any CA/PKI dependencies.",
            "Retain a rollback strategy during evaluation.",
        ],
        "caution": (
            "ML-DSA addresses digital signatures only — it does not replace key "
            "establishment schemes such as ML-KEM. Do not apply this recommendation "
            "to key-exchange use cases."
        ),
    },
    "symmetric_encryption": {
        "direction": "Review key strength and key management; maintain crypto-agility.",
        "rationale": (
            "This asset uses {algorithm} for symmetric encryption. Grover's algorithm "
            "offers at most a quadratic speed-up against symmetric ciphers, so "
            "AES-256 retains a substantial effective security margin against a "
            "quantum adversary. This carries lower immediate migration urgency than "
            "quantum-vulnerable public-key cryptography, but key management practices "
            "should still be reviewed."
        ),
        "next_steps": [
            "Confirm key length is 256-bit or greater for any newly provisioned systems.",
            "Review key management, rotation, and storage practices.",
            "Maintain crypto-agility in case symmetric standards evolve.",
        ],
        "caution": (
            "Do not describe AES-256 as 'quantum-proof.' It carries lower urgency "
            "than vulnerable public-key cryptography — not zero risk."
        ),
    },
    "hashing": {
        "direction": "Review hash function strength; confirm no legacy weak hashes remain.",
        "rationale": (
            "This asset's declared use case is hashing. Cryptographic hash functions "
            "are not a direct Shor's-algorithm target the way public-key key "
            "establishment or signatures are, and are only modestly affected by "
            "Grover's algorithm. This is not a primary PQC migration target."
        ),
        "next_steps": [
            "Confirm the hash function in use is a modern standard (e.g. SHA-256 or SHA-3 family).",
            "Check for any remaining legacy weak hash usage (e.g. MD5, SHA-1) and remediate separately from PQC planning.",
            "Maintain crypto-agility for future standards evolution.",
        ],
        "caution": (
            "Hashing is out of scope for ML-KEM/ML-DSA migration guidance. Do not "
            "apply key-establishment or signature recommendations to hash-only use cases."
        ),
    },
    "unknown": {
        "direction": "Insufficient information for a targeted PQC recommendation.",
        "rationale": (
            "This asset's cryptographic use case is not declared or not recognized. "
            "A specific ML-KEM or ML-DSA evaluation cannot be targeted without "
            "knowing whether the algorithm is used for key establishment, "
            "signatures, or another purpose."
        ),
        "next_steps": [
            "Manually review this asset to determine its actual cryptographic use case.",
            "Update the asset record with a recognized crypto_use_case value.",
            "Re-run the risk and PQC assessment once the use case is confirmed.",
        ],
        "caution": (
            "Do not assume a use case. Guidance here is limited to a general "
            "crypto-agility caution until the use case is confirmed."
        ),
    },
}


def recommend_pqc_migration(asset: AssetInput, assessment: RiskAssessment) -> PQCRecommendation:
    """
    Deterministic, curated PQC guidance for one asset. Takes the already-computed
    RiskAssessment only to source `migration_priority` (= severity) — this
    function never recomputes or overrides the numeric score.
    """
    use_case = asset.crypto_use_case if asset.crypto_use_case in PQC_KNOWLEDGE_BASE else "unknown"
    if asset.crypto_use_case not in CRYPTO_USE_CASES:
        raise ValueError(
            f"Unknown crypto_use_case: {asset.crypto_use_case!r}. Must be one of {CRYPTO_USE_CASES}"
        )

    kb_entry = PQC_KNOWLEDGE_BASE[use_case]
    algorithm_label = asset.algorithm.strip() if asset.algorithm else "an unspecified algorithm"

    if asset.dependencies:
        dependency_impact = (
            f"{len(asset.dependencies)} declared connected system(s) would be affected "
            f"if this migration is delayed: {', '.join(asset.dependencies)}."
        )
    else:
        dependency_impact = "No declared connected systems; migration impact is isolated to this asset."

    return PQCRecommendation(
        asset_id=asset.asset_id,
        crypto_use_case=use_case,
        migration_priority=assessment.severity,
        recommended_direction=kb_entry["direction"],
        rationale=kb_entry["rationale"].format(algorithm=algorithm_label),
        immediate_next_steps=[step.format(algorithm=algorithm_label) for step in kb_entry["next_steps"]],
        caution_note=kb_entry["caution"],
        dependency_impact=dependency_impact,
    )
