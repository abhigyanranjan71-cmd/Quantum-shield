import React from 'react';
import { Search, Bell, Menu } from 'lucide-react';

interface TopbarProps {
  title: string;
  onMenuClick: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ title, onMenuClick }) => {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between h-16 px-4 border-b bg-surface-50 border-surface-200 lg:px-8">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="p-1 -ml-1 text-gray-400 rounded-lg hover:bg-surface-200 hover:text-white lg:hidden"
        >
          <Menu className="w-6 h-6" />
        </button>
        <h1 className="text-xl font-semibold text-white">{title}</h1>
      </div>

      <div className="flex items-center gap-6">
        <div className="hidden lg:flex items-center px-3 py-1.5 bg-surface-200 border border-surface-300 rounded-lg focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500 transition-all">
          <Search className="w-4 h-4 text-gray-400 mr-2" />
          <input
            type="text"
            placeholder="Search assets, algorithms..."
            className="bg-transparent border-none outline-none text-sm text-white placeholder-gray-500 w-64"
          />
        </div>

        <button className="relative text-gray-400 hover:text-white transition-colors">
          <Bell className="w-6 h-6" />
          <span className="absolute top-0 right-0 flex items-center justify-center w-4 h-4 text-[10px] font-bold text-white bg-red-500 border-2 border-surface-50 rounded-full">
            3
          </span>
        </button>

        <div className="flex lg:hidden items-center justify-center w-8 h-8 rounded-full bg-brand-600/20 text-brand-400 font-bold text-sm">
          JD
        </div>
      </div>
    </header>
  );
};
