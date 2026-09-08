"""
Unit tests for risk_engine.py.

Covers:
- All 12 NovaBank assets, asserting exact final_score / severity against
  the locked spec's Section 5 test table.
- A01 in isolation, asserting 94 is derived (no special-case branch exists
  for A01 in risk_engine.py — this test would fail identically for any
  other asset_id if one were hardcoded).
- Algorithm normalization edge cases (case-insensitivity, prefixes, bare
  family names).
- All edge cases from spec Section 7.
- Severity band and bucket boundary values.
"""

import json
import math

import pytest

from app.crypto.risk_engine import (
    AssetInput,
    compute_risk_score,
    evidence_ledger,
    normalize_algorithm,
    lifetime_factor,
    blast_radius_factor,
    severity_for_score,
    round_half_up,
)


# ---------------------------------------------------------------------------
# The 12 NovaBank demo assets, transcribed directly from
# 04novabankdemodata.csv (dependencies parsed from the '|'-delimited field).
# ---------------------------------------------------------------------------

NOVABANK_ASSETS = {
    "A01": AssetInput(
        asset_id="A01", algorithm="RSA-2048", crypto_use_case="key_establishment",
        sensitivity="Critical", confidentiality_years=20, exposure="Internet-facing",
        dependencies=["Payment API", "Mobile Banking App", "Analytics Warehouse", "Partner Reporting Portal"],
        key_size=2048,
        description="Stores customer payment history, bank account details, transaction records, and personally identifiable information",
    ),
    "A02": AssetInput(
        asset_id="A02", algorithm="ECDHE", crypto_use_case="key_establishment",
        sensitivity="Critical", confidentiality_years=15, exposure="Internet-facing",
        dependencies=["Customer Financial Database", "Identity Service", "Mobile Banking App"],
        key_size=256,
        description="Processes customer payments, tokenised payment data, and transaction authorisation requests",
    ),
    "A03": AssetInput(
        asset_id="A03", algorithm="RSA-2048", crypto_use_case="key_establishment",
        sensitivity="High", confidentiality_years=12, exposure="Internet-facing",
        dependencies=["Payment API", "Customer Financial Database", "Identity Service"],
        key_size=2048,
        description="Customer-facing mobile application for account access, payments, and transaction history",
    ),
    "A04": AssetInput(
        asset_id="A04", algorithm="RSA-2048", crypto_use_case="key_establishment",
        sensitivity="High", confidentiality_years=10, exposure="Internal",
        dependencies=["Identity Service", "Document Signing Service"],
        key_size=2048,
        description="Stores employee records, payroll data, tax records, and identification documents",
    ),
    "A05": AssetInput(
        asset_id="A05", algorithm="ECDSA-P256", crypto_use_case="digital_signature",
        sensitivity="High", confidentiality_years=12, exposure="Internet-facing",
        dependencies=["Employee HR Vault", "Partner Reporting Portal"],
        key_size=256,
        description="Signs employee agreements, customer documents, and internal approvals",
    ),
    "A06": AssetInput(
        asset_id="A06", algorithm="AES-256", crypto_use_case="symmetric_encryption",
        sensitivity="Medium", confidentiality_years=5, exposure="Internal",
        dependencies=["Customer Financial Database"],
        key_size=256,
        description="Stores aggregated transaction data and business intelligence reports",
    ),
    "A07": AssetInput(
        asset_id="A07", algorithm="RSA-1024", crypto_use_case="key_establishment",
        sensitivity="Critical", confidentiality_years=15, exposure="Internet-facing",
        dependencies=["Payment API", "Partner Reporting Portal"],
        key_size=1024,
        description="Legacy connection for external banking partners and settlement messages",
    ),
    "A08": AssetInput(
        asset_id="A08", algorithm="RSA-2048", crypto_use_case="key_establishment",
        sensitivity="Critical", confidentiality_years=15, exposure="Internet-facing",
        dependencies=["Payment API", "Mobile Banking App", "Employee HR Vault"],
        key_size=2048,
        description="Manages employee and customer authentication, login tokens, and access controls",
    ),
    "A09": AssetInput(
        asset_id="A09", algorithm="AES-256", crypto_use_case="symmetric_encryption",
        sensitivity="Low", confidentiality_years=2, exposure="Internal",
        dependencies=["Identity Service"],
        key_size=256,
        description="Stores internal policies, technical guides, and non-sensitive team documentation",
    ),
    "A10": AssetInput(
        asset_id="A10", algorithm="ECDSA-P256", crypto_use_case="digital_signature",
        sensitivity="High", confidentiality_years=10, exposure="Partner",
        dependencies=["Customer Financial Database", "Legacy Partner Gateway", "Document Signing Service"],
        key_size=256,
        description="Provides authorised partners with settlement reports and financial summaries",
    ),
    "A11": AssetInput(
        asset_id="A11", algorithm="RSA-2048", crypto_use_case="key_establishment",
        sensitivity="Critical", confidentiality_years=20, exposure="Internal",
        dependencies=["Customer Financial Database", "Analytics Warehouse"],
        key_size=2048,
        description="Encrypted archive containing historical customer statements and compliance records",
    ),
    "A12": AssetInput(
        asset_id="A12", algorithm="TLS-RSA-2048", crypto_use_case="key_establishment",
        sensitivity="Low", confidentiality_years=1, exposure="Internet-facing",
        dependencies=["Identity Service"],
        key_size=2048,
        description="Public website containing product information and contact forms",
    ),
}

