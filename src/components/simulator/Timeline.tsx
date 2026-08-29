import React from 'react';
import { TimelineEvent } from '@/types';

interface TimelineProps {
  events: TimelineEvent[];
}

const Timeline: React.FC<TimelineProps> = ({ events }) => {
  const getDotColor = (type: string) => {
    switch (type) {
      case 'danger': return 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]';
      case 'warning': return 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]';
      case 'current':
      default: return 'bg-brand-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]';
    }
  };

  return (
    <div className="relative pl-6 py-4">
      {/* Vertical line connecting dots */}
      <div className="absolute left-[11px] top-6 bottom-6 w-0.5 bg-surface-300"></div>
      
      <div className="space-y-8">
        {events.map((event, index) => (
          <div key={index} className="relative">
            <div className={`absolute -left-[30px] top-1.5 w-3.5 h-3.5 rounded-full z-10 ring-4 ring-surface-100 ${getDotColor(event.type)}`} />
            <div>
              <h4 className="text-base font-semibold text-white">{event.label}</h4>
              <p className="text-sm text-gray-400 mt-1">{event.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Timeline;
