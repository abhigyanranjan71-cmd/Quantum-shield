"""
risk_engine.py

Deterministic Quantum Migration Risk Score engine for QuantumShield.

Implements risk_scoring_spec.md v1.1 exactly. No score value is ever
hardcoded in this module — every number a caller sees is derived at
call time from the lookup tables and formula defined below, which are
a direct transcription of the locked spec.

This module has NO dependency on FastAPI, a database, or Gemini. It is
pure, deterministic, and safe to unit test in isolation.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field, asdict
from typing import Optional


# ---------------------------------------------------------------------------
# 1. Standard vocabulary (spec Section 1)
# ---------------------------------------------------------------------------

SENSITIVITY_LEVELS = ("Critical", "High", "Medium", "Low")
SEVERITY_LEVELS = ("Critical", "High", "Medium", "Low")
EXPOSURE_LEVELS = ("Internet-facing", "Partner", "Internal")
CRYPTO_USE_CASES = (
    "key_establishment",
    "digital_signature",
    "symmetric_encryption",
    "hashing",
    "unknown",
)


# ---------------------------------------------------------------------------
# 2. Weighted factors and lookup tables (spec Section 2)
# ---------------------------------------------------------------------------

WEIGHTS = {
    "crypto": 0.35,
    "sensitivity": 0.25,
    "lifetime": 0.20,
    "exposure": 0.10,
    "blast_radius": 0.10,
}

CRYPTO_VULNERABILITY_TABLE = {
    "RSA-1024": 100,
    "ECDHE": 90,
    "RSA-2048": 90,
    "ECDSA-P256": 85,
    "AES-256": 20,
}

CRYPTO_FALLBACK_BY_USE_CASE = {
    "key_establishment": 70,
    "digital_signature": 65,
    "symmetric_encryption": 35,
    "hashing": 30,
    "unknown": 50,
}

SENSITIVITY_TABLE = {
    "Critical": 100,
    "High": 75,
    "Medium": 50,
    "Low": 20,
}

LIFETIME_BUCKETS = (
    (2, 10),
    (5, 30),
    (10, 55),
    (15, 75),
    (20, 100),
)
LIFETIME_CAP_VALUE = 100  # 21+ years

EXPOSURE_TABLE = {
    "Internet-facing": 100,
    "Partner": 60,
    "Internal": 30,
}

BLAST_RADIUS_BUCKETS = (
    (0, 0),
    (2, 40),
    (4, 75),
)
BLAST_RADIUS_CAP_VALUE = 100  # 5+ connections

SEVERITY_BANDS = (
    (39, "Low"),
    (59, "Medium"),
    (79, "High"),
    (100, "Critical"),
)

KNOWN_PREFIXES = ("TLS-", "SSL-")

BARE_FAMILY_NAMES = {"RSA", "ECDSA", "ECDHE", "AES", "ECC"}


# ---------------------------------------------------------------------------
# 3. Algorithm normalization (spec Section 3, v1.1 — case-insensitive)
# ---------------------------------------------------------------------------

def normalize_algorithm(raw_algorithm: Optional[str]) -> tuple[str, bool]:
    """
    Normalize a raw algorithm string for lookup purposes only.

    Case-insensitive throughout:
      1. Trim whitespace.
      2. Upper-case for matching (the caller's original raw string is never
         touched here and must be preserved separately for display).
      3. Strip a known transport prefix (TLS-, SSL-) if present, matched
         case-insensitively.
      4. Exact match (case-insensitive) against the canonical alias table.

    Returns (normalized, recognized):
      - normalized: canonical upper-case form (e.g. "RSA-2048") if recognized;
        otherwise the trimmed/prefix-stripped/upper-cased working string,
        returned only so callers can build a "not recognized" message.
      - recognized: True if the normalized form is a key in
        CRYPTO_VULNERABILITY_TABLE, False otherwise.
    """
    if not raw_algorithm:
        return "", False

    working = raw_algorithm.strip().upper()

    for prefix in KNOWN_PREFIXES:
        if working.startswith(prefix):
            working = working[len(prefix):].strip()
            break  # only one wrapper prefix is expected

    if working in CRYPTO_VULNERABILITY_TABLE:
        return working, True

    return working, False


# ---------------------------------------------------------------------------
# Factor lookup helpers
# ---------------------------------------------------------------------------

def sensitivity_factor(sensitivity: str) -> int:
    if sensitivity not in SENSITIVITY_TABLE:
        raise ValueError(
            f"Unknown sensitivity value: {sensitivity!r}. Must be one of {SENSITIVITY_LEVELS}"
        )
    return SENSITIVITY_TABLE[sensitivity]


def exposure_factor(exposure: str) -> int:
    if exposure not in EXPOSURE_TABLE:
        raise ValueError(
            f"Unknown exposure value: {exposure!r}. Must be one of {EXPOSURE_LEVELS}"
        )
    return EXPOSURE_TABLE[exposure]


def lifetime_factor(years: int) -> int:
    if years < 0:
        raise ValueError("confidentiality_years must be non-negative")
    for max_years, value in LIFETIME_BUCKETS:
        if years <= max_years:
            return value
    return LIFETIME_CAP_VALUE


def blast_radius_factor(dependency_count: int) -> int:
    if dependency_count < 0:
        raise ValueError("dependency_count must be non-negative")
    for max_count, value in BLAST_RADIUS_BUCKETS:
        if dependency_count <= max_count:
            return value
    return BLAST_RADIUS_CAP_VALUE


def _is_bare_family_name(normalized_unrecognized: str) -> bool:
    return normalized_unrecognized in BARE_FAMILY_NAMES


def crypto_vulnerability_factor(
    raw_algorithm: str, crypto_use_case: str, key_size: Optional[int]
) -> tuple[int, str, bool, Optional[str]]:
    """
    Returns (value, normalized_algorithm, recognized, limitation_note).
    limitation_note is None when the algorithm was recognized.
    """
    normalized, recognized = normalize_algorithm(raw_algorithm)

    if recognized:
        return CRYPTO_VULNERABILITY_TABLE[normalized], normalized, True, None

    if crypto_use_case not in CRYPTO_FALLBACK_BY_USE_CASE:
        raise ValueError(
            f"Unknown crypto_use_case: {crypto_use_case!r}. Must be one of {CRYPTO_USE_CASES}"
        )

    value = CRYPTO_FALLBACK_BY_USE_CASE[crypto_use_case]
    raw_display = raw_algorithm.strip() if raw_algorithm else "(none provided)"

    if key_size is None and _is_bare_family_name(normalized):
        note = (
            f"Declared algorithm '{raw_display}' has no key size and does not match a "
            f"recognized canonical form — key size unknown, scored conservatively "
            f"from declared use case ('{crypto_use_case}')."
        )
    else:
        note = (
            f"Declared algorithm '{raw_display}' not recognized — scored "
            f"conservatively from declared use case ('{crypto_use_case}')."
        )

    return value, normalized, False, note


def round_half_up(x: float) -> int:
    """Arithmetic rounding, away from zero. Deliberately NOT Python's round()."""
    return int(math.floor(x + 0.5))


