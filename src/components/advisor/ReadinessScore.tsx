import React from 'react';
import RiskScore from '@/components/common/RiskScore';
import RiskBadge from '@/components/common/RiskBadge';
import { MigrationCategory } from '@/types';
import { getRiskColor } from '@/utils/risk';

interface ReadinessScoreProps {
  score: number;
  categories: MigrationCategory[];
}

const ReadinessScore: React.FC<ReadinessScoreProps> = ({ score, categories }) => {
  return (
    <div className="bg-surface-100 p-6 rounded-xl border border-surface-200 flex flex-col md:flex-row gap-8 items-center">
      <div className="flex flex-col items-center justify-center flex-shrink-0">
        <RiskScore score={score} size="lg" />
        <h3 className="mt-4 text-lg font-semibold">Overall Readiness</h3>
        <p className="text-sm text-gray-400 mt-1 text-center max-w-[200px]">
          Score indicates preparedness for post-quantum transition.
        </p>
      </div>

      <div className="flex-grow w-full space-y-4">
        <h4 className="font-medium text-gray-200 border-b border-surface-200 pb-2 mb-4">Readiness by Category</h4>
        {categories.map((category, idx) => (
          <div key={idx} className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="font-medium text-white">{category.name}</span>
              <div className="flex items-center gap-3">
                <span className="text-gray-400">{category.progress}%</span>
                <RiskBadge level={category.status} />
              </div>
            </div>
            <div className="w-full bg-surface-300 h-2 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-500" 
                style={{ width: `${category.progress}%`, backgroundColor: getRiskColor(category.status) }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ReadinessScore;
