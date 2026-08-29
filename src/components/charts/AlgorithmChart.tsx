import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { AlgorithmUsage } from '@/types';

interface AlgorithmChartProps {
  data: AlgorithmUsage[];
}

const AlgorithmChart: React.FC<AlgorithmChartProps> = ({ data }) => {
  return (
    <div className="w-full h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#2d313f" />
          <XAxis type="number" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
          <YAxis dataKey="algorithm" type="category" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} width={100} />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1e2130', borderColor: '#2d313f', color: '#fff' }}
            cursor={{ fill: '#252836' }}
          />
          <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AlgorithmChart;
