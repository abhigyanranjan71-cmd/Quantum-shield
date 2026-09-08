"""
recommendation_engine.py
Intelligent cryptographic recommendation and data leakage prevention engine.
"""
from typing import Dict, Any, List
import uuid

def generate_data_leakage_safeguards(asset_data: Dict[str, Any], risk_assessment: Dict[str, Any], hndl_result: Dict[str, Any], pqc_status: Dict[str, Any]) -> Dict[str, Any]:
    """
    Synthesizes an elaborate, multi-phase Data Leakage & HNDL Prevention strategy tailored to the asset.
    """
    alg = str(asset_data.get("algorithm", "Unknown")).upper()
    sens = str(asset_data.get("sensitivity", "Low")).capitalize()
    exposure = str(asset_data.get("exposure", "Internal")).lower()
    lifetime = str(asset_data.get("confidentiality_lifetime_years", "10"))

    is_vuln = pqc_status.get("pqc_status") == "NOT_READY" or any(x in alg for x in ["RSA", "ECC", "ECDHE", "ECDSA", "DH"])
    target_alg = pqc_status.get("target_algorithm", "ML-KEM-768")

    # 1. Immediate Data Leakage Containment (0 - 30 Days)
    immediate = []
    if is_vuln and "internet" in exposure:
        immediate.append({
            "phase": "Immediate (0-30 Days)",
            "action": "Deploy Hybrid TLS 1.3 Termination with X25519 + ML-KEM-768",
            "priority": "P0 - Critical",
            "technical_detail": f"This asset is public-facing and uses {alg}. Adversaries running automated optical tap recording can harvest handshake traffic today. Deploy a reverse proxy (e.g. Envoy/NGINX with liboqs or BoringSSL) to enforce post-quantum hybrid key encapsulation on all inbound connections.",
            "leakage_risk_mitigated": "Prevents retrospective decryption of captured live network streams once CRQCs emerge."
        })
        immediate.append({
            "phase": "Immediate (0-30 Days)",
            "action": "Enforce Strict Perfect Forward Secrecy (PFS) & Hourly Session Key Rotation",
            "priority": "P1 - High",
            "technical_detail": "Eliminate static RSA private key decryptions across all backend links. Restrict session lifetime to <= 3600 seconds to minimize blast radius if an individual session key is ever solved.",
            "leakage_risk_mitigated": "Ensures compromise of a single long-term private key does not compromise historical recorded sessions."
        })
    elif is_vuln:
        immediate.append({
            "phase": "Immediate (0-30 Days)",
            "action": "Isolate Sensitive Endpoints via Zero-Trust Microsegmentation & mTLS",
            "priority": "P1 - High",
            "technical_detail": f"Enforce mutual TLS (mTLS) with short-lived certificates between internal microservices. Restrict access to {asset_data.get('name', 'this asset')} using strict security group boundaries and ephemeral IAM tokens.",
            "leakage_risk_mitigated": "Stops internal lateral movement and unauthorized passive sniffing across internal subnetworks."
        })

    if "AES-128" in alg:
        immediate.append({
            "phase": "Immediate (0-30 Days)",
            "action": "Re-encrypt Stored Data with AES-256-GCM / ChaCha20-Poly1305",
            "priority": "P1 - High",
            "technical_detail": "AES-128 provides only 64-bit quantum security under Grover's algorithm. Provision fresh 256-bit symmetric data encryption keys (DEKs) using a hardware security module (HSM) and trigger automated background re-encryption of data at rest.",
            "leakage_risk_mitigated": "Restores full 128-bit quantum security margin for persistent databases and cloud storage blobs."
        })

    # 2. Data Leakage & Exfiltration Defense (30 - 90 Days)
    exfiltration_defense = []
    if sens in ["Critical", "High"]:
        exfiltration_defense.append({
            "protocol": "Field-Level Tokenization & Enclave Decryption",
            "description": f"Tokenize all critical data fields (PII, PAN, biometrics, credentials) before they reach persistent storage. Plaintext fields must only exist within Hardware Security Enclaves (e.g. AWS Nitro / AMD SEV).",
            "impact": "Even if entire physical drive images or database dumps are stolen in a data breach today, adversaries obtain only pseudorandom tokens with zero mathematical correlation to plaintext."
        })
        exfiltration_defense.append({
            "protocol": "Cryptographic Key Lifecycle Automation & Envelope Encryption",
            "description": "Implement Key Management Interoperability Protocol (KMIP) with automated 90-day Key Encryption Key (KEK) rotation. Ensure separate master keys for each security domain.",
            "impact": "Limits exposure window and ensures compliance with NIST SP 800-57 guidelines."
        })

    # 3. Post-Quantum Cryptography Migration Path (90 - 180 Days)
    pqc_path = {
        "target_algorithm": target_alg,
        "standard_reference": "NIST FIPS 203 (ML-KEM) / FIPS 204 (ML-DSA) / FIPS 205 (SLH-DSA)",
        "deployment_architecture": "Hybrid Dual-Key Exchange (Classical + Lattice-Based)",
        "migration_phases": [
            {"step": "Phase 1: Cryptographic Discovery", "status": "Complete", "description": "Automated CBOM mapping of all cipher suites and key lengths."},
            {"step": "Phase 2: Staging Sandbox Benchmark", "status": "Ready to Start", "description": f"Benchmark latency overhead and packet MTU fragmentation for {target_alg} in non-production environments."},
            {"step": "Phase 3: Hybrid Production Rollout", "status": "Planned", "description": "Enable dual-signature/dual-KEM negotiation to guarantee backwards compatibility with legacy clients."},
            {"step": "Phase 4: Pure PQC & Legacy Decommissioning", "status": "Future", "description": "Deprecate classical RSA and ECC algorithms once all ecosystem peers support NIST PQC standards."}
        ]
    }

    return {
        "immediate_actions": immediate,
        "exfiltration_defense": exfiltration_defense,
        "pqc_migration_path": pqc_path,
        "summary": f"To prevent data leakage for {asset_data.get('name', 'this asset')}, execute immediate hybrid key encapsulation ({target_alg}) on traffic ingestion, enforce strict Perfect Forward Secrecy with hourly key rotation, and tokenize {sens} data at rest."
    }