# Expected (score, severity) per spec Section 5 test table.
EXPECTED = {
    "A01": (94, "Critical"),
    "A02": (89, "Critical"),
    "A03": (83, "Critical"),
    "A04": (68, "High"),
    "A05": (78, "High"),
    "A06": (33, "Low"),
    "A07": (89, "Critical"),
    "A08": (89, "Critical"),
    "A09": (21, "Low"),
    "A10": (73, "High"),
    "A11": (84, "Critical"),
    "A12": (53, "Medium"),
}


@pytest.mark.parametrize("asset_id", sorted(NOVABANK_ASSETS.keys()))
def test_novabank_asset_matches_spec_table(asset_id):
    asset = NOVABANK_ASSETS[asset_id]
    expected_score, expected_severity = EXPECTED[asset_id]

    result = compute_risk_score(asset)

    assert result.final_score == expected_score, (
        f"{asset_id}: expected score {expected_score}, got {result.final_score} "
        f"(raw={result.raw_score})"
    )
    assert result.severity == expected_severity


def test_a01_lands_on_94_with_no_special_case():
    """
    Explicit A01 check with the full factor-by-factor breakdown asserted,
    proving 94 falls out of the formula rather than being returned as a
    hardcoded literal for this specific asset_id.
    """
    asset = NOVABANK_ASSETS["A01"]
    result = compute_risk_score(asset)

    factor_values = {f.name: f.value for f in result.factors}
    assert factor_values["Cryptographic vulnerability"] == 90
    assert factor_values["Data sensitivity"] == 100
    assert factor_values["Confidentiality lifetime"] == 100
    assert factor_values["Exposure"] == 100
    assert factor_values["Connected-system blast radius"] == 75

    expected_raw = 0.35 * 90 + 0.25 * 100 + 0.20 * 100 + 0.10 * 100 + 0.10 * 75
    assert result.raw_score == round(expected_raw, 2)
    assert expected_raw == 94.0  # exact, no rounding needed

    assert result.final_score == 94
    assert result.severity == "Critical"


def test_no_asset_id_branch_exists_for_scoring():
    """
    Same inputs as A01 but under a different asset_id must produce the
    identical score — proves scoring is a pure function of the factors,
    not of asset_id.
    """
    a01 = NOVABANK_ASSETS["A01"]
    clone = AssetInput(
        asset_id="Z99",
        algorithm=a01.algorithm,
        crypto_use_case=a01.crypto_use_case,
        sensitivity=a01.sensitivity,
        confidentiality_years=a01.confidentiality_years,
        exposure=a01.exposure,
        dependencies=list(a01.dependencies),
        key_size=a01.key_size,
        description=a01.description,
    )
    result_a01 = compute_risk_score(a01)
    result_clone = compute_risk_score(clone)
    assert result_a01.final_score == result_clone.final_score == 94


