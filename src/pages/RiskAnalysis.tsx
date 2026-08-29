import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, AlertTriangle, ShieldCheck, Database } from 'lucide-react';
import { Asset, RiskDistribution } from '@/types';
import { getRiskAnalysis } from '@/services/api';
import StatCard from '@/components/common/StatCard';
import RiskScore from '@/components/common/RiskScore';
import RiskDistributionChart from '@/components/charts/RiskDistributionChart';
import FilterBar from '@/components/common/FilterBar';
import AssetTable from '@/components/assets/AssetTable';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';

const filterConfig = [
  {
    key: 'riskLevel',
    label: 'Risk Level',
    options: [
      { value: 'all', label: 'All Risks' },
      { value: 'low', label: 'Low' },
      { value: 'medium', label: 'Medium' },
      { value: 'high', label: 'High' },
      { value: 'critical', label: 'Critical' },
    ],
  },
  {
    key: 'algorithm',
    label: 'Algorithm',
    options: [
      { value: 'all', label: 'All Algorithms' },
      { value: 'RSA-2048', label: 'RSA-2048' },
      { value: 'RSA-3072', label: 'RSA-3072' },
      { value: 'ECC', label: 'ECC' },
      { value: 'AES-128', label: 'AES-128' },
      { value: 'AES-256', label: 'AES-256' },
      { value: 'SHA-256', label: 'SHA-256' },
      { value: 'Unknown', label: 'Unknown' },
    ],
  },
  {
    key: 'lifetime',
    label: 'Conf. Lifetime',
    options: [
      { value: 'all', label: 'All Lifetimes' },
      { value: 'short', label: 'Short' },
      { value: 'medium', label: 'Medium' },
      { value: 'long', label: 'Long' },
      { value: 'indefinite', label: 'Indefinite' },
    ],
  }
];

export default function RiskAnalysis() {
  const navigate = useNavigate();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [distribution, setDistribution] = useState<RiskDistribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<Record<string, string>>({
    riskLevel: 'all',
    algorithm: 'all',
    lifetime: 'all'
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getRiskAnalysis();
      setAssets(data.assets);
      setDistribution(data.distribution);
    } catch (err) {
      setError('Failed to load risk analysis data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleAssetClick = (id: string) => {
    navigate(`/assets/${id}`);
  };

  const filteredAssets = assets.filter(asset => {
    let match = true;
    if (filters.riskLevel !== 'all' && asset.riskLevel !== filters.riskLevel) match = false;
    if (filters.algorithm !== 'all' && asset.algorithm !== filters.algorithm) match = false;
    if (filters.lifetime !== 'all' && asset.lifetime !== filters.lifetime) match = false;
    return match;
  });

  const avgScore = assets.length > 0 
    ? Math.round(assets.reduce((sum, a) => sum + a.overallScore, 0) / assets.length)
    : 0;

  const criticalCount = distribution.find(d => d.level === 'critical')?.count || 0;
  const highCount = distribution.find(d => d.level === 'high')?.count || 0;
  const totalCount = assets.length;

  if (loading) return <LoadingState message="Analyzing organizational risk..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Risk Analysis</h1>
        <p className="text-gray-400 mt-1">Deep dive into your organization's cryptographic risk posture and vulnerability assessment.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-surface-100 p-6 rounded-lg border border-surface-200 flex flex-col items-center justify-center text-center">
          <h2 className="text-lg font-medium text-white mb-6 w-full text-left">Overall Organization Risk</h2>
          <RiskScore score={avgScore} size="lg" showLabel />
          <p className="mt-4 text-sm text-gray-400">Aggregate score based on {totalCount} analyzed assets</p>
        </div>
        <div className="lg:col-span-2 bg-surface-100 p-6 rounded-lg border border-surface-200">
          <h2 className="text-lg font-medium text-white mb-4">Risk Distribution</h2>
          <div className="h-48 w-full">
            <RiskDistributionChart data={distribution} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          label="Total Assets" 
          value={totalCount} 
          icon={<Database className="w-5 h-5 text-brand-500" />} 
        />
        <StatCard 
          label="Critical Risk" 
          value={criticalCount} 
          icon={<ShieldAlert className="w-5 h-5 text-red-500" />} 
        />
        <StatCard 
          label="High Risk" 
          value={highCount} 
          icon={<AlertTriangle className="w-5 h-5 text-orange-500" />} 
        />
        <StatCard 
          label="Low Risk (PQC Safe)" 
          value={distribution.find(d => d.level === 'low')?.count || 0} 
          icon={<ShieldCheck className="w-5 h-5 text-green-500" />} 
        />
      </div>

      <div className="bg-surface-100 p-4 rounded-lg border border-surface-200">
        <FilterBar 
          filters={filterConfig}
          values={filters}
          onChange={handleFilterChange}
        />
      </div>

      <div className="bg-surface-100 rounded-lg border border-surface-200 overflow-hidden">
        <AssetTable assets={filteredAssets} onAssetClick={handleAssetClick} />
      </div>
    </div>
  );
}
