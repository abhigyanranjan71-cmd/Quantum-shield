"""
Unit tests for pqc_advisor.py.

Confirms:
- Each crypto_use_case gets the correct NIST-aligned direction.
- ML-KEM is never presented as a signature replacement, and vice versa
  for ML-DSA (the hard product rule from 05-pqc-rules-and-presentation.md).
- AES-256 is never called "quantum-proof."
- Recommendations use "evaluate"/"test"/"plan" language, never claim
  instant production migration.
- migration_priority is sourced from the RiskAssessment, never recomputed.
- dependency_impact reflects the asset's declared connections.
"""

import pytest

from app.crypto.risk_engine import AssetInput, compute_risk_score
from app.crypto.pqc_advisor import recommend_pqc_migration, PQC_KNOWLEDGE_BASE


def make_asset(**overrides):
    defaults = dict(
        asset_id="P01",
        algorithm="RSA-2048",
        crypto_use_case="key_establishment",
        sensitivity="Critical",
        confidentiality_years=20,
        exposure="Internet-facing",
        dependencies=["Payment API", "Mobile Banking App"],
        key_size=2048,
        description="test asset",
    )
    defaults.update(overrides)
    return AssetInput(**defaults)


@pytest.mark.parametrize(
    "use_case,expected_fragment",
    [
        ("key_establishment", "ML-KEM"),
        ("digital_signature", "ML-DSA"),
        ("symmetric_encryption", "key management"),
        ("hashing", "hash function"),
        ("unknown", "Insufficient information"),
    ],
)
def test_direction_matches_use_case(use_case, expected_fragment):
    asset = make_asset(crypto_use_case=use_case, algorithm="RSA-2048" if use_case != "unknown" else "??")
    assessment = compute_risk_score(asset)
    rec = recommend_pqc_migration(asset, assessment)
    assert expected_fragment in rec.recommended_direction


def test_ml_kem_never_presented_as_signature_replacement():
    asset = make_asset(crypto_use_case="key_establishment")
    assessment = compute_risk_score(asset)
    rec = recommend_pqc_migration(asset, assessment)
    assert "does not replace digital" in rec.caution_note
    assert "ML-KEM" in rec.recommended_direction


def test_ml_dsa_never_presented_as_key_establishment_replacement():
    asset = make_asset(crypto_use_case="digital_signature", algorithm="ECDSA-P256")
    assessment = compute_risk_score(asset)
    rec = recommend_pqc_migration(asset, assessment)
    assert "does not replace key" in rec.caution_note


def test_aes_256_never_called_quantum_proof():
    """
    The direction/rationale (the positive claims) must never assert AES-256 IS
    quantum-proof. The caution note is expected to explicitly name and
    prohibit the term ("do not describe AES-256 as 'quantum-proof'") — that's
    a warning, not a claim, so it's checked separately and must contain a
    negation immediately around the phrase.
    """
    asset = make_asset(crypto_use_case="symmetric_encryption", algorithm="AES-256")
    assessment = compute_risk_score(asset)
    rec = recommend_pqc_migration(asset, assessment)

    positive_claims = " ".join([rec.recommended_direction, rec.rationale] + rec.immediate_next_steps).lower()
    assert "quantum-proof" not in positive_claims
    assert "quantum proof" not in positive_claims

    assert "quantum-proof" in rec.caution_note.lower()
    assert "do not describe" in rec.caution_note.lower()


@pytest.mark.parametrize("use_case", list(PQC_KNOWLEDGE_BASE.keys()))
def test_no_instant_migration_claims(use_case):
    """Every recommendation must say evaluate/test/plan, never claim instant migration."""
    asset = make_asset(crypto_use_case=use_case)
    assessment = compute_risk_score(asset)
    rec = recommend_pqc_migration(asset, assessment)

    action_words = ("evaluate", "test", "plan", "review", "confirm", "identify", "inventory", "retain", "maintain", "manually review", "update")
    combined = " ".join([rec.recommended_direction] + rec.immediate_next_steps).lower()

    assert any(word in combined for word in action_words)
    for banned in ("instantly migrate", "immediately migrate", "fully migrated", "already migrated"):
        assert banned not in combined


def test_migration_priority_sourced_from_assessment_not_recomputed():
    asset = make_asset()  # A01-equivalent profile -> Critical
    assessment = compute_risk_score(asset)
    rec = recommend_pqc_migration(asset, assessment)
    assert rec.migration_priority == assessment.severity == "Critical"

    low_asset = make_asset(
        sensitivity="Low", confidentiality_years=1, exposure="Internal",
        dependencies=[], algorithm="AES-256", crypto_use_case="symmetric_encryption",
    )
    low_assessment = compute_risk_score(low_asset)
    low_rec = recommend_pqc_migration(low_asset, low_assessment)
    assert low_rec.migration_priority == low_assessment.severity == "Low"


def test_dependency_impact_reflects_declared_connections():
    asset = make_asset(dependencies=["Payment API", "Mobile Banking App", "Analytics Warehouse", "Partner Reporting Portal"])
    assessment = compute_risk_score(asset)
    rec = recommend_pqc_migration(asset, assessment)
    assert "4 declared connected system(s)" in rec.dependency_impact
    assert "Payment API" in rec.dependency_impact
    assert "Partner Reporting Portal" in rec.dependency_impact


def test_no_dependencies_gives_isolated_impact_message():
    asset = make_asset(dependencies=[])
    assessment = compute_risk_score(asset)
    rec = recommend_pqc_migration(asset, assessment)
    assert "isolated to this asset" in rec.dependency_impact


def test_unrecognized_use_case_raises():
    asset = make_asset(crypto_use_case="rot13")
    assessment = compute_risk_score(asset)
    with pytest.raises(ValueError):
        recommend_pqc_migration(asset, assessment)


def test_advisor_does_not_import_gemini_or_network_client():
    """
    The docstring is allowed to *mention* Gemini (architectural documentation
    of the boundary). What must never appear is an actual import of a
    network/AI client — this module must be fully offline and deterministic.
    """
    import ast
    import app.crypto.pqc_advisor as advisor_module

    tree = ast.parse(open(advisor_module.__file__).read())
    imported_modules = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_modules.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_modules.add(node.module.split(".")[0])

    banned = {"google", "genai", "requests", "httpx", "urllib", "aiohttp", "openai"}
    assert not (imported_modules & banned), f"Found forbidden import(s): {imported_modules & banned}"
