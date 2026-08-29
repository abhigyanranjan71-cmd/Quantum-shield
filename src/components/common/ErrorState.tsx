import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export default function ErrorState({ 
  message = 'An unexpected error occurred.', 
  onRetry 
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center w-full p-8 border rounded-xl bg-red-500/10 border-red-500/20 text-center">
      <AlertCircle className="w-10 h-10 mb-4 text-red-500" />
      <h3 className="mb-2 text-lg font-semibold text-red-400">Error</h3>
      <p className="mb-6 text-sm text-red-300/80 max-w-md">{message}</p>
      
      {onRetry && (
        <button
          onClick={onRetry}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white transition-colors rounded-lg bg-surface-300 hover:bg-surface-400 focus:outline-none focus:ring-2 focus:ring-surface-500 focus:ring-offset-2 focus:ring-offset-surface"
        >
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      )}
    </div>
  );
}
