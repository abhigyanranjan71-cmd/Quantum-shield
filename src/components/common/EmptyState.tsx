import React from 'react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export default function EmptyState({ 
  icon, 
  title, 
  description, 
  action 
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center w-full py-16 px-4 text-center">
      {icon && (
        <div className="mb-4 p-4 rounded-full bg-surface-200 text-gray-500">
          {icon}
        </div>
      )}
      <h3 className="mb-2 text-lg font-semibold text-gray-300">{title}</h3>
      {description && (
        <p className="max-w-sm mb-6 text-sm text-gray-500">{description}</p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
}
