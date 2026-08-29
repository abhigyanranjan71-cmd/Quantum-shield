export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type AssetType = 'database' | 'document' | 'backup' | 'application' | 'api' | 'certificate' | 'cloud_storage' | 'other';
export type Algorithm = 'RSA-2048' | 'RSA-3072' | 'ECC' | 'AES-128' | 'AES-256' | 'SHA-256' | 'Unknown';
export type Sensitivity = 'low' | 'medium' | 'high' | 'critical';
export type Lifetime = '<1 year' | '1-5 years' | '5-10 years' | '10-20 years' | '20+ years' | 'indefinite';
export type Exposure = 'offline' | 'internal' | 'cloud' | 'internet' | 'public';
export type ScanStatus = 'completed' | 'in_progress' | 'failed';

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  organization: {
    id: string;
    name: string;
    industry: string;
  };
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  size: string;
  algorithm: Algorithm;
  keySize: number;
  sensitivity: Sensitivity;
  lifetime: Lifetime;
  exposure: Exposure;
  cryptoRisk: number;
  sensitivityRisk: number;
  lifetimeRisk: number;
  exposureRisk: number;
  overallScore: number;
  riskLevel: RiskLevel;
  recommendation: string;
  explanation: string;
  createdAt: string;

  // ML Risk Signal Fields
  mlRiskLevel?: RiskLevel | string;
  mlConfidence?: number;
  anomalyScore?: number;
  mlFeatures?: string;

  // Gemini AI Threat Intelligence
  aiSummary?: string;
  aiWhyRisky?: string;
  aiKeyFindings?: string;
  preventionStrategies?: string[];
}

export interface DashboardSummary {
  overallScore: number;
  overallLabel: string;
  totalAssets: number;
  encryptedAssets: number;
  criticalRisks: number;
  highRisks: number;
  pqcCandidates: number;
  trends: {
    totalAssets: number;
    encryptedAssets: number;
    criticalRisks: number;
    highRisks: number;
    pqcCandidates: number;
  };
}

export interface RiskDistribution {
  level: RiskLevel;
  count: number;
  label: string;
}

export interface AlgorithmUsage {
  algorithm: string;
  count: number;
}

export interface ScanHistoryEntry {
  id: string;
  date: string;
  assetId: string;
  assetName: string;
  algorithm: Algorithm;
  riskLevel: RiskLevel;
  score: number;
  status: ScanStatus;
}

export interface SimulationInput {
  algorithm: Algorithm;
  keySize: number;
  sensitivity: Sensitivity;
  lifetime: Lifetime;
  exposure: Exposure;
}

export interface SimulationResult {
  currentRisk: RiskLevel;
  futureRiskClassification: RiskLevel;
  migrationPriority: 'low' | 'moderate' | 'high' | 'immediate';
  currentScore: number;
  futureScore: number;
  factors: string[];
  timelineEvents: TimelineEvent[];
  explanation?: string;
}

export interface TimelineEvent {
  label: string;
  description: string;
  type: 'current' | 'warning' | 'danger';
}

export interface PQCRecommendation {
  id: string;
  currentAlgorithm: string;
  riskLevel: RiskLevel;
  priority: string;
  recommendedDirection: string;
  category: string;
  details: string;
}

export interface MigrationCategory {
  name: string;
  status: RiskLevel;
  progress: number;
  description: string;
}

export interface AnalyzeAssetInput {
  name: string;
  type: AssetType;
  size: string;
  algorithm: Algorithm;
  keySize: number;
  sensitivity: Sensitivity;
  lifetime: Lifetime;
  exposure: Exposure;
}

export interface ScanStep {
  label: string;
  status: 'pending' | 'running' | 'completed';
}

export interface OrgSettings {
  organization: {
    name: string;
    industry: string;
    email: string;
  };
  preferences: {
    autoScan: boolean;
    scanFrequency: string;
    emailNotifs: boolean;
  };
  weights: {
    crypto: number;
    sensitivity: number;
    lifetime: number;
    exposure: number;
  };
  alerts: {
    critical: boolean;
    high: boolean;
    completion: boolean;
    summary: boolean;
  };
}
