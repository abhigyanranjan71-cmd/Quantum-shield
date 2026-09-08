# QuantumShield — Deterministic Risk Scoring Specification

Status: **LOCKED — approved.** (v1.1: algorithm normalization corrected to be
case-insensitive; see Section 3 changelog.)
This spec is the single source of truth for `risk_engine.py`. No score value in the
application should ever be hardcoded — every number here is derived from the formula
and lookup tables below.

---

## 1. Standard Vocabulary

These four vocabularies are used everywhere in the app (schema, UI labels, Evidence
Ledger, Gemini prompts). No synonyms, no other casing.

| Vocabulary | Allowed values |
|---|---|
| Data sensitivity | `Critical`, `High`, `Medium`, `Low` |
| Risk severity (score band) | `Critical`, `High`, `Medium`, `Low` |
| Exposure | `Internet-facing`, `Partner`, `Internal` |
| Crypto use case | `key_establishment`, `digital_signature`, `symmetric_encryption`, `hashing`, `unknown` |

**Resolves the prior inconsistency:** sensitivity and severity now share one 4-tier
scale instead of the two different scales in the earlier drafts. This matches the
NovaBank CSV as already built.

---

## 2. Weighted Factors and Lookup Values (0–100 each)

### 2.1 Cryptographic vulnerability — 35%

Primary table, keyed on the **normalized** algorithm (see Section 3):

| Normalized algorithm | Value | Rationale |
|---|---|---|
| `RSA-1024` | 100 | Quantum-vulnerable **and** classically weak key size — maximum urgency |
| `ECDHE` | 90 | Quantum-vulnerable key establishment, adequate classical strength |
| `RSA-2048` | 90 | Quantum-vulnerable key establishment, adequate classical strength |
| `ECDSA-P256` | 85 | Quantum-vulnerable signature scheme, adequate classical strength |
| `AES-256` | 20 | Symmetric; Grover's algorithm only halves effective strength, still ~128-bit equivalent; low PQC urgency but not "quantum-proof" (per rule) |

Fallback table when the algorithm string doesn't match anything above (see Section 3.3),
keyed on declared `crypto_use_case`:

| crypto_use_case | Value | Rationale |
|---|---|---|
| `key_establishment` | 70 | Unverified but most legacy key-exchange is RSA/ECDH-class — score conservatively high |
| `digital_signature` | 65 | Unverified signature scheme — conservative default |
| `symmetric_encryption` | 35 | Unverified symmetric cipher — moderate default |
| `hashing` | 30 | Hashing isn't a key-establishment/signature quantum target in the same way |
| `unknown` | 50 | No algorithm, no use case — neutral-conservative midpoint |

### 2.2 Data sensitivity — 25%

| Sensitivity | Value |
|---|---|
| Critical | 100 |
| High | 75 |
| Medium | 50 |
| Low | 20 |

### 2.3 Confidentiality lifetime — 20%

Bucketed by years (inclusive ranges):

| Years | Value |
|---|---|
| 0–2 | 10 |
| 3–5 | 30 |
| 6–10 | 55 |
| 11–15 | 75 |
| 16–20 | 100 |
| 21+ | 100 (capped) |

### 2.4 Exposure — 10%

| Exposure | Value |
|---|---|
| Internet-facing | 100 |
| Partner | 60 |
| Internal | 30 |

### 2.5 Connected-system blast radius — 10%

Counted as the number of entries in **that asset's own** `dependencies` field — i.e.
one-hop declared connections, taken per-row as-is. We deliberately do **not** attempt
to resolve directionality or deduplicate against other assets' reverse references
(see Section 7, edge case: dependency graph is treated as undirected connections,
consistent with the decision from the prior review).

| Declared connection count | Value |
|---|---|
| 0 | 0 |
| 1–2 | 40 |
| 3–4 | 75 |
| 5+ | 100 |

---

## 3. Algorithm Normalization Rules

Applied **before** the crypto vulnerability lookup. The raw string entered by the user
is **always** preserved verbatim (original casing, original whitespace) for display
and Evidence Ledger text; only a separately-computed normalized copy is used for the
scoring lookup. The two must never be conflated in code — normalization is
lookup-only, never a mutation of the stored/displayed value.

**Procedure (v1.1 — case-insensitive):**
1. Trim leading/trailing whitespace from the raw string.
2. Upper-case the trimmed string for matching purposes only (does not affect the
   preserved raw string).
3. Strip a known transport/wrapper prefix if present at the start of the upper-cased
   string: `TLS-` or `SSL-` (matched case-insensitively, since the string is already
   upper-cased at this point).
