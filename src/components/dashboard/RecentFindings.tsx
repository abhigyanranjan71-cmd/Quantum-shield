import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Asset } from '@/types';
import RiskBadge from '@/components/common/RiskBadge';
import { getRiskColor } from '@/utils/risk';

interface RecentFindingsProps {
  assets: Asset[];
}

const RecentFindings: React.FC<RecentFindingsProps> = ({ assets }) => {
  const navigate = useNavigate();
  const displayAssets = assets.slice(0, 8);

  const capitalize = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';

  return (
    <div className="overflow-x-auto rounded-lg border border-surface-200 bg-surface-100">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-surface-200 bg-surface-200/50">
            <th className="px-4 py-3 font-medium text-gray-300">Asset</th>
            <th className="px-4 py-3 font-medium text-gray-300">Algorithm</th>
            <th className="px-4 py-3 font-medium text-gray-300">Sensitivity</th>
            <th className="px-4 py-3 font-medium text-gray-300">Exposure</th>
            <th className="px-4 py-3 font-medium text-gray-300">Risk</th>
            <th className="px-4 py-3 font-medium text-gray-300">Score</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-200">
          {displayAssets.map((asset) => (
            <tr 
              key={asset.id} 
              onClick={() => navigate(`/assets/${asset.id}`)}
              className="hover:bg-surface-200/50 cursor-pointer transition-colors"
            >
              <td className="px-4 py-3 font-medium">{asset.name}</td>
              <td className="px-4 py-3 text-gray-300">{asset.algorithm}</td>
              <td className="px-4 py-3 text-gray-300">{capitalize(asset.sensitivity)}</td>
              <td className="px-4 py-3 text-gray-300">{capitalize(asset.exposure)}</td>
              <td className="px-4 py-3">
                <RiskBadge level={asset.riskLevel} />
              </td>
              <td className="px-4 py-3 font-bold" style={{ color: getRiskColor(asset.riskLevel) }}>
                {asset.overallScore}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RecentFindings;
