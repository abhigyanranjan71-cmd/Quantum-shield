import React from 'react';
import { SimulationResult as SimResultType } from '@/types';
import RiskBadge from '@/components/common/RiskBadge';
import RiskScore from '@/components/common/RiskScore';

interface SimulationResultProps {
  result: SimResultType;
}

const SimulationResult: React.FC<SimulationResultProps> = ({ result }) => {
  return (
    <div className="bg-surface-100 p-6 rounded-xl border border-surface-200">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-semibold">Demo Simulation Results</h3>
        <span className="text-xs bg-surface-300 px-2 py-1 rounded text-gray-300 uppercase tracking-wider">Preview</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-surface-200/50 p-4 rounded-lg border border-surface-300 flex flex-col items-center justify-center">
          <span className="text-sm text-gray-400 mb-2">Current Risk</span>
          <RiskScore score={result.currentScore} size="md" />
          <div className="mt-3">
            <RiskBadge level={result.currentRisk} />
          </div>
        </div>

        <div className="bg-surface-200/50 p-4 rounded-lg border border-surface-300 flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute top-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-500 to-transparent opacity-50"></div>
          <span className="text-sm text-gray-400 mb-2">Future Projected Risk</span>
          <RiskScore score={result.futureScore} size="md" />
          <div className="mt-3">
            <RiskBadge level={result.futureRiskClassification} />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <span className="text-sm text-gray-400 block mb-1">Migration Priority</span>
          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
            result.migrationPriority === 'immediate' ? 'bg-risk-critical/15 text-risk-critical' :
            result.migrationPriority === 'high' ? 'bg-risk-high/15 text-risk-high' :
            result.migrationPriority === 'moderate' ? 'bg-risk-medium/15 text-risk-medium' :
            'bg-risk-low/15 text-risk-low'
          }`}>{result.migrationPriority.toUpperCase()}</span>
        </div>
        
        <div>
          <span className="text-sm text-gray-400 block mb-2">Contributing Factors</span>
          <ul className="list-disc pl-5 space-y-1 text-sm text-gray-300">
            {result.factors.map((factor: string, idx: number) => (
              <li key={idx}>{factor}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SimulationResult;