4. Match the remaining upper-cased, prefix-stripped string against the alias table
   below using an exact, case-insensitive match.
5. If a match is found, the normalized algorithm is the canonical form shown in the
   table (e.g. `RSA-2048`).
6. If no match, the algorithm is treated as **unrecognized** → fallback table (2.1) by
   `crypto_use_case`, and the Evidence Ledger records: *"Declared algorithm '<raw
   string, exactly as entered>' not recognized — scored conservatively from declared
   use case."*

**Alias table** (canonical forms; matching is case-insensitive against all of these):

| Input pattern (any case) | Normalizes to |
|---|---|
| `RSA-1024` | `RSA-1024` (no change) |
| `RSA-2048` | `RSA-2048` (no change) |
| `TLS-RSA-2048`, `SSL-RSA-2048` | `RSA-2048` (prefix stripped) |
| `ECDHE` | `ECDHE` (no change — distinct from ECDSA; key-establishment only) |
| `ECDSA-P256` | `ECDSA-P256` (no change — distinct from ECDHE; signature only) |
| `AES-256` | `AES-256` (no change) |
| anything else | unrecognized → fallback path |

**Worked examples confirming the correction:**

| Raw input | Normalized (lookup only) | Recognized? |
|---|---|---|
| `rsa-2048` | `RSA-2048` | Yes |
| `RSA-2048` | `RSA-2048` | Yes |
| `TLS-RSA-2048` | `RSA-2048` | Yes |
| `tls-rsa-2048` | `RSA-2048` | Yes |
| `  RSA-2048  ` (padded) | `RSA-2048` | Yes |
| `Rsa` (bare family, no size) | `RSA` | No → fallback path, flagged "key size unknown" if `key_size` also missing |

`ECDHE` and `ECDSA-P256` are intentionally **not** merged into one "ECC" bucket — they
represent different crypto use cases and the PQC Migration Advisor gives different
guidance for each (ML-KEM vs. ML-DSA/SLH-DSA).

**Changelog:** v1.0 specified case-sensitive exact matching, which would have silently
misclassified lower-case or mixed-case input (e.g. `rsa-2048`) as unrecognized and
routed it through the conservative fallback table instead of the correct `RSA-2048`
entry. v1.1 (this version) makes matching case-insensitive at every step while keeping
the raw, originally-cased string untouched for display.

---

## 4. Formula, Rounding, Boundaries

```
raw_score = 0.35 × Crypto
          + 0.25 × Sensitivity
          + 0.20 × Lifetime
          + 0.10 × Exposure
          + 0.10 × BlastRadius

final_score = round_half_up(raw_score), clamped to [0, 100]
```

**Rounding rule:** round-half-up (arithmetic rounding, away from zero) — e.g. `77.5 →
78`, `32.5 → 33`. Do **not** use Python's built-in `round()`, which applies
round-half-to-even ("banker's rounding") and would silently change results at `.5`
boundaries. Implement as `math.floor(x + 0.5)` or equivalent.

**Severity bands:**

| Score range | Severity |
|---|---|
| 0–39 | Low |
| 40–59 | Medium |
| 60–79 | High |
| 80–100 | Critical |

**Migration rank** (inventory-relative, recomputed whenever the inventory changes):
sort all assets by `final_score` descending. Tie-break order:
1. Higher connection count (blast radius)
2. Higher confidentiality_years
3. Lower asset_id (alphabetical, for full determinism)

---

## 5. Test Table — All 12 NovaBank Assets

Verified by script, not by hand — see factor values below.

