import { RiskLevel } from '@/types';

export function getRiskColor(level: RiskLevel): string {
  const colors: Record<RiskLevel, string> = {
    low: '#22c55e',
    medium: '#eab308',
    high: '#f97316',
    critical: '#ef4444',
  };
  return colors[level];
}

export function getRiskBgClass(level: RiskLevel): string {
  const classes: Record<RiskLevel, string> = {
    low: 'bg-risk-low/15 text-risk-low',
    medium: 'bg-risk-medium/15 text-risk-medium',
    high: 'bg-risk-high/15 text-risk-high',
    critical: 'bg-risk-critical/15 text-risk-critical',
  };
  return classes[level];
}

export function getRiskBorderClass(level: RiskLevel): string {
  const classes: Record<RiskLevel, string> = {
    low: 'border-risk-low/30',
    medium: 'border-risk-medium/30',
    high: 'border-risk-high/30',
    critical: 'border-risk-critical/30',
  };
  return classes[level];
}

export function scoreToRiskLevel(score: number): RiskLevel {
  if (score <= 24) return 'low';
  if (score <= 49) return 'medium';
  if (score <= 74) return 'high';
  return 'critical';
}

export function formatRiskLevel(level: RiskLevel): string {
  return level.toUpperCase();
}

export function getRiskLabel(score: number): string {
  if (score <= 24) return 'LOW RISK';
  if (score <= 49) return 'NEEDS ATTENTION';
  if (score <= 74) return 'HIGH RISK';
  return 'CRITICAL';
}
