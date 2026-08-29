import { DashboardSummary, RiskDistribution, AlgorithmUsage } from '@/types';

export const mockDashboardSummary: DashboardSummary = {
  overallScore: 42,
  overallLabel: 'NEEDS ATTENTION',
  totalAssets: 1247,
  encryptedAssets: 982,
  criticalRisks: 21,
  highRisks: 86,
  pqcCandidates: 107,
  trends: {
    totalAssets: 5,
    encryptedAssets: 8,
    criticalRisks: -2,
    highRisks: -5,
    pqcCandidates: 12,
  },
};

export const mockRiskDistribution: RiskDistribution[] = [
  { level: 'low', count: 850, label: 'Low Risk' },
  { level: 'medium', count: 290, label: 'Medium Risk' },
  { level: 'high', count: 86, label: 'High Risk' },
  { level: 'critical', count: 21, label: 'Critical Risk' },
];

export const mockAlgorithmUsage: AlgorithmUsage[] = [
  { algorithm: 'AES-256', count: 620 },
  { algorithm: 'RSA-2048', count: 215 },
  { algorithm: 'AES-128', count: 180 },
  { algorithm: 'ECC', count: 145 },
  { algorithm: 'SHA-256', count: 65 },
  { algorithm: 'Unknown', count: 22 },
];