def test_migration_rank_matches_spec_including_tie_break():
    """
    score desc -> connection count desc -> confidentiality_years desc -> asset_id asc.
    """
    scored = [(aid, compute_risk_score(asset)) for aid, asset in NOVABANK_ASSETS.items()]

    def sort_key(item):
        asset_id, result = item
        asset = NOVABANK_ASSETS[asset_id]
        return (-result.final_score, -len(asset.dependencies), -asset.confidentiality_years, asset_id)

    ranked = [aid for aid, _ in sorted(scored, key=sort_key)]
    expected_order = ["A01", "A02", "A08", "A07", "A11", "A03", "A05", "A10", "A04", "A12", "A06", "A09"]
    assert ranked == expected_order


# ---------------------------------------------------------------------------
# Algorithm normalization (v1.1 — case-insensitive)
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "raw,expected_normalized,expected_recognized",
    [
        ("RSA-2048", "RSA-2048", True),
        ("rsa-2048", "RSA-2048", True),
        ("Rsa-2048", "RSA-2048", True),
        ("TLS-RSA-2048", "RSA-2048", True),
        ("tls-rsa-2048", "RSA-2048", True),
        ("Tls-Rsa-2048", "RSA-2048", True),
        ("SSL-RSA-2048", "RSA-2048", True),
        ("ssl-rsa-2048", "RSA-2048", True),
        ("  RSA-2048  ", "RSA-2048", True),
        ("  tls-rsa-2048  ", "RSA-2048", True),
        ("ecdhe", "ECDHE", True),
        ("EcDhE", "ECDHE", True),
        ("ecdsa-p256", "ECDSA-P256", True),
        ("aes-256", "AES-256", True),
        ("rsa-1024", "RSA-1024", True),
        ("RSA", "RSA", False),
        ("rsa", "RSA", False),
        ("DES", "DES", False),
        ("", "", False),
    ],
)
def test_normalize_algorithm_case_insensitive(raw, expected_normalized, expected_recognized):
    normalized, recognized = normalize_algorithm(raw)
    assert normalized == expected_normalized
    assert recognized == expected_recognized


def test_raw_algorithm_string_preserved_verbatim_in_evidence():
    """The Evidence Ledger must show the ORIGINAL casing, not the normalized form."""
    asset = AssetInput(
        asset_id="X01", algorithm="tls-rsa-2048", crypto_use_case="key_establishment",
        sensitivity="High", confidentiality_years=5, exposure="Internal",
        dependencies=[], key_size=2048, description="test",
    )
    result = compute_risk_score(asset)
    crypto_factor = next(f for f in result.factors if f.name == "Cryptographic vulnerability")
    assert crypto_factor.raw_input == "tls-rsa-2048"  # untouched
    assert crypto_factor.normalized_input == "RSA-2048"  # used for lookup only
    assert crypto_factor.value == 90


# ---------------------------------------------------------------------------
# Edge cases (spec Section 7)
# ---------------------------------------------------------------------------

def test_unknown_unrecognized_algorithm_uses_use_case_fallback():
    asset = AssetInput(
        asset_id="E01", algorithm="Quantum-Proof-Cipher-9000", crypto_use_case="digital_signature",
        sensitivity="High", confidentiality_years=5, exposure="Internal",
        dependencies=[], key_size=None, description="test",
    )
    result = compute_risk_score(asset)
    crypto_factor = next(f for f in result.factors if f.name == "Cryptographic vulnerability")
    assert crypto_factor.value == 65  # digital_signature fallback
    assert any("not recognized" in note for note in result.limitations)


def test_unknown_algorithm_and_unknown_use_case_scores_50():
    asset = AssetInput(
        asset_id="E02", algorithm="MysteryCipher", crypto_use_case="unknown",
        sensitivity="Medium", confidentiality_years=5, exposure="Internal",
        dependencies=[], key_size=None, description="test",
    )
    result = compute_risk_score(asset)
    crypto_factor = next(f for f in result.factors if f.name == "Cryptographic vulnerability")
    assert crypto_factor.value == 50


