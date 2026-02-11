'use client';

import { useMemo, useEffect, useRef } from 'react';
import clsx from 'clsx';
import {
  format,
  isSameDay,
  setHours,
  setMinutes,
  differenceInMinutes,
} from 'date-fns';
import { EventCard } from './EventCard';
import { getWeekDays, isToday } from '@/lib/utils/date';
import type { CalendarEvent } from '@/types/calendar';

interface WeekViewProps {
  date: Date;
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  onSlotClick: (date: Date) => void;
}

const HOUR_HEIGHT = 56;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const START_SCROLL_HOUR = 6;

export function WeekView({ date, events, onEventClick, onSlotClick }: WeekViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const weekDays = useMemo(() => getWeekDays(date), [date]);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = START_SCROLL_HOUR * HOUR_HEIGHT;
    }
  }, [date]);

  const allDayEvents = useMemo(
    () => events.filter((e) => e.allDay),
    [events]
  );

  const timedEvents = useMemo(
    () => events.filter((e) => !e.allDay),
    [events]
  );

  return (
    <div className="flex flex-col h-full">
      {/* Day headers */}
      <div className="flex border-b border-[var(--border)] sticky top-0 z-20 bg-[var(--surface-elevated)]">
        <div className="w-14 shrink-0" />
        {weekDays.map((day) => {
          const today = isToday(day);
          return (
            <div
              key={day.toISOString()}
              className={clsx(
                'flex-1 text-center py-2 border-l border-[var(--border)]/30',
                today && 'bg-[var(--primary)]/5'
              )}
            >
              <p className="text-[10px] text-[var(--text-muted)] uppercase">
                {format(day, 'EEE')}
              </p>
              <p
                className={clsx(
                  'text-sm font-semibold mt-0.5',
                  today
                    ? 'text-[var(--primary)]'
                    : 'text-[var(--text-primary)]'
                )}
              >
                {format(day, 'd')}
              </p>
            </div>
          );
        })}
      </div>

      {/* All-day events row */}
      {allDayEvents.length > 0 && (
        <div className="flex border-b border-[var(--border)]">
          <div className="w-14 shrink-0 text-[10px] text-[var(--text-muted)] pr-2 text-right pt-1">
            All day
          </div>
          {weekDays.map((day) => {
            const dayAllDay = allDayEvents.filter((e) =>
              isSameDay(new Date(e.startTime), day)
            );
            return (
              <div
                key={day.toISOString()}
                className="flex-1 border-l border-[var(--border)]/30 px-0.5 py-1 flex flex-col gap-0.5"
              >
                {dayAllDay.map((e) => (
                  <EventCard key={e.id} event={e} compact onClick={onEventClick} />
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Time grid */}
      <div ref={containerRef} className="flex-1 overflow-y-auto relative">
        <div className="relative" style={{ height: 24 * HOUR_HEIGHT }}>
          {/* Hour rows */}
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="absolute w-full flex border-b border-[var(--border)]/20"
              style={{ top: hour * HOUR_HEIGHT, height: HOUR_HEIGHT }}
            >
              <div className="w-14 shrink-0 pr-2 text-right">
                <span className="text-[10px] text-[var(--text-muted)] -translate-y-1/2 block">
                  {hour === 0 ? '' : format(setHours(setMinutes(new Date(), 0), hour), 'h a')}
                </span>
              </div>
              {weekDays.map((day) => (
                <div
                  key={day.toISOString()}
                  className={clsx(
                    'flex-1 border-l border-[var(--border)]/20 cursor-pointer',
                    'hover:bg-[var(--surface-hover)]/30 transition-colors',
                    isToday(day) && 'bg-[var(--primary)]/5'
                  )}
                  onClick={() => {
                    const slotDate = setHours(setMinutes(day, 0), hour);
                    onSlotClick(slotDate);
                  }}
                />
              ))}
            </div>
          ))}

          {/* Current time indicator */}
          {weekDays.some(isToday) && (
            <WeekCurrentTimeIndicator weekDays={weekDays} />
          )}

          {/* Timed events */}
          {weekDays.map((day, dayIndex) => {
            const dayTimedEvents = timedEvents.filter((e) =>
              isSameDay(new Date(e.startTime), day)
            );

            return dayTimedEvents.map((event) => {
              const start = new Date(event.startTime);
              const end = new Date(event.endTime);
              const startMinutes = start.getHours() * 60 + start.getMinutes();
              const duration = differenceInMinutes(end, start);
              const top = (startMinutes / 60) * HOUR_HEIGHT;
              const height = Math.max((duration / 60) * HOUR_HEIGHT, 20);

              // Calculate left/width based on column position
              const colWidth = `calc((100% - 3.5rem) / 7)`;
              const left = `calc(3.5rem + ${dayIndex} * ${colWidth})`;

              return (
                <div
                  key={event.id}
                  className="absolute px-0.5"
                  style={{
                    top,
                    height,
                    left,
                    width: colWidth,
                  }}
                >
                  <EventCard
                    event={event}
                    onClick={onEventClick}
                    className="h-full overflow-hidden text-[10px]"
                  />
                </div>
              );
            });
          })}
        </div>
      </div>
    </div>
  );
}

function WeekCurrentTimeIndicator({ weekDays }: { weekDays: Date[] }) {
  const now = new Date();
  const todayIndex = weekDays.findIndex(isToday);
  if (todayIndex === -1) return null;

  const minutes = now.getHours() * 60 + now.getMinutes();
  const top = (minutes / 60) * HOUR_HEIGHT;

  const left = `calc(3.5rem + ${todayIndex} * ((100% - 3.5rem) / 7))`;
  const width = `calc((100% - 3.5rem) / 7)`;

  return (
    <div
      className="absolute z-10 pointer-events-none"
      style={{ top, left, width }}
    >
      <div className="flex items-center">
        <div className="w-2 h-2 rounded-full bg-[var(--error)] -ml-1" />
        <div className="flex-1 h-0.5 bg-[var(--error)]" />
      </div>
    </div>
  );
}
