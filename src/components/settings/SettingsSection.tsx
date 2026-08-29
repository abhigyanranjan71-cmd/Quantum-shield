import React from 'react';

interface SettingsSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({ title, description, children }) => {
  return (
    <div className="bg-surface-100 rounded-xl border border-surface-200 overflow-hidden">
      <div className="p-6 border-b border-surface-200">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        {description && (
          <p className="text-sm text-gray-400 mt-1">{description}</p>
        )}
      </div>
      <div className="p-6 bg-surface-50">
        {children}
      </div>
    </div>
  );
};

export default SettingsSection;
