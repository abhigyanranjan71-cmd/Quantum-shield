import { Asset } from '../models/Asset.js';
import { securityEngine } from './securityEngineClient.js';

export async function getPQCReadinessReport(organizationId) {
  const assets = await Asset.find({ organizationId }).lean();

  if (assets.length === 0) {
    return {
      pqcReadiness: 0,
      status: 'NOT_STARTED',
      totalAssets: 0,
      quantumVulnerable: 0,
      pqcReady: 0,
      categoryReadiness: {},
      recommendations: ['Register assets in your inventory to evaluate PQC readiness.']
    };
  }

  // Format assets for Python security engine bulk readiness evaluation
  const enginePayload = assets.map(a => ({
    algorithm: a.algorithm,
    crypto_use_case: a.cryptoUseCase,
    sensitivity: a.sensitivity,
    exposure: a.exposure
  }));

  const readiness = await securityEngine.assessPQCReadiness(enginePayload);

  // Curated PQC transition recommendations
  const roadmapSteps = [
    {
      phase: 'Phase 1: Discovery & CBOM Audit (Current)',
      status: 'In Progress',
      focus: 'Complete cryptographic asset inventory across public domains, APIs, and databases.'
    },
    {
      phase: 'Phase 2: Hybrid Ingress Rollout (0-6 Months)',
      status: 'Planned',
      focus: 'Deploy dual-key exchange (X25519 + ML-KEM-768) on edge reverse proxies and public TLS endpoints.'
    },
    {
      phase: 'Phase 3: Digital Signature Transition (6-18 Months)',
      status: 'Planned',
      focus: 'Migrate PKI root trust stores and token signing services to ML-DSA-65 (NIST FIPS 204).'
    },
    {
      phase: 'Phase 4: Pure PQC & Legacy Decommissioning (18+ Months)',
      status: 'Planned',
      focus: 'Deprecate classical RSA and ECC cipher suites across internal microservices.'
    }
  ];

  return {
    ...readiness,
    roadmapSteps
  };
}
