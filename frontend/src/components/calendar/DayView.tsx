'use client';

import { useMemo, useEffect, useRef } from 'react';
import clsx from 'clsx';
import { format, isSameDay, setHours, setMinutes, differenceInMinutes } from 'date-fns';
import { EventCard } from './EventCard';
import { isToday } from '@/lib/utils/date';
import type { CalendarEvent } from '@/types/calendar';

interface DayViewProps {
  date: Date;
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  onSlotClick: (date: Date) => void;
}

const HOUR_HEIGHT = 60; // px per hour
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const START_SCROLL_HOUR = 6;

export function DayView({ date, events, onEventClick, onSlotClick }: DayViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const dayEvents = useMemo(
    () => events.filter((e) => isSameDay(new Date(e.startTime), date)),
    [events, date]
  );

  const allDayEvents = useMemo(
    () => dayEvents.filter((e) => e.allDay),
    [dayEvents]
  );

  const timedEvents = useMemo(
    () => dayEvents.filter((e) => !e.allDay),
    [dayEvents]
  );

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = START_SCROLL_HOUR * HOUR_HEIGHT;
    }
  }, [date]);

  const today = isToday(date);

  return (
    <div className="flex flex-col h-full">
      {/* All-day events */}
      {allDayEvents.length > 0 && (
        <div className="border-b border-[var(--border)] px-2 py-1.5 flex flex-wrap gap-1">
          <span className="text-[10px] text-[var(--text-muted)] self-center mr-1">All day</span>
          {allDayEvents.map((e) => (
            <EventCard key={e.id} event={e} compact onClick={onEventClick} />
          ))}
        </div>
      )}

      {/* Time grid */}
      <div ref={containerRef} className="flex-1 overflow-y-auto relative">
        <div className="relative" style={{ height: 24 * HOUR_HEIGHT }}>
          {/* Hour rows */}
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="absolute w-full flex border-b border-[var(--border)]/30"
              style={{ top: hour * HOUR_HEIGHT, height: HOUR_HEIGHT }}
            >
              <div className="w-14 shrink-0 pr-2 text-right">
                <span className="text-[10px] text-[var(--text-muted)] -translate-y-1/2 block">
                  {hour === 0 ? '' : format(setHours(setMinutes(date, 0), hour), 'h a')}
                </span>
              </div>
              <div
                className="flex-1 cursor-pointer hover:bg-[var(--surface-hover)]/30 transition-colors"
                onClick={() => {
                  const slotDate = setHours(setMinutes(date, 0), hour);
                  onSlotClick(slotDate);
                }}
              />
            </div>
          ))}

          {/* Current time indicator */}
          {today && <CurrentTimeIndicator />}

          {/* Timed events */}
          {timedEvents.map((event) => {
            const start = new Date(event.startTime);
            const end = new Date(event.endTime);
            const startMinutes = start.getHours() * 60 + start.getMinutes();
            const duration = differenceInMinutes(end, start);
            const top = (startMinutes / 60) * HOUR_HEIGHT;
            const height = Math.max((duration / 60) * HOUR_HEIGHT, 24);

            return (
              <div
                key={event.id}
                className="absolute left-14 right-2"
                style={{ top, height }}
              >
                <EventCard
                  event={event}
                  onClick={onEventClick}
                  className="h-full overflow-hidden"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CurrentTimeIndicator() {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const top = (minutes / 60) * HOUR_HEIGHT;

  return (
    <div className="absolute left-12 right-0 z-10 pointer-events-none" style={{ top }}>
      <div className="flex items-center">
        <div className="w-2.5 h-2.5 rounded-full bg-[var(--error)] -ml-1" />
        <div className="flex-1 h-0.5 bg-[var(--error)]" />
      </div>
    </div>
  );
}