def test_no_dependencies_is_valid_not_an_error():
    asset = AssetInput(
        asset_id="E03", algorithm="AES-256", crypto_use_case="symmetric_encryption",
        sensitivity="Low", confidentiality_years=2, exposure="Internal",
        dependencies=[], key_size=256, description="test",
    )
    result = compute_risk_score(asset)
    blast_factor = next(f for f in result.factors if f.name == "Connected-system blast radius")
    assert blast_factor.value == 0
    assert blast_factor.weighted_contribution == 0.0


def test_no_description_skips_ai_classification_and_is_flagged():
    asset = AssetInput(
        asset_id="E04", algorithm="RSA-2048", crypto_use_case="key_establishment",
        sensitivity="High", confidentiality_years=10, exposure="Internal",
        dependencies=[], key_size=2048, description=None,
    )
    result = compute_risk_score(asset)
    assert result.ai_classification_skipped is True
    assert any("AI classification skipped" in note for note in result.limitations)

    asset_blank = AssetInput(
        asset_id="E04b", algorithm="RSA-2048", crypto_use_case="key_establishment",
        sensitivity="High", confidentiality_years=10, exposure="Internal",
        dependencies=[], key_size=2048, description="   ",  # whitespace-only
    )
    result_blank = compute_risk_score(asset_blank)
    assert result_blank.ai_classification_skipped is True


def test_description_present_does_not_skip_ai_classification():
    asset = AssetInput(
        asset_id="E05", algorithm="RSA-2048", crypto_use_case="key_establishment",
        sensitivity="High", confidentiality_years=10, exposure="Internal",
        dependencies=[], key_size=2048, description="Stores customer records.",
    )
    result = compute_risk_score(asset)
    assert result.ai_classification_skipped is False
    assert not any("AI classification skipped" in note for note in result.limitations)


def test_missing_key_size_on_bare_family_name_flags_key_size_unknown():
    asset = AssetInput(
        asset_id="E06", algorithm="RSA", crypto_use_case="key_establishment",
        sensitivity="High", confidentiality_years=10, exposure="Internal",
        dependencies=[], key_size=None, description="test",
    )
    result = compute_risk_score(asset)
    crypto_factor = next(f for f in result.factors if f.name == "Cryptographic vulnerability")
    assert crypto_factor.value == 70  # key_establishment fallback, conservative
    assert crypto_factor.assumption is not None
    assert "key size unknown" in crypto_factor.assumption


def test_missing_key_size_on_recognized_algorithm_is_not_flagged():
    """
    A recognized algorithm's name already encodes size (e.g. RSA-2048), so a
    missing key_size field must NOT trigger a limitation or change the score.
    """
    asset = AssetInput(
        asset_id="E07", algorithm="RSA-2048", crypto_use_case="key_establishment",
        sensitivity="High", confidentiality_years=10, exposure="Internal",
        dependencies=[], key_size=None, description="test",
    )
    result = compute_risk_score(asset)
    crypto_factor = next(f for f in result.factors if f.name == "Cryptographic vulnerability")
    assert crypto_factor.value == 90
    assert crypto_factor.assumption is None
    assert result.limitations == []  # no key-size or algorithm limitation raised


def test_gemini_unavailable_is_not_this_modules_concern():
    """
    risk_engine.py must not import, call, or depend on any Gemini/AI or
    network client — scoring must be fully computable with zero network
    access. The module docstring is allowed to *mention* Gemini as
    architectural documentation; what's actually banned is importing one.
    """
    import ast
    import app.crypto.risk_engine as re_module

    tree = ast.parse(open(re_module.__file__).read())
    imported_modules = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_modules.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_modules.add(node.module.split(".")[0])

    banned = {"google", "genai", "requests", "httpx", "urllib", "aiohttp", "openai"}
    assert not (imported_modules & banned), f"Found forbidden import(s): {imported_modules & banned}"


