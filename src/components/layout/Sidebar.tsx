import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Shield,
  LayoutDashboard,
  Scan,
  Database,
  AlertTriangle,
  Clock,
  BookOpen,
  History,
  Settings,
  X,
  LogOut
} from 'lucide-react';
import { getStoredUser, logout } from '@/services/api';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: Scan, label: 'Asset Scanner', path: '/scanner' },
  { icon: Database, label: 'Assets', path: '/assets' },
  { icon: AlertTriangle, label: 'Risk Analysis', path: '/risk-analysis' },
  { icon: Clock, label: 'Future Simulator', path: '/simulator' },
  { icon: BookOpen, label: 'PQC Advisor', path: '/pqc-advisor' },
  { icon: History, label: 'Scan History', path: '/history' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const user = getStoredUser();
  const userName = user?.name || 'John Doe';
  const orgName = user?.organization?.name || 'Acme Corp';
  const initials = userName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'JD';

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-30 bg-surface/80 lg:hidden" 
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-surface-50 border-r border-surface-200 transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-6 border-b border-surface-200">
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-brand-500" />
            <span className="text-xl font-bold text-white">QuantumShield</span>
          </div>
          <button 
            onClick={onClose}
            className="lg:hidden text-gray-400 hover:text-white"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-brand-600/20 text-brand-400'
                      : 'text-gray-400 hover:text-gray-200 hover:bg-surface-200'
                  }`
                }
                onClick={() => onClose()}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-surface-200">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-brand-600/20 text-brand-400 font-bold">
                {initials}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-medium text-white truncate">{userName}</p>
                <p className="text-xs text-gray-400 truncate">{orgName}</p>
              </div>
            </div>
            <button
              onClick={() => logout()}
              title="Sign Out"
              className="text-gray-400 hover:text-red-400 transition-colors p-1.5 rounded hover:bg-surface-200"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2 px-2 py-1.5 rounded bg-surface-100 border border-surface-300">
            <div className="w-2 h-2 rounded-full bg-green-500"></div>
            <span className="text-xs text-gray-300 font-medium">All Systems Operational</span>
          </div>
        </div>
      </div>
    </>
  );
};
