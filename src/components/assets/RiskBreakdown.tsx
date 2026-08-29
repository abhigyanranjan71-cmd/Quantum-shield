import React from 'react';
import { getRiskColor, scoreToRiskLevel } from '@/utils/risk';

interface RiskBreakdownProps {
  cryptoRisk: number;
  sensitivityRisk: number;
  lifetimeRisk: number;
  exposureRisk: number;
  overallScore: number;
}

const RiskBreakdown: React.FC<RiskBreakdownProps> = ({ 
  cryptoRisk, sensitivityRisk, lifetimeRisk, exposureRisk, overallScore 
}) => {
  const categories = [
    { label: 'Cryptographic Risk', value: cryptoRisk, max: 40 },
    { label: 'Data Sensitivity', value: sensitivityRisk, max: 25 },
    { label: 'Confidentiality Lifetime', value: lifetimeRisk, max: 20 },
    { label: 'Exposure', value: exposureRisk, max: 15 },
  ];

  return (
    <div className="bg-surface-100 p-6 rounded-xl border border-surface-200 space-y-6">
      <h3 className="text-lg font-semibold mb-4">Risk Breakdown</h3>
      
      <div className="space-y-5">
        {categories.map((cat, idx) => {
          const percentage = (cat.value / cat.max) * 100;
          // Scale to 100 to get a relative risk color
          const scaledScore = (cat.value / cat.max) * 100;
          const color = getRiskColor(scoreToRiskLevel(scaledScore));
          
          return (
            <div key={idx} className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300">{cat.label}</span>
                <span className="font-medium text-white">{cat.value} / {cat.max}</span>
              </div>
              <div className="w-full bg-surface-300 h-2 rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full transition-all duration-500" 
                  style={{ width: `${percentage}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-4 border-t border-surface-200 mt-6">
        <div className="flex justify-between items-center">
          <span className="font-semibold text-gray-200">Total Overall Score</span>
          <span 
            className="text-2xl font-bold" 
            style={{ color: getRiskColor(scoreToRiskLevel(overallScore)) }}
          >
            {overallScore} / 100
          </span>
        </div>
        <div className="w-full bg-surface-300 h-3 rounded-full overflow-hidden mt-3">
          <div 
            className="h-full rounded-full transition-all duration-500" 
            style={{ 
              width: `${overallScore}%`, 
              backgroundColor: getRiskColor(scoreToRiskLevel(overallScore)) 
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default RiskBreakdown;
