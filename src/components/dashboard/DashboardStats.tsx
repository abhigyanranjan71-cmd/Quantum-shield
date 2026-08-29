import React from 'react';
import { Database, Lock, AlertTriangle, AlertCircle, ArrowRightLeft } from 'lucide-react';
import { DashboardSummary } from '@/types';
import StatCard from '@/components/common/StatCard';

interface DashboardStatsProps {
  summary: DashboardSummary;
}

const DashboardStats: React.FC<DashboardStatsProps> = ({ summary }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      <StatCard 
        label="Total Assets" 
        value={summary.totalAssets} 
        icon={<Database className="w-5 h-5" />} 
        trend={summary.trends.totalAssets} 
      />
      <StatCard 
        label="Encrypted Assets" 
        value={summary.encryptedAssets} 
        icon={<Lock className="w-5 h-5" />} 
        trend={summary.trends.encryptedAssets} 
      />
      <StatCard 
        label="Critical Risks" 
        value={summary.criticalRisks} 
        icon={<AlertTriangle className="w-5 h-5 text-risk-critical" />} 
        trend={summary.trends.criticalRisks} 
      />
      <StatCard 
        label="High Risks" 
        value={summary.highRisks} 
        icon={<AlertCircle className="w-5 h-5 text-risk-high" />} 
        trend={summary.trends.highRisks} 
      />
      <StatCard 
        label="PQC Migration Candidates" 
        value={summary.pqcCandidates} 
        icon={<ArrowRightLeft className="w-5 h-5" />} 
        trend={summary.trends.pqcCandidates} 
      />
    </div>
  );
};

export default DashboardStats;
