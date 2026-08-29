import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: number;
  trendLabel?: string;
  className?: string;
}

export default function StatCard({ 
  label, 
  value, 
  icon, 
  trend, 
  trendLabel, 
  className = '' 
}: StatCardProps) {
  const isPositiveTrend = trend !== undefined && trend > 0;
  const isNegativeTrend = trend !== undefined && trend < 0;

  return (
    <div className={`p-6 rounded-xl bg-surface-100 border border-surface-300 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-400">{label}</h3>
        <div className="p-2 rounded-full bg-brand-600/20 text-brand-400">
          {icon}
        </div>
      </div>
      
      <div className="flex flex-col gap-2">
        <div className="text-3xl font-bold text-white">{value}</div>
        
        {trend !== undefined && (
          <div className="flex items-center gap-1.5 text-sm">
            <span className={`flex items-center font-medium ${
              isPositiveTrend ? 'text-green-500' : isNegativeTrend ? 'text-red-500' : 'text-gray-400'
            }`}>
              {isPositiveTrend ? <TrendingUp className="w-4 h-4 mr-1" /> : isNegativeTrend ? <TrendingDown className="w-4 h-4 mr-1" /> : null}
              {Math.abs(trend)}%
            </span>
            {trendLabel && <span className="text-gray-500">{trendLabel}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
