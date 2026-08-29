import React from 'react';
import { Search } from 'lucide-react';

export interface FilterConfig {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

interface FilterBarProps {
  filters: FilterConfig[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onSearch?: (query: string) => void;
  searchPlaceholder?: string;
}

export default function FilterBar({
  filters,
  values,
  onChange,
  onSearch,
  searchPlaceholder = 'Search...'
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-4 p-4 rounded-lg bg-surface-100 border border-surface-300 md:flex-row md:items-center">
      {onSearch && (
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search className="w-4 h-4 text-gray-500" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 text-sm text-white bg-surface-200 border border-surface-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 outline-none placeholder-gray-500 transition-colors"
            placeholder={searchPlaceholder}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
      )}
      
      <div className="flex flex-wrap gap-3">
        {filters.map((filter) => (
          <select
            key={filter.key}
            value={values[filter.key] || ''}
            onChange={(e) => onChange(filter.key, e.target.value)}
            className="block py-2 pl-3 pr-8 text-sm text-white bg-surface-200 border border-surface-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 outline-none appearance-none cursor-pointer transition-colors"
          >
            <option value="">{filter.label}</option>
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ))}
      </div>
    </div>
  );
}
