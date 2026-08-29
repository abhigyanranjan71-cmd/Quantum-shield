import React from 'react';

interface RiskWeightSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
}

const RiskWeightSlider: React.FC<RiskWeightSliderProps> = ({ label, value, onChange }) => {
  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <label className="text-sm font-medium text-gray-200">{label}</label>
        <span className="text-sm font-bold text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded">
          {value}%
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full h-2 bg-surface-300 rounded-lg appearance-none cursor-pointer accent-brand-500"
      />
    </div>
  );
};

export default RiskWeightSlider;