def generate_recommendations(asset_data: Dict[str, Any], risk_assessment: Dict[str, Any], hndl_result: Dict[str, Any], pqc_status: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Generates a list of intelligent recommendations based on asset profile and assessments."""
    recs = []
    
    alg_raw = asset_data.get("algorithm", "Unknown")
    alg_upper = str(alg_raw).upper()
    sens = str(asset_data.get("sensitivity", "Low")).capitalize()
    lifetime = str(asset_data.get("confidentiality_lifetime_years", "0"))
    exposure = str(asset_data.get("exposure", "Offline")).lower()
    deps = asset_data.get("dependency_count", 0)
    
    is_vuln = pqc_status.get("pqc_status") == "NOT_READY" or any(x in alg_upper for x in ["RSA", "ECC", "ECDHE", "ECDSA", "DH"])
    target_alg = pqc_status.get("target_algorithm", "ML-KEM-768")
    
    # 1. Immediate algorithm migration
    if is_vuln and sens in ["Critical", "High"]:
        recs.append({
            "id": f"REC-{uuid.uuid4().hex[:6].upper()}",
            "priority": "IMMEDIATE",
            "category": "Data Leakage Prevention",
            "title": f"Migrate {alg_raw} to {target_alg} (NIST FIPS Standard)",
            "description": f"This asset handles {sens} sensitivity data protected with {alg_raw}. Under Shor's algorithm, all historical ciphertexts can be decrypted once a CRQC is operational. Immediate migration to {target_alg} is required.",
            "rationale": "High sensitivity data with long confidentiality requirements represents immediate HNDL data breach liability.",
            "effort": "HIGH",
            "impact": "CRITICAL",
            "steps": [
                "Deploy hybrid key exchange (e.g., X25519 + ML-KEM-768) to prevent passive recording leakage.",
                "Implement Perfect Forward Secrecy (PFS) with hourly session key rotation.",
                "Conduct automated regression testing for increased ciphertext size overhead.",
                "Enforce mutual TLS (mTLS) with quantum-resistant certificates across service boundaries."
            ]
        })
        
    # 2. Hybrid cryptography deployment
    if is_vuln and _is_long_lifetime(lifetime):
        recs.append({
            "id": f"REC-{uuid.uuid4().hex[:6].upper()}",
            "priority": "HIGH",
            "category": "Hybrid Cryptography",
            "title": "Deploy Hybrid Dual-Layer Encryption",
            "description": f"Due to the {lifetime} confidentiality lifetime of this data, deploy a hybrid envelope scheme combining classical AES-256 with {target_alg}.",
            "rationale": "Long-lived data intercepted today will remain valuable to adversaries decades into the future.",
            "effort": "HIGH",
            "impact": "HIGH",
            "steps": [
                "Establish dual-KEM negotiation protocol in API and transport layers.",
                "Update cryptographic libraries to FIPS 203 compliant releases.",
                "Execute phased rollout across ingestion pipelines."
            ]
        })
        
    # 3. Upgrade AES-128
    if "AES-128" in alg_upper:
        recs.append({
            "id": f"REC-{uuid.uuid4().hex[:6].upper()}",
            "priority": "MODERATE",
            "category": "Algorithm Migration",
            "title": "Upgrade from AES-128 to AES-256-GCM",
            "description": "AES-128 provides only 64 bits of quantum security under Grover's algorithm. Upgrade all keys to AES-256-GCM.",
            "rationale": "Grover's algorithm halves symmetric security margins. AES-256 restores a 128-bit quantum security margin.",
            "effort": "LOW",
            "impact": "MODERATE",
            "steps": [
                "Generate fresh 256-bit Key Encryption Keys (KEKs) in HSM.",
                "Trigger automated background re-encryption of data at rest.",
                "Rotate all active data encryption keys."
            ]
        })
        
    # 4. TLS hybrid mode recommendation
    if "internet" in exposure and is_vuln:
        recs.append({
            "id": f"REC-{uuid.uuid4().hex[:6].upper()}",
            "priority": "HIGH",
            "category": "Network Intercept Defense",
            "title": "Enable Edge Post-Quantum TLS 1.3 Termination",
            "description": "Internet-facing ingress points are subject to passive telecommunications tapping. Configure edge reverse proxies with hybrid PQC cipher suites.",
            "rationale": "Prevents nation-state optical tap recording systems from capturing session keys.",
            "effort": "MODERATE",
            "impact": "HIGH",
            "steps": [
                "Enable X25519MLKEM768 in edge load balancers and CDNs.",
                "Disable all legacy non-PFS cipher suites (e.g., static RSA key exchange).",
                "Verify zero performance degradation under peak load."
            ]
        })
        
    # 5. Crypto-agility
    recs.append({
        "id": f"REC-{uuid.uuid4().hex[:6].upper()}",
        "priority": "LOW",
        "category": "Architecture",
        "title": "Implement Cryptographic Agility Framework",
        "description": "Abstract all cryptographic algorithm references into a modular service layer to enable plug-and-play cipher updates.",
        "rationale": "PQC standards and hardware accelerations will evolve rapidly over the next 5 years.",
        "effort": "MODERATE",
        "impact": "HIGH",
        "steps": [
            "Audit source code for hardcoded algorithm constants.",
            "Implement standardized crypto provider interface.",
            "Establish automated cryptographic posture testing in CI/CD."
        ]
    })
    
    return recs

def _is_long_lifetime(lifetime: Any) -> bool:
    if isinstance(lifetime, str):
        lt_str = lifetime.lower()
        return "20" in lt_str or "10" in lt_str or "indefinite" in lt_str
    elif isinstance(lifetime, (int, float)):
        return float(lifetime) >= 10
    return False

def generate_org_recommendations(assets: List[Dict[str, Any]], org_risk: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Generates organization-level recommendations based on aggregated assets and risk."""
    recs = []
    
    recs.append({
        "id": f"REC-ORG-{uuid.uuid4().hex[:6].upper()}",
        "priority": "IMMEDIATE",
        "category": "Data Leakage Defense",
        "title": "Implement Enterprise-Wide Hybrid PQC Key Exchange",
        "description": "Mandate post-quantum hybrid TLS 1.3 (X25519 + ML-KEM-768) across all public APIs and partner gateways to neutralize Harvest Now, Decrypt Later campaigns.",
        "rationale": "Public data transit is actively intercepted today; hybrid key exchange protects captured ciphertexts retrospectively.",
        "effort": "HIGH",
        "impact": "CRITICAL",
        "steps": ["Update ingress API gateways", "Mandate PQC cipher suites in corporate PKI", "Conduct traffic audit"]
    })
    
    recs.append({
        "id": f"REC-ORG-{uuid.uuid4().hex[:6].upper()}",
        "priority": "HIGH",
        "category": "Discovery & Governance",
        "title": "Establish Continuous Cryptographic Bill of Materials (CBOM)",
        "description": "Integrate automated cryptographic discovery into CI/CD pipelines to detect hardcoded legacy ciphers before deployment.",
        "rationale": "Shadow cryptography introduces unmonitored quantum vulnerabilities.",
        "effort": "MODERATE",
        "impact": "HIGH",
        "steps": ["Deploy static analysis scanners in GitHub Actions", "Maintain live CBOM inventory", "Set automated risk threshold alerts"]
    })
    
    return recs
