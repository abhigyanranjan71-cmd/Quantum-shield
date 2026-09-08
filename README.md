# QuantumShield 🛡️⚛️
### Full-Stack Post-Quantum Cryptography (PQC) & Harvest Now, Decrypt Later (HNDL) Intelligence Platform

[![DevJam Hackathon](https://img.shields.io/badge/DevJam-Hackathon%20Project-8A2BE2?style=for-the-badge&logo=rocket&logoColor=white)](https://github.com/abhigyanranjan71-cmd/Quantum-shield)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://mongodb.com)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com)
[![NIST Standards](https://img.shields.io/badge/NIST_PQC-FIPS_203%2F204%2F205-0A3A60?style=for-the-badge)](https://csrc.nist.gov/projects/post-quantum-cryptography)
[![Tests](https://img.shields.io/badge/Tests-116%2F116_Passing-success?style=for-the-badge&logo=pytest&logoColor=white)](#testing--verification)

---

## 📌 Overview

Born out of the **DevJam Hackathon**, **QuantumShield** is an enterprise-grade cybersecurity platform that enables organizations to audit their **Cryptographic Bill of Materials (CBOM)**, evaluate exposure to **Harvest Now, Decrypt Later (HNDL)** attacks, and execute a structured migration to finalized **NIST Post-Quantum Cryptography standards**.

Today, nation-states and sophisticated adversaries are actively capturing encrypted network traffic and archiving it in mass surveillance data lakes. When a **Cryptanalytically Relevant Quantum Computer (CRQC)** emerges, Shor's algorithm will compromise all classical asymmetric cryptography (RSA, ECC, Diffie-Hellman) in polynomial time. 

Under **Mosca's Theorem**:
$$\text{If } (X + Y > Z) \implies \text{Data is already compromised today.}$$
*(where $X$ = Data Confidentiality Shelf-Life, $Y$ = Infrastructure Migration Lead Time, and $Z$ = Time until CRQC arrival).*

QuantumShield provides automated cryptographic visibility, live TLS socket inspection with anti-SSRF defenses, deterministic 5-factor risk scoring, and prioritized PQC migration roadmaps.

---

## 🏛️ System Architecture

QuantumShield is engineered using a **decoupled, polyglot microservices architecture** that separates high-concurrency enterprise web I/O from compute-intensive cryptographic telemetry and statistical machine learning:

```
                           ┌──────────────────────────────────────────────┐
                           │          React 18 + Vite Frontend            │
                           │   (Tailwind CSS, Recharts, Lucide Icons)     │
                           │              Port 5173 / 3000                │
                           └──────────────────────┬───────────────────────┘
                                                  │
                                                  │ REST APIs + JWT Auth
                                                  ▼
                           ┌──────────────────────────────────────────────┐
                           │         Node.js + Express Main API           │
                           │    (RBAC, Zod Validation, Rate Limiting)     │
                           │                   Port 5000                  │
                           └──────────────┬────────────────┬──────────────┘
                                          │                │
            JSON Mongoose ODM Connections │                │ HTTP Microservice RPC
                                          ▼                ▼
┌───────────────────────────────────────────┐    ┌───────────────────────────────────────────┐
│              MongoDB 7.0                  │    │      Python FastAPI Security Engine       │
│  (Polymorphic CBOM, Evidence Ledgers,     │    │   (Deterministic 5-Factor Risk v1.1,      │
│   Scan History, Multi-Tenant Orgs)        │    │    SSRF-Hardened TLS Scanner, NIST PQC,   │
│                 Port 27017                │    │    Scikit-Learn ML Sensitivity Models)    │
│                                           │    │                 Port 5001                 │
└───────────────────────────────────────────┘    └───────────────────────────────────────────┘
```

---

## 🚀 Key Features

* **📦 Cryptographic Bill of Materials (CBOM) Inventory**:
  * Unified cataloging of enterprise keys, certificates, ciphers, and key encapsulation methods across APIs, databases, and microservices.
  * Native document model in MongoDB preserving rich, polymorphic X.509 chains, SAN extensions, and factor ledgers.
* **⚡ Deterministic 5-Factor Quantum Risk Engine (Spec v1.1)**:
  * Mathematical evaluation bounded $[0, 100]$:
    $$\text{RiskScore} = \text{round}\left(w_c C + w_s S + w_l L + w_e E + w_b B\right)$$
  * Weights: Algorithm Vulnerability ($35\%$), Data Sensitivity ($25\%$), Confidentiality Lifetime ($20\%$), Exposure Surface ($10\%$), and Blast Radius ($10\%$).
* **🛡️ SSRF-Hardened Live TLS Scanner**:
  * Safely interrogates external TLS/X.509 endpoints and checks cipher suites in real time.
  * **Anti-SSRF Shield**: Resolves target hostnames against reserved CIDR ranges, blocking private subnets (RFC 1918), loopback, link-local, and cloud metadata endpoints (`169.254.169.254`), with strict port whitelisting (`[443, 4433, 8443, 9443]`).
* **📜 NIST Post-Quantum Standards Advisory**:
  * Maps classical ciphers directly to finalized NIST PQC standards:
    * **FIPS 203**: ML-KEM (Kyber) for Key Encapsulation.
    * **FIPS 204**: ML-DSA (Dilithium) for Digital Signatures.
    * **FIPS 205**: SLH-DSA (SPHINCS+) for Stateless Hash-Based Signatures.
  * Formulates hybrid transition strategies (`X25519 + ML-KEM-768`).
* **⏳ Future Risk Simulator (Mosca’s Theorem)**:
  * Interactive projection modeling the exact horizon where historical intercepted ciphertext becomes decryptable by quantum adversaries.
* **🤖 Explainability & Machine Learning**:
  * Scikit-learn Random Forest and Gradient Boosting models assist in predicting asset sensitivity and flagging cryptographic anomalies.
  * Generates an **Evidence Ledger** for every asset, making every risk assessment transparent and audit-ready.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript/JavaScript, Tailwind CSS, Recharts, Lucide Icons |
| **Main Backend** | Node.js (v20+), Express.js, JWT Authentication, RBAC (`ADMIN`, `SECURITY_ENGINEER`, `AUDITOR`), Zod Schema Validation, Helmet, Rate Limiting |
| **Database** | MongoDB 7.0, Mongoose ODM |
| **Security Microservice** | Python 3.11+, FastAPI, Pydantic, Scikit-learn, Cryptography, Socket-level TLS |
| **DevOps & Containers** | Docker, Docker Compose, Nginx (Alpine Multi-Stage), Healthchecks |
| **Testing** | Pytest (Python 116 tests), Node.js Native Test Runner (Integration suites) |

---

## 🚦 Quickstart & Installation

### Option 1: One-Command Docker Compose (Recommended)

Ensure [Docker](https://www.docker.com/) and [Docker Compose](https://docs.docker.com/compose/) are installed:

```bash
# Clone the repository
git clone https://github.com/abhigyanranjan71-cmd/Quantum-shield.git
cd Quantum-shield

# Copy environment variables
cp .env.example .env

# Build and start all 4 services
docker-compose up --build -d
```

Access the services:
* **Web Dashboard**: [http://localhost:3000](http://localhost:3000)
* **Backend REST API**: [http://localhost:5000](http://localhost:5000)
* **Security Microservice**: [http://localhost:5001](http://localhost:5001)
* **MongoDB**: `localhost:27017`

---

### Option 2: Local Development Setup

#### 1. Prerequisites
* Node.js v18+ & npm
* Python 3.11+
* Local MongoDB instance running on port `27017`

#### 2. Start Python Security Engine
```bash
cd security-engine
pip install -r requirements.txt
python app/main.py
# Runs on http://127.0.0.1:5001
```

#### 3. Start Node.js Application Server
```bash
cd ../backend
npm install
npm run start
# Runs on http://127.0.0.1:5000
```

#### 4. Start React Frontend
```bash
cd ..
npm install
npm run dev
# Runs on http://127.0.0.1:5173
```

#### 🔑 Demo Credentials
* **Email**: `admin@quantumshield.demo`
* **Password**: `password123`
* **Role**: `ADMIN`

---

## 🧪 Testing & Verification

QuantumShield maintains rigorous test coverage across both microservices:

### 1. Python Security Microservice (Pytest)
```bash
python -m pytest security-engine/tests/ -v
```
```
============================= test session starts ==============================
collected 116 items

security-engine/tests/test_risk_engine.py::test_math_boundaries PASSED
security-engine/tests/test_risk_engine.py::test_ssrf_blocked_ips PASSED
security-engine/tests/test_pqc_advisor.py::test_nist_fips_mapping PASSED
security-engine/tests/test_ai_layer.py::test_sensitivity_classifier PASSED
...
====================== 116 passed, 0 failed in 22.50s ==========================
```

### 2. Node.js Backend Integration Tests
```bash
cd backend
npm test
```
```
✔ 1. Backend Server Health Check (32.6ms)
✔ 2. Authentication System & RBAC (486.7ms)
✔ 3. CBOM Inventory Management (243.6ms)
✔ 4. Future Risk Simulation (Mosca Horizon) (255.1ms)
✔ 5. PQC Migration Recommendations (NIST Standards) (239.8ms)
ℹ pass 5, fail 0
```

---

## 🎓 Core Interview & Technical Concepts

If discussing this project in technical interviews, keep these foundational principles in mind:

1. **Shor’s vs. Grover’s Algorithm**:
   * *Shor’s Algorithm* ($\mathcal{O}((\log N)^2 \log \log N)$): Solves prime factorization and discrete logarithms in polynomial time, completely breaking RSA, ECC, and Diffie-Hellman.
   * *Grover’s Algorithm* ($\mathcal{O}(\sqrt{N})$): Provides a quadratic speedup for unstructured search. Symmetric algorithms survive by doubling key lengths (AES-256 retains 128-bit quantum security).
2. **Why a Polyglot Microservice Architecture?**:
   * Separates high-frequency, I/O-bound web traffic (Node.js/Express) from CPU-intensive cryptographic telemetry and ML models (Python/FastAPI).
   * Ensures the mathematical scoring engine can be verified independently with zero web framework side effects.
3. **Why MongoDB for CBOM?**:
   * Cryptographic assets are polymorphic: X.509 certificate chains, database TDE configs, and API cipher suites require semi-structured flexibility that traditional relational tables struggle to represent without excessive JOINs.
4. **Hybrid Post-Quantum Cryptography**:
   * QuantumShield recommends deploying dual key exchange (`X25519 + ML-KEM-768`). This ensures defense-in-depth: if either algorithm is compromised, confidentiality remains guaranteed.

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

Developed with passion during the **DevJam Hackathon** 🚀.
