import { calculateDeterministicRisk, RiskFactorsInput } from './riskEngine.js';

export interface TimelineEvent {
  label: string;
  description: string;
  type: 'current' | 'warning' | 'danger';
}

export interface SimulationResponse {
  currentRisk: 'low' | 'medium' | 'high' | 'critical';
  futureRiskClassification: 'low' | 'medium' | 'high' | 'critical';
  migrationPriority: 'low' | 'moderate' | 'high' | 'immediate';
  currentScore: number;
  futureScore: number;
  factors: string[];
  timelineEvents: TimelineEvent[];
  explanation: string;
}

export function runFutureRiskSimulation(input: RiskFactorsInput): SimulationResponse {
  const currentRiskResult = calculateDeterministicRisk(input);
  const currentScore = currentRiskResult.overallScore;

  // Quantum future acceleration factor based on cipher type & lifespan
  let futureScoreDelta = 0;
  const isAsymmetric = input.algorithm.includes('RSA') || input.algorithm === 'ECC';
  const isAes128 = input.algorithm === 'AES-128';

  if (isAsymmetric) {
    // Under CRQC conditions, classical asymmetric algorithms are completely broken (score increases to critical)
    futureScoreDelta = Math.max(15, 95 - currentScore);
  } else if (isAes128) {
    futureScoreDelta = 25;
  } else if (input.algorithm === 'Unknown') {
    futureScoreDelta = 30;
  } else {
    futureScoreDelta = 5; // Quantum resilient (AES-256)
  }

  const futureScore = Math.min(100, currentScore + futureScoreDelta);

  let futureRiskClassification: 'low' | 'medium' | 'high' | 'critical';
  if (futureScore <= 24) futureRiskClassification = 'low';
  else if (futureScore <= 49) futureRiskClassification = 'medium';
  else if (futureScore <= 74) futureRiskClassification = 'high';
  else futureRiskClassification = 'critical';

  let migrationPriority: 'low' | 'moderate' | 'high' | 'immediate';
  if (futureScore >= 75 || (isAsymmetric && currentRiskResult.sensitivityRisk >= 15)) {
    migrationPriority = 'immediate';
  } else if (futureScore >= 50) {
    migrationPriority = 'high';
  } else if (futureScore >= 25) {
    migrationPriority = 'moderate';
  } else {
    migrationPriority = 'low';
  }

  const factors: string[] = [
    `Current Algorithm (${input.algorithm}): ${isAsymmetric ? 'Vulnerable to Shor\'s algorithm' : isAes128 ? 'Reduced 64-bit quantum entropy under Grover\'s algorithm' : 'Quantum-resistant symmetric construction'}`,
    `Confidentiality Lifetime (${input.lifetime}): Determines active harvest-and-store window for external adversaries`,
    `Data Sensitivity (${input.sensitivity}): Dictates severity of future plaintext disclosure impact`,
    `Exposure Level (${input.exposure}): Governs ease of passive network interception and data retention`
  ];

  const timelineEvents: TimelineEvent[] = [
    {
      label: 'TODAY: Data Encrypted & Transmitted',
      description: `Asset protected with classical ${input.algorithm} (${input.keySize} bits) across ${input.exposure} exposure boundary.`,
      type: 'current'
    },
    {
      label: 'HARVEST: Adversaries Intercept & Archive Ciphertext',
      description: `State actors and automated intercept systems collect encrypted packets for bulk storage (Harvest Now, Decrypt Later).`,
      type: 'warning'
    },
    {
      label: 'RETENTION: Ciphertext Stored for Longevity Window',
      description: `Data remains archived during its required ${input.lifetime} confidentiality lifetime.`,
      type: 'warning'
    },
    {
      label: 'ADVANCE: Cryptographically Relevant Quantum Computer (CRQC) Matures',
      description: `Quantum hardware reaches fault-tolerant physical qubit thresholds required for Shor's / Grover's factorization.`,
      type: 'danger'
    },
    {
      label: 'EXPOSURE: Classical Protection Becomes Insufficient',
      description: isAsymmetric
        ? `Adversary runs Shor's algorithm to factor private keys, resulting in retrospective bulk plaintext exposure.`
        : isAes128
        ? `Grover's algorithm reduces key search complexity, making targeted decryption feasible.`
        : `AES-256 maintains 128-bit quantum security; ciphertext remains secure.`,
      type: isAsymmetric || isAes128 ? 'danger' : 'current'
    }
  ];

  const explanation = `Scenario simulation models the risk trajectory of ${input.algorithm} over a ${input.lifetime} secrecy window. Under a future Cryptographically Relevant Quantum Computer (CRQC) threat model, the security score escalates from ${currentScore}/100 to ${futureScore}/100, necessitating ${migrationPriority.toUpperCase()} migration prioritization.`;

  return {
    currentRisk: currentRiskResult.riskLevel,
    futureRiskClassification,
    migrationPriority,
    currentScore,
    futureScore,
    factors,
    timelineEvents,
    explanation
  };
}