def severity_for_score(score: int) -> str:
    for max_score, label in SEVERITY_BANDS:
        if score <= max_score:
            return label
    return "Critical"  # defensive; unreachable given [0,100] clamp


# ---------------------------------------------------------------------------
# Input / output data shapes
# ---------------------------------------------------------------------------

@dataclass
class AssetInput:
    asset_id: str
    algorithm: str
    crypto_use_case: str
    sensitivity: str
    confidentiality_years: int
    exposure: str
    dependencies: list[str] = field(default_factory=list)
    key_size: Optional[int] = None
    description: Optional[str] = None


@dataclass
class FactorEvidence:
    name: str
    weight: float
    raw_input: str
    normalized_input: str
    value: int
    weighted_contribution: float
    explanation: str
    assumption: Optional[str] = None


@dataclass
class RiskAssessment:
    asset_id: str
    raw_score: float
    final_score: int
    severity: str
    factors: list[FactorEvidence]
    limitations: list[str]
    ai_classification_skipped: bool = False


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------

def compute_risk_score(asset: AssetInput) -> RiskAssessment:
    """
    Compute the deterministic Quantum Migration Risk Score for one asset,
    per risk_scoring_spec.md v1.1. Pure function: same input always
    produces the same output. Never calls Gemini, the network, or a DB.
    """
    limitations: list[str] = []

    crypto_value, normalized_algo, algo_recognized, algo_note = crypto_vulnerability_factor(
        asset.algorithm, asset.crypto_use_case, asset.key_size
    )
    if algo_note:
        limitations.append(algo_note)

    sens_value = sensitivity_factor(asset.sensitivity)
    life_value = lifetime_factor(asset.confidentiality_years)
    exp_value = exposure_factor(asset.exposure)
    dep_count = len(asset.dependencies)
    blast_value = blast_radius_factor(dep_count)

    weighted = {
        "crypto": WEIGHTS["crypto"] * crypto_value,
        "sensitivity": WEIGHTS["sensitivity"] * sens_value,
        "lifetime": WEIGHTS["lifetime"] * life_value,
        "exposure": WEIGHTS["exposure"] * exp_value,
        "blast_radius": WEIGHTS["blast_radius"] * blast_value,
    }

    raw_score = sum(weighted.values())
    final_score = max(0, min(100, round_half_up(raw_score)))
    severity = severity_for_score(final_score)

    ai_skipped = not bool(asset.description and asset.description.strip())
    if ai_skipped:
        limitations.append("AI classification skipped: no description provided.")

    factors = [
        FactorEvidence(
            name="Cryptographic vulnerability",
            weight=WEIGHTS["crypto"],
            raw_input=asset.algorithm,
            normalized_input=normalized_algo,
            value=crypto_value,
            weighted_contribution=round(weighted["crypto"], 2),
            explanation=(
                f"Algorithm normalized to '{normalized_algo}'"
                + (" (recognized)." if algo_recognized else " (unrecognized — fallback used).")
            ),
            assumption=algo_note,
        ),
        FactorEvidence(
            name="Data sensitivity",
            weight=WEIGHTS["sensitivity"],
            raw_input=asset.sensitivity,
            normalized_input=asset.sensitivity,
            value=sens_value,
            weighted_contribution=round(weighted["sensitivity"], 2),
            explanation=f"Declared sensitivity: {asset.sensitivity}.",
        ),
        FactorEvidence(
            name="Confidentiality lifetime",
            weight=WEIGHTS["lifetime"],
            raw_input=str(asset.confidentiality_years),
            normalized_input=str(asset.confidentiality_years),
            value=life_value,
            weighted_contribution=round(weighted["lifetime"], 2),
            explanation=f"{asset.confidentiality_years} year(s) required confidentiality.",
        ),
        FactorEvidence(
            name="Exposure",
            weight=WEIGHTS["exposure"],
            raw_input=asset.exposure,
            normalized_input=asset.exposure,
            value=exp_value,
            weighted_contribution=round(weighted["exposure"], 2),
            explanation=f"Declared exposure: {asset.exposure}.",
        ),
        FactorEvidence(
            name="Connected-system blast radius",
            weight=WEIGHTS["blast_radius"],
            raw_input=str(dep_count),
            normalized_input=str(dep_count),
            value=blast_value,
            weighted_contribution=round(weighted["blast_radius"], 2),
            explanation=(
                f"{dep_count} declared one-hop connection(s)."
                if dep_count
                else "No declared connections."
            ),
        ),
    ]

    return RiskAssessment(
        asset_id=asset.asset_id,
        raw_score=round(raw_score, 2),
        final_score=final_score,
        severity=severity,
        factors=factors,
        limitations=limitations,
        ai_classification_skipped=ai_skipped,
    )


# ---------------------------------------------------------------------------
# Evidence Ledger response shape
# ---------------------------------------------------------------------------

def evidence_ledger(assessment: RiskAssessment) -> dict:
    """
    JSON-serializable Evidence Ledger payload for a computed RiskAssessment.
    This is the exact shape a future FastAPI route would return — built now
    so risk_engine.py has a stable, testable contract before any web layer
    exists.
    """
    return {
        "asset_id": assessment.asset_id,
        "risk_score": assessment.final_score,
        "raw_score": assessment.raw_score,
        "severity": assessment.severity,
        "factors": [asdict(f) for f in assessment.factors],
        "limitations": assessment.limitations,
        "ai_classification_skipped": assessment.ai_classification_skipped,
    }
