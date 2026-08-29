import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Asset, RiskLevel } from '@/types';
import { getAssets } from '@/services/api';
import FilterBar from '@/components/common/FilterBar';
import AssetTable from '@/components/assets/AssetTable';
import LoadingState from '@/components/common/LoadingState';
import EmptyState from '@/components/common/EmptyState';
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
    key: 'sensitivity',
    label: 'Sensitivity',
    options: [
      { value: 'all', label: 'All Sensitivities' },
      { value: 'low', label: 'Low' },
      { value: 'medium', label: 'Medium' },
      { value: 'high', label: 'High' },
      { value: 'critical', label: 'Critical' },
    ],
  },
  {
    key: 'exposure',
    label: 'Exposure',
    options: [
      { value: 'all', label: 'All Exposures' },
      { value: 'internal', label: 'Internal' },
      { value: 'external', label: 'External' },
      { value: 'public', label: 'Public' },
    ],
  },
];

export default function Assets() {
  const navigate = useNavigate();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<Record<string, string>>({
    riskLevel: 'all',
    algorithm: 'all',
    sensitivity: 'all',
    exposure: 'all',
  });
  
  const [search, setSearch] = useState('');

  const loadAssets = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAssets(filters);
      setAssets(data);
    } catch (err) {
      setError('Failed to load assets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssets();
  }, [filters]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleAssetClick = (id: string) => {
    navigate(`/assets/${id}`);
  };

  const filteredAssets = assets.filter(asset => 
    asset.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Assets</h1>
        <p className="text-gray-400 mt-1">View and manage your organization's cryptographic assets.</p>
      </div>

      <div className="bg-surface-100 p-4 rounded-lg border border-surface-200">
        <FilterBar 
          filters={filterConfig}
          values={filters}
          onChange={handleFilterChange}
          onSearch={setSearch}
          searchPlaceholder="Search assets by name..."
        />
      </div>

      {loading ? (
        <LoadingState message="Loading assets..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAssets} />
      ) : filteredAssets.length === 0 ? (
        <EmptyState 
          icon={<Search className="w-12 h-12 text-gray-500" />}
          title="No assets found"
          description="Try adjusting your filters or search term."
        />
      ) : (
        <div className="bg-surface-100 rounded-lg border border-surface-200 overflow-hidden">
          <AssetTable assets={filteredAssets} onAssetClick={handleAssetClick} />
        </div>
      )}
    </div>
  );
}
