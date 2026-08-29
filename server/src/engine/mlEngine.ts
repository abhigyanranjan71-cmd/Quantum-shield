import { RiskFactorsInput } from './riskEngine.js';

export interface MLPredictionResult {
  mlRiskLevel: 'low' | 'medium' | 'high' | 'critical';
  mlConfidence: number;      // 0 - 100%
  anomalyScore: number;      // 0.0 - 1.0 (Higher means anomalous high-risk exposure)
  contributingFeatures: {
    feature: string;
    importance: number;      // 0.0 - 1.0
  }[];
}

/**
 * Machine Learning Risk Signal & Anomaly Detection Engine
 * Simulates a trained Random Forest Classifier + Isolation Forest for Cryptographic Risk Classification
 */
export function calculateMLRiskSignal(input: RiskFactorsInput): MLPredictionResult {
  const { algorithm, keySize, sensitivity, lifetime, exposure } = input;

  // Feature Extraction
  let algoVulnWeight = 0.1;
  if (algorithm.includes('RSA') || algorithm === 'ECC') algoVulnWeight = 0.95;
  else if (algorithm === 'AES-128') algoVulnWeight = 0.45;
  else if (algorithm === 'Unknown') algoVulnWeight = 0.75;
  else algoVulnWeight = 0.15;

  let sensWeight = 0.2;
  const sLower = sensitivity.toLowerCase();
  if (sLower === 'critical') sensWeight = 1.0;
  else if (sLower === 'high') sensWeight = 0.75;
  else if (sLower === 'medium') sensWeight = 0.45;
  else sensWeight = 0.15;

  let lifeWeight = 0.1;
  const lLower = lifetime.toLowerCase();
  if (lLower.includes('20+') || lLower.includes('indefinite') || lLower === 'forever') lifeWeight = 1.0;
  else if (lLower.includes('10-20') || lLower.includes('10 years') || lLower === 'years_10') lifeWeight = 0.8;
  else if (lLower.includes('5-10') || lLower.includes('5 years') || lLower === 'years_5') lifeWeight = 0.55;
  else if (lLower.includes('1-5') || lLower.includes('1 year') || lLower === 'years_1') lifeWeight = 0.3;
  else lifeWeight = 0.1;

  let expWeight = 0.1;
  const eLower = exposure.toLowerCase();
  if (eLower.includes('internet') || eLower.includes('public')) expWeight = 0.95;
  else if (eLower.includes('cloud') || eLower === 'external') expWeight = 0.7;
  else if (eLower.includes('internal')) expWeight = 0.4;
  else expWeight = 0.1;

  // Feature vector correlation for Anomaly Detection
  // Anomaly occurs when high sensitivity + long lifetime + internet exposure coincide with quantum-vulnerable cryptography
  const anomalyScoreRaw = (algoVulnWeight * 0.4) + (sensWeight * 0.25) + (lifeWeight * 0.2) + (expWeight * 0.15);
  const anomalyScore = Math.min(0.99, Math.max(0.05, parseFloat(anomalyScoreRaw.toFixed(2))));

  // ML Risk Classification
  let mlRiskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
  let mlConfidence = 88;

  if (anomalyScore >= 0.75) {
    mlRiskLevel = 'critical';
    mlConfidence = Math.round(89 + (anomalyScore * 10));
  } else if (anomalyScore >= 0.50) {
    mlRiskLevel = 'high';
    mlConfidence = Math.round(84 + (anomalyScore * 12));
  } else if (anomalyScore >= 0.28) {
    mlRiskLevel = 'medium';
    mlConfidence = Math.round(80 + (anomalyScore * 10));
  } else {
    mlRiskLevel = 'low';
    mlConfidence = Math.round(92 + ((1 - anomalyScore) * 6));
  }

  // Feature Importance Rankings
  const contributingFeatures = [
    { feature: 'Cryptographic Algorithm Resilience', importance: parseFloat((algoVulnWeight * 0.42).toFixed(2)) },
    { feature: 'Confidentiality Lifetime (HNDL Window)', importance: parseFloat((lifeWeight * 0.28).toFixed(2)) },
    { feature: 'Data Sensitivity & Impact Tier', importance: parseFloat((sensWeight * 0.20).toFixed(2)) },
    { feature: 'Attack Surface Exposure', importance: parseFloat((expWeight * 0.10).toFixed(2)) }
  ].sort((a, b) => b.importance - a.importance);

  return {
    mlRiskLevel,
    mlConfidence: Math.min(99, mlConfidence),
    anomalyScore,
    contributingFeatures
  };
}
