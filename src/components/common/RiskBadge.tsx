import React from 'react';
import { RiskLevel } from '@/types';
import { getRiskBgClass, formatRiskLevel } from '@/utils/risk';

interface RiskBadgeProps {
  level: RiskLevel;
  className?: string;
}

export default function RiskBadge({ level, className = '' }: RiskBadgeProps) {
  const bgClass = getRiskBgClass(level);
  const formattedLevel = formatRiskLevel(level);

  return (
    <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${bgClass} ${className}`}>
      {formattedLevel}
    </span>
  );
}