| ID | Asset | Algo (raw→norm) | Crypto | Sens | Life | Exp | Blast | Raw | **Score** | **Severity** | **Rank** |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A01 | Customer Financial Database | RSA-2048 | 90 | 100 | 100 | 100 | 75 | 94.00 | **94** | Critical | **1** |
| A02 | Payment API | ECDHE | 90 | 100 | 75 | 100 | 75 | 89.00 | **89** | Critical | **2** |
| A08 | Identity Service | RSA-2048 | 90 | 100 | 75 | 100 | 75 | 89.00 | **89** | Critical | **3** |
| A07 | Legacy Partner Gateway | RSA-1024 | 100 | 100 | 75 | 100 | 40 | 89.00 | **89** | Critical | **4** |
| A11 | Backup Archive | RSA-2048 | 90 | 100 | 100 | 30 | 40 | 83.50 | **84** | Critical | **5** |
| A03 | Mobile Banking App | RSA-2048 | 90 | 75 | 75 | 100 | 75 | 82.75 | **83** | Critical | **6** |
| A05 | Document Signing Service | ECDSA-P256 | 85 | 75 | 75 | 100 | 40 | 77.50 | **78** | High | **7** |
| A10 | Partner Reporting Portal | ECDSA-P256 | 85 | 75 | 55 | 60 | 75 | 73.00 | **73** | High | **8** |
| A04 | Employee HR Vault | RSA-2048 | 90 | 75 | 55 | 30 | 40 | 68.25 | **68** | High | **9** |
| A12 | Public Marketing Website | TLS-RSA-2048→RSA-2048 | 90 | 20 | 10 | 100 | 40 | 52.50 | **53** | Medium | **10** |
| A06 | Analytics Warehouse | AES-256 | 20 | 50 | 30 | 30 | 40 | 32.50 | **33** | Low | **11** |
| A09 | Internal Knowledge Portal | AES-256 | 20 | 20 | 10 | 30 | 40 | 21.00 | **21** | Low | **12** |

**A02/A07/A08 tie-break check:** all three raw-score to exactly 89.00.
A02 (3 connections) and A08 (3 connections) rank above A07 (2 connections). A02 vs A08
both have 3 connections and 15-year lifetime, so alphabetical asset_id breaks the tie:
A02 before A08.

Resulting distribution: 6 Critical / 3 High / 1 Medium / 2 Low — a believable spread for
the dashboard's severity chart, not an all-critical wall.

---

## 6. A01 = 94, Derived Not Hardcoded

```
Crypto (RSA-2048)        = 90   × 0.35 = 31.50
Sensitivity (Critical)   = 100  × 0.25 = 25.00
Lifetime (20 yrs)        = 100  × 0.20 = 20.00
Exposure (Internet)      = 100  × 0.10 = 10.00
Blast radius (4 conns)   = 75   × 0.10 =  7.50
                                          ------
                                  raw  =  94.00
                          round_half_up = 94
```

No special-case code path exists for A01 — this falls out of the same tables and
formula every other asset uses, which is exactly what makes the "explainable and
reproducible" claim in the architecture doc true.

---

## 7. Edge Cases

| Case | Behavior |
|---|---|
| **Unknown / unrecognized algorithm** | Use the crypto_use_case fallback table (2.1). Evidence Ledger flags it explicitly as an assumption. If `crypto_use_case` is also `unknown`, Crypto factor = 50. |
| **No dependencies (0 declared)** | Valid, not an error. BlastRadius factor = 0, contributes 0 to the score. |
| **No description provided** | Deterministic engine never uses `description` — it's a Gemini-only input. If empty, **skip the Gemini sensitivity-classification call entirely** and rely on the sensitivity value the user selected in the required form field. Evidence Ledger notes: "AI classification skipped: no description provided." Score is unaffected. |
| **Missing key_size** | The algorithm name alone drives the lookup (e.g. `RSA-2048` already encodes size), so key_size is not read for scoring in the current alias table. If a *bare* family name with no size is ever entered (e.g. `RSA` with no key_size), treat it as **unrecognized** → fallback path, and additionally flag "key size unknown — scored conservatively" rather than guessing a specific size. This is a fail-safe default: never silently under-score for missing information. |
| **Gemini unavailable / timeout / invalid JSON** | Deterministic score and severity are entirely unaffected — Gemini never touches them. Use a local fallback explanation template keyed by `(severity, crypto_use_case)`. Set `ai_source = "fallback"`, `ai_confidence = null`. UI shows a visible "AI explanation unavailable — showing deterministic fallback" badge so judges see the system degrading gracefully, not silently. |

---

## 8. Decisions — Confirmed and Approved

The following were flagged as judgment calls in v1.0 and are now **approved as-is**,
with the single required correction (case-insensitive algorithm normalization,
Section 3) applied:

1. **Point values in every lookup table** (Sections 2.1–2.5) — approved.
2. **Migration rank tie-break order** — score → connection count → lifetime years →
   asset_id — approved.
3. **Conservative-default posture on missing data** (unknown algorithm, missing key
   size scores upward toward more urgency) — approved.
4. **Rounding rule** — round-half-up on the final weighted sum only — approved.
5. **Blast radius = undirected, per-row declared count** — approved for the hackathon
   prototype.

This specification is now locked. `risk_engine.py`, `pqc_advisor.py`, and the Evidence
Ledger data shape are implemented against this exact version — no FastAPI, database,
or UI code yet.
