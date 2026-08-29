import React from 'react';
import { scoreToRiskLevel, getRiskColor, getRiskLabel } from '@/utils/risk';

interface RiskScoreProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default function RiskScore({ score, size = 'md', showLabel = false }: RiskScoreProps) {
  const riskLevel = scoreToRiskLevel(score);
  const color = getRiskColor(riskLevel);
  const label = getRiskLabel(score);

  const sizeMap = {
    sm: { radius: 32, stroke: 4, width: 80, textBase: 'text-2xl', textSm: 'text-[10px]' },
    md: { radius: 56, stroke: 8, width: 140, textBase: 'text-4xl', textSm: 'text-sm' },
    lg: { radius: 84, stroke: 12, width: 200, textBase: 'text-6xl', textSm: 'text-lg' },
  };

  const { radius, stroke, width, textBase, textSm } = sizeMap[size];
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <div
        className="relative flex items-center justify-center"
        style={{ width: `${width}px`, height: `${width}px` }}
      >
        <svg
          height={width}
          width={width}
          className="transform -rotate-90"
        >
          {/* Background circle */}
          <circle
            stroke="#2d313f" /* surface-300 */
            fill="transparent"
            strokeWidth={stroke}
            r={normalizedRadius}
            cx={width / 2}
            cy={width / 2}
          />
          {/* Progress circle */}
          <circle
            stroke={color}
            fill="transparent"
            strokeWidth={stroke}
            strokeDasharray={circumference + ' ' + circumference}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={width / 2}
            cy={width / 2}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        
        <div className="absolute flex flex-col items-center justify-center">
          <span className={`font-bold text-white leading-none ${textBase}`}>
            {score}
          </span>
          <span className={`text-gray-400 font-medium ${textSm} mt-1`}>
            / 100
          </span>
        </div>
      </div>
      
      {showLabel && (
        <div 
          className="font-bold text-sm tracking-wider"
          style={{ color }}
        >
          {label}
        </div>
      )}
    </div>
  );
}
