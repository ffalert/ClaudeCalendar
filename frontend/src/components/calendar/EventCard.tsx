'use client';

import clsx from 'clsx';
import { Clock, MapPin } from 'lucide-react';
import { formatTime } from '@/lib/utils/date';
import type { CalendarEvent } from '@/types/calendar';

interface EventCardProps {
  event: CalendarEvent;
  compact?: boolean;
  onClick?: (event: CalendarEvent) => void;
  className?: string;
}

export function EventCard({ event, compact = false, onClick, className }: EventCardProps) {
  const color = event.color || 'var(--primary)';

  if (compact) {
    return (
      <button
        onClick={() => onClick?.(event)}
        className={clsx(
          'flex items-center gap-1.5 text-left w-full px-1 py-0.5 rounded text-xs',
          'hover:bg-[var(--surface-hover)] transition-colors truncate',
          className
        )}
      >
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
        <span className="truncate text-[var(--text-primary)]">{event.title}</span>
      </button>
    );
  }

  return (
    <button
      onClick={() => onClick?.(event)}
      className={clsx(
        'w-full text-left rounded-lg px-2.5 py-1.5 transition-colors',
        'hover:brightness-110 cursor-pointer',
        className
      )}
      style={{
        backgroundColor: `${color}22`,
        borderLeft: `3px solid ${color}`,
      }}
    >
      <p className="text-xs font-medium text-[var(--text-primary)] truncate">
        {event.title}
      </p>
      <div className="flex items-center gap-2 mt-0.5">
        <span className="flex items-center gap-1 text-[10px] text-[var(--text-secondary)]">
          <Clock size={10} />
          {formatTime(event.startTime)} - {formatTime(event.endTime)}
        </span>
        {event.location && (
          <span className="flex items-center gap-1 text-[10px] text-[var(--text-secondary)] truncate">
            <MapPin size={10} />
            {event.location}
          </span>
        )}
      </div>
    </button>
  );
}
