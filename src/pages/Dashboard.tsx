import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getDashboardSummary, getRiskDistribution, getAlgorithmUsage, getAssets } from '@/services/api';
import DashboardStats from '@/components/dashboard/DashboardStats';
import RecentFindings from '@/components/dashboard/RecentFindings';
import RiskDistributionChart from '@/components/charts/RiskDistributionChart';
import AlgorithmChart from '@/components/charts/AlgorithmChart';
import RiskScore from '@/components/common/RiskScore';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';
import usePageTitle from '@/hooks/usePageTitle';
import { DashboardSummary, RiskDistribution, AlgorithmUsage, Asset } from '@/types';

const Dashboard: React.FC = () => {
  usePageTitle('Security Overview');
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [riskDistribution, setRiskDistribution] = useState<RiskDistribution[]>([]);
  const [algorithmUsage, setAlgorithmUsage] = useState<AlgorithmUsage[]>([]);
  const [recentAssets, setRecentAssets] = useState<Asset[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [
          summaryData,
          riskDistData,
          algoData,
          assetsData
        ] = await Promise.all([
          getDashboardSummary(),
          getRiskDistribution(),
          getAlgorithmUsage(),
          getAssets()
        ]);

        setSummary(summaryData);
        setRiskDistribution(riskDistData);
        setAlgorithmUsage(algoData);
        setRecentAssets(assetsData.slice(0, 5));
        setError(null);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
        setError('Failed to load dashboard data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) return <LoadingState message="Loading security overview..." />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!summary) return null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white">Security Overview</h1>
        <p className="text-gray-400 mt-1">
          High-level view of your cryptographic risk and post-quantum readiness.
        </p>
      </header>

      {/* Overall Security Score Section */}
      <section className="bg-[#1e2130] rounded-xl border border-gray-800 p-6 flex flex-col md:flex-row items-center gap-8">
        <div className="flex-shrink-0 flex flex-col items-center">
          <RiskScore score={summary.overallScore} size="lg" />
          <span className="mt-3 text-sm font-bold text-[#f97316] uppercase tracking-wider">
            {summary.overallLabel || 'NEEDS ATTENTION'}
          </span>
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-semibold text-white mb-2">Cryptographic Posture</h2>
          <p className="text-gray-400 mb-4 max-w-3xl">
            Your organization's overall cryptographic risk score is {summary.overallScore}/100. This score reflects a combination of vulnerable algorithms, data sensitivity, and lengthy confidentiality requirements that overlap with projected quantum computing timelines.
          </p>
          <button
            onClick={() => navigate('/risk-analysis')}
            className="inline-flex items-center px-4 py-2 bg-[#252836] border border-gray-600 rounded-lg text-sm font-medium text-white hover:bg-gray-700 transition-colors"
          >
            View Risk Analysis
            <ArrowRight className="ml-2 w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Stats Grid */}
      <section>
        <DashboardStats summary={summary} />
      </section>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#1e2130] rounded-xl border border-gray-800 p-5">
          <h2 className="text-lg font-semibold text-white mb-4">Risk Distribution</h2>
          <div className="h-72">
            <RiskDistributionChart data={riskDistribution} />
          </div>
        </div>
        
        <div className="bg-[#1e2130] rounded-xl border border-gray-800 p-5">
          <h2 className="text-lg font-semibold text-white mb-4">Cryptographic Algorithms</h2>
          <div className="h-72">
            <AlgorithmChart data={algorithmUsage} />
          </div>
        </div>
      </section>

      {/* Recent Findings */}
      <section className="bg-[#1e2130] rounded-xl border border-gray-800 p-5 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Recent Security Findings</h2>
          <button 
            onClick={() => navigate('/assets')}
            className="text-sm font-medium text-[#6366f1] hover:text-[#4f46e5]"
          >
            View All Assets
          </button>
        </div>
        <RecentFindings assets={recentAssets} />
      </section>
    </div>
  );
};

export default Dashboard;
