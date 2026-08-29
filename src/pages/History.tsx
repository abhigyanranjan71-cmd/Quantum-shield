import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScanHistoryEntry } from '@/types';
import { getScanHistory } from '@/services/api';
import FilterBar from '@/components/common/FilterBar';
import RiskBadge from '@/components/common/RiskBadge';
import RiskScore from '@/components/common/RiskScore';
import LoadingState from '@/components/common/LoadingState';
import EmptyState from '@/components/common/EmptyState';
import { History as HistoryIcon, Search, ChevronDown, ChevronUp } from 'lucide-react';
import { formatRiskLevel } from '@/utils/risk';

export default function History() {
  const [history, setHistory] = useState<ScanHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ risk: 'ALL', status: 'ALL' });
  const [sortField, setSortField] = useState<'date' | 'score'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await getScanHistory();
        setHistory(data);
      } catch (error) {
        console.error("Error fetching history:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const handleSort = (field: 'date' | 'score') => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const filteredHistory = history.filter(item => {
    const matchesSearch = item.assetName.toLowerCase().includes(search.toLowerCase());
    const matchesRisk = filters.risk === 'ALL' || item.riskLevel === filters.risk;
    const matchesStatus = filters.status === 'ALL' || item.status === filters.status;
    return matchesSearch && matchesRisk && matchesStatus;
  }).sort((a, b) => {
    if (sortField === 'date') {
      const diff = new Date(a.date).getTime() - new Date(b.date).getTime();
      return sortDir === 'asc' ? diff : -diff;
    } else {
      return sortDir === 'asc' ? a.score - b.score : b.score - a.score;
    }
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed': return <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-full">Completed</span>;
      case 'in_progress': return <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 text-xs rounded-full">In Progress</span>;
      case 'failed': return <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full">Failed</span>;
      default: return null;
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-white">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Scan History</h1>
        <p className="text-gray-400">Track previously analyzed assets and their security assessments.</p>
      </div>

      <div className="bg-surface-100 p-4 rounded-lg border border-surface-200">
        <FilterBar 
          filters={[
            { key: 'risk', label: 'Risk Level', options: [{ value: 'ALL', label: 'All Risks' }, { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }, { value: 'critical', label: 'Critical' }] },
            { key: 'status', label: 'Status', options: [{ value: 'ALL', label: 'All Status' }, { value: 'completed', label: 'Completed' }, { value: 'in_progress', label: 'In Progress' }, { value: 'failed', label: 'Failed' }] }
          ]}
          values={filters}
          onChange={(key: string, value: string) => setFilters(prev => ({ ...prev, [key]: value }))}
          onSearch={setSearch}
          searchPlaceholder="Search assets..."
        />
      </div>

      {isLoading ? (
        <div className="bg-surface-100 rounded-lg p-12 border border-surface-200">
          <LoadingState message="Loading scan history..." />
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="bg-surface-100 rounded-lg p-12 border border-surface-200">
          <EmptyState 
            icon={<HistoryIcon size={48} className="text-gray-500" />}
            title="No scan history found"
            description="Try adjusting your filters or search query."
          />
        </div>
      ) : (
        <div className="bg-surface-100 rounded-lg border border-surface-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-surface-200 text-gray-400 uppercase">
                <tr>
                  <th className="px-6 py-4 cursor-pointer hover:text-white" onClick={() => handleSort('date')}>
                    <div className="flex items-center gap-2">Date {sortField === 'date' && (sortDir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}</div>
                  </th>
                  <th className="px-6 py-4">Asset</th>
                  <th className="px-6 py-4">Algorithm</th>
                  <th className="px-6 py-4">Risk</th>
                  <th className="px-6 py-4 cursor-pointer hover:text-white" onClick={() => handleSort('score')}>
                    <div className="flex items-center gap-2">Score {sortField === 'score' && (sortDir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}</div>
                  </th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-200">
                {filteredHistory.map((entry) => (
                  <tr 
                    key={entry.id} 
                    className="hover:bg-surface-200/50 cursor-pointer transition-colors"
                    onClick={() => navigate(`/assets/${entry.assetId}`)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">{new Date(entry.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 font-medium text-white">{entry.assetName}</td>
                    <td className="px-6 py-4">{entry.algorithm}</td>
                    <td className="px-6 py-4"><RiskBadge level={entry.riskLevel} /></td>
                    <td className="px-6 py-4"><RiskScore score={entry.score} size="sm" /></td>
                    <td className="px-6 py-4">{getStatusBadge(entry.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
