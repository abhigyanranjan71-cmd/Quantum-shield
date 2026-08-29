import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
}

export default function LoadingState({ message = 'Loading...' }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center w-full h-full min-h-[200px] gap-4">
      <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      {message && <p className="text-sm font-medium text-gray-400">{message}</p>}
    </div>
  );
}
