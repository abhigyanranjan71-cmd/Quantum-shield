# QuantumShield — AI/ML Risk Intelligence Architecture & Methodology

## 1. System Architecture Overview

QuantumShield delivers an enterprise-grade, explainable Cryptographic Risk Intelligence platform engineered to defend organizations against the **Harvest Now, Decrypt Later (HNDL)** threat and coordinate Post-Quantum Cryptography (PQC) readiness.

```
┌────────────────────────────────────────────────────────────────────────┐
│                      FastAPI Frontend Server (Port 8000)               │
│               Jinja2 Templates + HTMX 1.9.12 + Chart.js 4.4.4          │
│               (Dashboard, CBOM Inventory, Scanner, HNDL, PQC)          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP / REST API (httpx)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   Python Intelligence API Server (Port 3001)           │
│                   FastAPI App (api_server.py)                          │
├────────────────────────────────────────────────────────────────────────┤
│ ┌───────────────────────────────┐    ┌───────────────────────────────┐ │
│ │  Deterministic Risk Engine    │    │  Curated PQC Advisor          │ │
│ │  (app/risk_engine.py - Locked)│    │  (app/pqc_advisor.py - Locked)│ │
│ │  Shor & Grover Factor Math    │    │  NIST FIPS 203/204/205 Mapping│ │
│ └───────────────┬───────────────┘    └───────────────┬───────────────┘ │
│                 │                                    │                 │
│                 ▼                                    ▼                 │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │                       AI / ML Intelligence Layer                   │ │
│ │  • Sensitivity Classifier (RandomForest on feature vectors)        │ │
│ │  • HNDL Exposure Engine (Multi-vector longevity analysis)          │ │
│ │  • PQC Readiness Engine (Category & asset scorecard)               │ │
│ │  • Explainability Engine (Human-readable risk factors)             │ │
│ │  • Recommendation Engine (Dynamic migration path synthesis)        │ │
│ │  • Risk Predictor (GradientBoosting advisory ML signal)            │ │
│ └────────────────────────────────┬───────────────────────────────────┘ │
│                                  │                                     │
│                                  ▼                                     │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │            Persistence Layer (SQLModel + SQLite)                   │ │
│ │            data/quantumshield.db                                   │ │
│ │            (Asset, AssetDependency, ScanHistory, RiskAssessment)   │ │
│ └────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Risk Scoring Methodology & Mathematical Formulation

The Quantum Migration Risk Score ($0 \le \text{Score} \le 100$) is computed deterministically using the approved specification (`risk_scoring_spec.md` v1.1):

$$\text{RawScore} = 0.35 \times \text{Crypto} + 0.25 \times \text{Sensitivity} + 0.20 \times \text{Lifetime} + 0.10 \times \text{Exposure} + 0.10 \times \text{BlastRadius}$$

$$\text{FinalScore} = \text{clamp}\big(0, 100, \text{round\_half\_up}(\text{RawScore})\big)$$

### Factor Breakdown:
1. **Cryptographic Vulnerability (35% weight)**:
   - `RSA-1024`: $100$ (Classically broken & quantum-vulnerable)
   - `RSA-2048`, `ECDHE`: $90$ (Broken by polynomial-time Shor's algorithm)
   - `ECDSA-P256`: $85$ (Broken by Shor discrete logarithm solvers)
   - `AES-256`: $20$ (Grover's quadratic speedup retains 128-bit quantum security)
   - Fallback by use case: `key_establishment` = $70$, `digital_signature` = $65$, `symmetric_encryption` = $35$, `hashing` = $30$, `unknown` = $50$.
2. **Data Sensitivity (25% weight)**:
   - `Critical` = $100$, `High` = $75$, `Medium` = $50$, `Low` = $20$.
3. **Confidentiality Lifetime (20% weight — Mosca's Horizon)**:
   - $0\text{–}2\text{ yrs}$ = $10$, $3\text{–}5\text{ yrs}$ = $30$, $6\text{–}10\text{ yrs}$ = $55$, $11\text{–}15\text{ yrs}$ = $75$, $16\text{–}20\text{ yrs}$ = $100$, $21+\text{ yrs}$ = $100$.
4. **Exposure Surface (10% weight)**:
   - `Internet-facing` = $100$, `Partner` = $60$, `Internal` = $30$.
5. **Connected-System Blast Radius (10% weight)**:
   - $0\text{ connections}$ = $0$, $1\text{–}2$ = $40$, $3\text{–}4$ = $75$, $5+$ = $100$.

### Severity Classification Tiers:
- **Low Risk**: $0 \le \text{Score} \le 39$
- **Medium Risk**: $40 \le \text{Score} \le 59$
- **High Risk**: $60 \le \text{Score} \le 79$
- **Critical Risk**: $80 \le \text{Score} \le 100$

---

## 3. AI / ML Intelligence Modules

### 3.1 Data Sensitivity Classifier (`app/ai/sensitivity_classifier.py`)
- **Model Architecture**: `RandomForestClassifier` with 100 estimators.
- **Input Features**: Normalized feature array from `app/ai/feature_engineering.py`.
- **Output**: `{ "classification": "Critical" | "High" | "Medium" | "Low", "confidence": float, "reason": str }`.
- **Fail-Safe**: Transparent rule-based fallback if ML model is unavailable.

### 3.2 Harvest Now, Decrypt Later (HNDL) Analyzer (`app/ai/hndl_analyzer.py`)
- **Scoring**: Multi-vector index calculating data vulnerability under nation-state passive intercept campaigns:
  $$\text{HNDLScore} = 0.30 \times \text{Vuln} + 0.25 \times \text{Sens} + 0.25 \times \text{Lifetime} + 0.15 \times \text{Exposure} + 0.05 \times \text{Criticality}$$
- **Urgency Tiers**:
  - `Score` $\ge 80 \implies \text{IMMEDIATE}$
  - `Score` $\ge 60 \implies \text{SHORT\_TERM}$
  - `Score` $\ge 40 \implies \text{MEDIUM\_TERM}$
  - `Score` $< 40 \implies \text{LONG\_TERM}$

### 3.3 PQC Readiness Scorer (`app/ai/pqc_readiness.py`)
- Evaluates individual assets and organization-level readiness ($0\text{–}100$) across 5 architectural domains:
  1. Key Establishment (KEM — NIST FIPS 203 ML-KEM)
  2. Digital Signatures (DSA — NIST FIPS 204 ML-DSA & FIPS 205 SLH-DSA)
  3. Symmetric Encryption (AES-256 key management)
  4. Cryptographic Hashing (SHA-2 / SHA-3)
  5. PKI & Certificate Hierarchies

### 3.4 Explainability Engine (`app/ai/explainability.py`)
- Generates human-readable, non-black-box summaries detailing why each score was produced.
- Exposes positive and negative contributing factors, weighted contributions, and feature importance rankings.

### 3.5 Dynamic Recommendation Engine (`app/ai/recommendation_engine.py`)
- Synthesizes personalized migration recommendations based on asset characteristics:
  - Quantum-vulnerable + High sensitivity $\implies$ Immediate algorithm migration (ML-KEM / ML-DSA).
  - Quantum-vulnerable + Long lifetime $\implies$ Hybrid classical + PQC deployment (X25519 + ML-KEM-768).
  - Legacy symmetric (AES-128) $\implies$ Upgrade to AES-256-GCM.
  - High dependency coupling ($>10$) $\implies$ Coordinated architectural rollout.

### 3.6 ML Risk Predictor (`app/ml/risk_predictor.py`)
- **Model**: `GradientBoostingClassifier`.
- **Role**: Advisory ML classification signal that enriches risk intelligence without overriding deterministic math.
- **Persistence**: Models loaded via `joblib` from `app/ml/models/`.

---

## 4. Model Training & Transparency Declaration

> [!IMPORTANT]
> **Data Transparency Declaration**:
> The baseline models in `app/ml/models/` (`risk_predictor.joblib` and `sensitivity_classifier.joblib`) were trained on synthetic demonstration datasets (`app/ml/training/synthetic_training_data.csv`) generated via `app/ml/training/generate_synthetic_data.py`.
>
> We do NOT claim these models predict future quantum hardware capabilities. The ML models predict organizational risk posture from available security telemetry.

### Retraining Instructions:
To retrain with real enterprise inventory data:
```bash
python -m app.ml.training.train_model
```
Model metadata, training timestamp, and evaluation metrics (accuracy, F1 macro, precision, recall) are automatically recorded in `app/ml/models/model_metadata.json`.

---

## 5. API Endpoints Reference

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/health` | Service health status and ML model warmup confirmation |
| `GET` | `/api/assets` | Filterable Cryptographic Bill of Materials (CBOM) inventory |
| `GET` | `/api/assets/{id}` | Granular asset profile with complete risk breakdown |
| `GET` | `/api/assets/{id}/risk` | Per-asset risk dimensions |
| `GET` | `/api/assets/{id}/recommendations`| Asset-specific PQC migration recommendations |
| `POST`| `/api/assets/analyze` | Submit and analyze asset (persists to DB) |
| `POST`| `/api/scan` | Execute full AI/ML scan pipeline on an asset |
| `GET` | `/api/dashboard/summary` | Executive dashboard KPI summary |
| `GET` | `/api/dashboard/risk-distribution` | Severity bucket breakdown |
| `GET` | `/api/dashboard/algorithms` | Cryptographic algorithm distribution counts |
| `GET` | `/api/dashboard/recent-findings` | Top critical risk assets |
| `GET` | `/api/dashboard/readiness` | PQC readiness scorecard and migration categories |
| `GET` | `/api/dashboard/ml-insights` | ML model telemetry and top feature importances |
| `GET` | `/api/risk/overview` | Organization risk overview |
| `GET` | `/api/hndl/overview` | HNDL exposure summary and vulnerable assets |
| `GET` | `/api/pqc/readiness` | PQC readiness overview and gaps |
| `GET` | `/api/recommendations` | Organization-wide PQC recommendations |
| `GET` | `/api/reports/quantum-risk` | Executive report package data |
| `GET` | `/api/settings` | Platform settings and risk weights |
| `PATCH`| `/api/settings` | Update platform settings and factor weights |
