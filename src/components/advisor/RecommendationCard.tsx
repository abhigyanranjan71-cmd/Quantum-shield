import React from 'react';
import { PQCRecommendation } from '@/types';
import RiskBadge from '@/components/common/RiskBadge';
import { getRiskBgClass, getRiskColor } from '@/utils/risk';

interface RecommendationCardProps {
  recommendation: PQCRecommendation;
}

const RecommendationCard: React.FC<RecommendationCardProps> = ({ recommendation }) => {
  return (
    <div className="bg-surface-100 p-5 rounded-xl border border-surface-200 hover:border-surface-300 transition-colors">
      <div className="flex justify-between items-start mb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-1">Current Algorithm</span>
          <h4 className="text-lg font-bold text-white">{recommendation.currentAlgorithm}</h4>
        </div>
        <RiskBadge level={recommendation.riskLevel} />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <span className="text-xs text-gray-400 block mb-1">Priority</span>
          <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
            recommendation.priority === 'Immediate' ? 'bg-risk-critical/15 text-risk-critical' :
            recommendation.priority === 'High' ? 'bg-risk-high/15 text-risk-high' :
            recommendation.priority === 'Moderate' ? 'bg-risk-medium/15 text-risk-medium' :
            'bg-risk-low/15 text-risk-low'
          }`}>
            {recommendation.priority.toUpperCase()}
          </span>
        </div>
        <div>
          <span className="text-xs text-gray-400 block mb-1">Category</span>
          <span className="text-sm text-gray-200">{recommendation.category}</span>
        </div>
      </div>

      <div className="mb-4 bg-surface-200 p-3 rounded-lg border border-surface-300">
        <span className="text-xs text-brand-400 font-medium block mb-1">Recommended Direction</span>
        <p className="text-sm font-semibold text-white">{recommendation.recommendedDirection}</p>
      </div>

      <div>
        <span className="text-xs text-gray-400 block mb-1">Details & Rationale</span>
        <p className="text-sm text-gray-300">{recommendation.details}</p>
      </div>
    </div>
  );
};

export default RecommendationCard;
