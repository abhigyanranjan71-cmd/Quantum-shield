export interface RiskFactorsInput {
  algorithm: string;
  keySize: number;
  sensitivity: string;
  lifetime: string;
  exposure: string;
}

export interface RiskFactorsOutput {
  cryptoRisk: number;       // Max 40
  sensitivityRisk: number;  // Max 25
  lifetimeRisk: number;     // Max 20
  exposureRisk: number;     // Max 15
  overallScore: number;     // 0 - 100
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  recommendation: string;
  explanation: string;
}

export function calculateDeterministicRisk(input: RiskFactorsInput): RiskFactorsOutput {
  const { algorithm, keySize, sensitivity, lifetime, exposure } = input;

  // 1. Cryptographic Risk (Max: 40)
  // Classical public-key cryptography (RSA, ECC) is broken by Shor's algorithm (CRQC)
  // Symmetric ciphers (AES-128) are weakened by Grover's algorithm
  let cryptoRisk = 0;
  switch (algorithm) {
    case 'RSA-2048':
      cryptoRisk = 35;
      break;
    case 'RSA-3072':
      cryptoRisk = 28;
      break;
    case 'ECC':
      cryptoRisk = 36;
      break;
    case 'AES-128':
      cryptoRisk = 18;
      break;
    case 'AES-256':
      cryptoRisk = 4;
      break;
    case 'SHA-256':
      cryptoRisk = 3;
      break;
    case 'Unknown':
    default:
      cryptoRisk = 30;
      break;
  }

  // Key size adjustments
  if (algorithm.includes('RSA') && keySize < 2048) cryptoRisk = Math.min(40, cryptoRisk + 5);
  if (algorithm === 'AES-128' && keySize < 128) cryptoRisk = Math.min(40, cryptoRisk + 8);

  // 2. Sensitivity Risk (Max: 25)
  let sensitivityRisk = 0;
  const sensLower = sensitivity.toLowerCase();
  switch (sensLower) {
    case 'critical':
      sensitivityRisk = 25;
      break;
    case 'high':
      sensitivityRisk = 18;
      break;
    case 'medium':
      sensitivityRisk = 12;
      break;
    case 'low':
    default:
      sensitivityRisk = 5;
      break;
  }

  // 3. Confidentiality Lifetime Risk (Max: 20)
  // Mosca's Theorem: If lifetime exceeds time to CRQC (Harvest Now, Decrypt Later)
  let lifetimeRisk = 0;
  const lifeLower = lifetime.toLowerCase();
  if (lifeLower.includes('20+') || lifeLower.includes('indefinite') || lifeLower === 'forever') {
    lifetimeRisk = 20;
  } else if (lifeLower.includes('10-20') || lifeLower.includes('10 years') || lifeLower === 'years_10') {
    lifetimeRisk = 16;
  } else if (lifeLower.includes('5-10') || lifeLower.includes('5 years') || lifeLower === 'years_5') {
    lifetimeRisk = 11;
  } else if (lifeLower.includes('1-5') || lifeLower.includes('1 year') || lifeLower === 'years_1') {
    lifetimeRisk = 6;
  } else {
    lifetimeRisk = 2; // < 1 year / short
  }

  // 4. Exposure Level Risk (Max: 15)
  let exposureRisk = 0;
  const expLower = exposure.toLowerCase();
  if (expLower.includes('internet') || expLower.includes('public') || expLower === 'public') {
    exposureRisk = 14;
  } else if (expLower.includes('cloud') || expLower === 'external') {
    exposureRisk = 10;
  } else if (expLower.includes('internal')) {
    exposureRisk = 6;
  } else {
    exposureRisk = 2; // offline
  }

  // Overall Score (0-100)
  const overallScore = Math.min(100, Math.max(0, Math.round(cryptoRisk + sensitivityRisk + lifetimeRisk + exposureRisk)));

  // Risk Tier
  let riskLevel: 'low' | 'medium' | 'high' | 'critical';
  if (overallScore <= 24) riskLevel = 'low';
  else if (overallScore <= 49) riskLevel = 'medium';
  else if (overallScore <= 74) riskLevel = 'high';
  else riskLevel = 'critical';

  // Deterministic Recommendation
  let recommendation = '';
  if (algorithm.includes('RSA') || algorithm === 'ECC') {
    if (riskLevel === 'critical' || riskLevel === 'high') {
      recommendation = 'Prioritize immediate migration planning toward standardized post-quantum mechanisms (ML-KEM for key encapsulation, ML-DSA/SLH-DSA for signatures).';
    } else {
      recommendation = 'Schedule post-quantum migration assessment and monitor crypto-agility roadmaps for NIST PQC transitions.';
    }
  } else if (algorithm === 'AES-128') {
    recommendation = 'Upgrade symmetric encryption to AES-256 to guarantee 128-bit post-quantum security margin against Grover\'s search algorithm.';
  } else if (algorithm === 'AES-256') {
    recommendation = 'Maintain current implementation; AES-256 provides robust quantum resistance against Grover\'s algorithm.';
  } else if (algorithm === 'SHA-256') {
    recommendation = 'Algorithm remains quantum-resilient. Upgrade to SHA-384 or SHA-512 for heightened collision resistance margins if required by policy.';
  } else {
    recommendation = 'Perform cryptographic asset discovery to identify underlying ciphers and assess post-quantum vulnerability.';
  }

  // Technical Explanation
  let explanation = '';
  if (algorithm.includes('RSA') || algorithm === 'ECC') {
    explanation = `This asset relies on classical public-key cryptography (${algorithm}) which is theoretically vulnerable to polynomial-time factorization and discrete log solving via Shor's algorithm on a cryptographically relevant quantum computer (CRQC). Given the ${sensitivity} sensitivity and confidentiality requirement of ${lifetime}, this asset is a prime target for 'Harvest Now, Decrypt Later' (HNDL) data collection.`;
  } else if (algorithm === 'AES-128') {
    explanation = `This asset uses AES-128. While symmetric ciphers are not broken by Shor's algorithm, Grover's algorithm reduces effective security from 128 to 64 bits of entropy against quantum adversaries, requiring proactive upgrade to AES-256 for high-longevity data.`;
  } else {
    explanation = `This asset utilizes ${algorithm} which maintains adequate quantum resistance under current threat models, provided key management and implementation agility are preserved.`;
  }

  return {
    cryptoRisk,
    sensitivityRisk,
    lifetimeRisk,
    exposureRisk,
    overallScore,
    riskLevel,
    recommendation,
    explanation
  };
}