# ---------------------------------------------------------------------------
# Bucket / band boundary checks
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "years,expected",
    [(0, 10), (2, 10), (3, 30), (5, 30), (6, 55), (10, 55), (11, 75), (15, 75), (16, 100), (20, 100), (21, 100), (50, 100)],
)
def test_lifetime_bucket_boundaries(years, expected):
    assert lifetime_factor(years) == expected


@pytest.mark.parametrize(
    "count,expected",
    [(0, 0), (1, 40), (2, 40), (3, 75), (4, 75), (5, 100), (10, 100)],
)
def test_blast_radius_bucket_boundaries(count, expected):
    assert blast_radius_factor(count) == expected


@pytest.mark.parametrize(
    "score,expected",
    [(0, "Low"), (39, "Low"), (40, "Medium"), (59, "Medium"), (60, "High"), (79, "High"), (80, "Critical"), (100, "Critical")],
)
def test_severity_band_boundaries(score, expected):
    assert severity_for_score(score) == expected


@pytest.mark.parametrize(
    "raw,expected",
    [(77.5, 78), (32.5, 33), (83.5, 84), (52.5, 53), (94.0, 94), (0.5, 1), (0.49, 0), (99.5, 100)],
)
def test_round_half_up_not_bankers_rounding(raw, expected):
    """
    Confirms round-half-up behavior explicitly, since Python's built-in
    round() would give different (wrong, per spec) results at .5 boundaries
    for even targets, e.g. round(32.5) == 32 in Python (banker's rounding),
    but the spec requires 33.
    """
    assert round_half_up(raw) == expected
    assert round(32.5) == 32  # documents WHY we don't use built-in round()


# ---------------------------------------------------------------------------
# Validation
# ---------------------------------------------------------------------------

def test_invalid_sensitivity_raises():
    asset = AssetInput(
        asset_id="V01", algorithm="AES-256", crypto_use_case="symmetric_encryption",
        sensitivity="Sensitive-ish", confidentiality_years=5, exposure="Internal",
    )
    with pytest.raises(ValueError):
        compute_risk_score(asset)


def test_invalid_exposure_raises():
    asset = AssetInput(
        asset_id="V02", algorithm="AES-256", crypto_use_case="symmetric_encryption",
        sensitivity="Low", confidentiality_years=5, exposure="Outer-Space",
    )
    with pytest.raises(ValueError):
        compute_risk_score(asset)


def test_invalid_crypto_use_case_on_unrecognized_algorithm_raises():
    asset = AssetInput(
        asset_id="V03", algorithm="MysteryCipher", crypto_use_case="not_a_real_use_case",
        sensitivity="Low", confidentiality_years=5, exposure="Internal",
    )
    with pytest.raises(ValueError):
        compute_risk_score(asset)


def test_negative_confidentiality_years_raises():
    asset = AssetInput(
        asset_id="V04", algorithm="AES-256", crypto_use_case="symmetric_encryption",
        sensitivity="Low", confidentiality_years=-1, exposure="Internal",
    )
    with pytest.raises(ValueError):
        compute_risk_score(asset)


# ---------------------------------------------------------------------------
# Evidence Ledger shape
# ---------------------------------------------------------------------------

def test_evidence_ledger_is_json_serializable_and_well_shaped():
    result = compute_risk_score(NOVABANK_ASSETS["A01"])
    payload = evidence_ledger(result)

    # Round-trips through JSON with no errors.
    dumped = json.dumps(payload)
    reloaded = json.loads(dumped)

    assert reloaded["asset_id"] == "A01"
    assert reloaded["risk_score"] == 94
    assert reloaded["severity"] == "Critical"
    assert len(reloaded["factors"]) == 5
    assert set(reloaded.keys()) == {
        "asset_id", "risk_score", "raw_score", "severity",
        "factors", "limitations", "ai_classification_skipped",
    }
    for factor in reloaded["factors"]:
        assert set(factor.keys()) == {
            "name", "weight", "raw_input", "normalized_input",
            "value", "weighted_contribution", "explanation", "assumption",
        }


def test_evidence_ledger_weights_sum_to_one():
    from app.crypto.risk_engine import WEIGHTS
    assert math.isclose(sum(WEIGHTS.values()), 1.0)
