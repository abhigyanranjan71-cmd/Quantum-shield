import React, { useState } from 'react';
import { Asset } from '@/types';
import RiskBadge from '@/components/common/RiskBadge';
import { getRiskColor } from '@/utils/risk';
import { ArrowDown, ArrowUp } from 'lucide-react';

interface AssetTableProps {
  assets: Asset[];
  onAssetClick: (id: string) => void;
}

type SortField = keyof Asset;

const AssetTable: React.FC<AssetTableProps> = ({ assets, onAssetClick }) => {
  const [sortField, setSortField] = useState<SortField>('overallScore');
  const [sortAsc, setSortAsc] = useState(false);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false); // default to desc when changing field, especially for score
    }
  };

  const sortedAssets = [...assets].sort((a, b) => {
    const aValue = a[sortField] ?? '';
    const bValue = b[sortField] ?? '';
    
    if (aValue < bValue) return sortAsc ? -1 : 1;
    if (aValue > bValue) return sortAsc ? 1 : -1;
    return 0;
  });

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <span className="opacity-0 group-hover:opacity-50 ml-1">↕</span>;
    return sortAsc ? <ArrowUp className="w-4 h-4 ml-1 inline" /> : <ArrowDown className="w-4 h-4 ml-1 inline" />;
  };

  const capitalize = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-surface-200 bg-surface-100">
      <table className="w-full text-left border-collapse min-w-[800px]">
        <thead>
          <tr className="border-b border-surface-200 bg-surface-200/50">
            <th className="px-4 py-3 font-medium text-gray-300 cursor-pointer group" onClick={() => handleSort('name')}>
              Name <SortIcon field="name" />
            </th>
            <th className="px-4 py-3 font-medium text-gray-300 cursor-pointer group" onClick={() => handleSort('type')}>
              Type <SortIcon field="type" />
            </th>
            <th className="px-4 py-3 font-medium text-gray-300 cursor-pointer group" onClick={() => handleSort('algorithm')}>
              Algorithm <SortIcon field="algorithm" />
            </th>
            <th className="px-4 py-3 font-medium text-gray-300 cursor-pointer group" onClick={() => handleSort('sensitivity')}>
              Sensitivity <SortIcon field="sensitivity" />
            </th>
            <th className="px-4 py-3 font-medium text-gray-300 cursor-pointer group" onClick={() => handleSort('exposure')}>
              Exposure <SortIcon field="exposure" />
            </th>
            <th className="px-4 py-3 font-medium text-gray-300 cursor-pointer group" onClick={() => handleSort('riskLevel')}>
              Risk Level <SortIcon field="riskLevel" />
            </th>
            <th className="px-4 py-3 font-medium text-gray-300 cursor-pointer group" onClick={() => handleSort('overallScore')}>
              Score <SortIcon field="overallScore" />
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-200">
          {sortedAssets.map((asset) => (
            <tr 
              key={asset.id} 
              onClick={() => onAssetClick(asset.id)}
              className="hover:bg-surface-200/50 cursor-pointer transition-colors"
            >
              <td className="px-4 py-4 font-medium">{asset.name}</td>
              <td className="px-4 py-4 text-gray-300">{capitalize(asset.type)}</td>
              <td className="px-4 py-4 text-gray-300">{asset.algorithm}</td>
              <td className="px-4 py-4 text-gray-300">{capitalize(asset.sensitivity)}</td>
              <td className="px-4 py-4 text-gray-300">{capitalize(asset.exposure)}</td>
              <td className="px-4 py-4">
                <RiskBadge level={asset.riskLevel} />
              </td>
              <td className="px-4 py-4 font-bold" style={{ color: getRiskColor(asset.riskLevel) }}>
                {asset.overallScore}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AssetTable;
