'use client';

import { useMemo } from 'react';
import clsx from 'clsx';
import { format, isSameDay, isSameMonth } from 'date-fns';
import { EventCard } from './EventCard';
import { getMonthDays, isToday } from '@/lib/utils/date';
import type { CalendarEvent } from '@/types/calendar';

interface MonthViewProps {
  date: Date;
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  onDayClick: (date: Date) => void;
}

const MAX_VISIBLE_EVENTS = 3;
const DAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function MonthView({ date, events, onEventClick, onDayClick }: MonthViewProps) {
  const days = useMemo(() => getMonthDays(date), [date]);
  const weeks = useMemo(() => {
    const result: Date[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      result.push(days.slice(i, i + 7));
    }
    return result;
  }, [days]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((e) => {
      const key = format(new Date(e.startTime), 'yyyy-MM-dd');
      const existing = map.get(key) || [];
      existing.push(e);
      map.set(key, existing);
    });
    return map;
  }, [events]);

  return (
    <div className="flex flex-col h-full">
      {/* Day headers */}
      <div className="grid grid-cols-7 border-b border-[var(--border)]">
        {DAY_HEADERS.map((d) => (
          <div
            key={d}
            className="text-xs font-medium text-[var(--text-muted)] text-center py-2"
          >
            {d}
          </div>
        ))}
      </div>

      {/* Week rows */}
      <div className="flex-1 grid grid-rows-[repeat(auto-fill,minmax(0,1fr))]">
        {weeks.map((week, wi) => (
          <div
            key={wi}
            className="grid grid-cols-7 border-b border-[var(--border)]/30 min-h-[80px]"
          >
            {week.map((day) => {
              const inMonth = isSameMonth(day, date);
              const today = isToday(day);
              const dayKey = format(day, 'yyyy-MM-dd');
              const dayEvents = eventsByDay.get(dayKey) || [];
              const overflow = dayEvents.length - MAX_VISIBLE_EVENTS;

              return (
                <div
                  key={day.toISOString()}
                  className={clsx(
                    'border-r border-[var(--border)]/20 last:border-r-0 p-1 cursor-pointer',
                    'hover:bg-[var(--surface-hover)]/30 transition-colors',
                    !inMonth && 'opacity-30'
                  )}
                  onClick={() => onDayClick(day)}
                >
                  <span
                    className={clsx(
                      'inline-flex items-center justify-center w-6 h-6 rounded-full text-xs mb-0.5',
                      today
                        ? 'bg-[var(--primary)] text-white font-bold'
                        : 'text-[var(--text-primary)]'
                    )}
                  >
                    {format(day, 'd')}
                  </span>

                  <div className="space-y-0.5">
                    {dayEvents.slice(0, MAX_VISIBLE_EVENTS).map((e) => (
                      <EventCard
                        key={e.id}
                        event={e}
                        compact
                        onClick={(ev) => {
                          // Stop propagation so day click doesn't fire
                          onEventClick(ev);
                        }}
                      />
                    ))}
                    {overflow > 0 && (
                      <p className="text-[10px] text-[var(--text-muted)] px-1">
                        +{overflow} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
