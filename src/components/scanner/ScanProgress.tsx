import React from 'react';
import { CheckCircle2, Loader2, Circle } from 'lucide-react';
import { ScanStep } from '@/types';

interface ScanProgressProps {
  steps: ScanStep[];
  currentStep: number;
}

const ScanProgress: React.FC<ScanProgressProps> = ({ steps, currentStep }) => {
  return (
    <div className="flex flex-col space-y-4">
      {steps.map((step, index) => {
        const isCompleted = index < currentStep || step.status === 'completed';
        const isRunning = index === currentStep || step.status === 'running';
        const isPending = index > currentStep || step.status === 'pending';

        return (
          <div key={index} className="flex items-start gap-4 relative">
            {index !== steps.length - 1 && (
              <div 
                className={`absolute left-3 top-8 bottom-[-16px] w-0.5 ${
                  isCompleted ? 'bg-brand-500' : 'bg-surface-300'
                }`}
              />
            )}
            
            <div className="mt-1 flex-shrink-0 relative z-10 bg-surface-100">
              {isCompleted && <CheckCircle2 className="w-6 h-6 text-green-500" />}
              {isRunning && <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />}
              {isPending && <Circle className="w-6 h-6 text-gray-500" />}
            </div>
            
            <div className={`pb-4 ${isRunning ? 'animate-pulse' : ''}`}>
              <p className={`font-medium ${isCompleted || isRunning ? 'text-white' : 'text-gray-500'}`}>
                {step.label}
              </p>
              <p className="text-sm text-gray-400 mt-1 capitalize">
                {isCompleted ? 'Completed' : isRunning ? 'Running...' : 'Pending'}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ScanProgress;
