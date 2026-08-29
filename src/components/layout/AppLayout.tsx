import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

const getTitleFromPath = (path: string): string => {
  if (path.startsWith('/assets/')) return 'Asset Details';
  
  const titles: Record<string, string> = {
    '/dashboard': 'Security Overview',
    '/scanner': 'Asset Scanner',
    '/assets': 'Assets',
    '/risk-analysis': 'Risk Analysis',
    '/simulator': 'Future Risk Simulator',
    '/pqc-advisor': 'Post-Quantum Migration Advisor',
    '/history': 'Scan History',
    '/settings': 'Settings',
  };

  return titles[path] || 'QuantumShield';
};

export default function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const title = getTitleFromPath(location.pathname);

  return (
    <div className="flex h-screen bg-surface text-gray-200 overflow-hidden">
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
      />
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar 
          title={title} 
          onMenuClick={() => setIsSidebarOpen(true)} 
        />
        
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <div className="max-w-7xl mx-auto h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
