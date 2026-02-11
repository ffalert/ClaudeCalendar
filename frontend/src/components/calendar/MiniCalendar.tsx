'use client';

import { useMemo } from 'react';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, addMonths, subMonths, isSameMonth } from 'date-fns';
import { getMonthDays, isToday, isSameDay } from '@/lib/utils/date';
import type { CalendarEvent } from '@/types/calendar';

interface MiniCalendarProps {
  selectedDate: Date;
  displayMonth: Date;
  events?: CalendarEvent[];
  onSelectDate: (date: Date) => void;
  onChangeMonth: (date: Date) => void;
}

const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function MiniCalendar({
  selectedDate,
  displayMonth,
  events = [],
  onSelectDate,
  onChangeMonth,
}: MiniCalendarProps) {
  const days = useMemo(() => getMonthDays(displayMonth), [displayMonth]);

  const eventDays = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => {
      set.add(format(new Date(e.startTime), 'yyyy-MM-dd'));
    });
    return set;
  }, [events]);

  return (
    <div className="select-none">
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => onChangeMonth(subMonths(displayMonth, 1))}
          className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm font-semibold text-[var(--text-primary)]">
          {format(displayMonth, 'MMMM yyyy')}
        </span>
        <button
          onClick={() => onChangeMonth(addMonths(displayMonth, 1))}
          className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {DAY_LABELS.map((d) => (
          <div
            key={d}
            className="text-[10px] font-medium text-[var(--text-muted)] text-center py-1"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {days.map((day) => {
          const inMonth = isSameMonth(day, displayMonth);
          const today = isToday(day);
          const selected = isSameDay(day, selectedDate);
          const hasEvent = eventDays.has(format(day, 'yyyy-MM-dd'));

          return (
            <button
              key={day.toISOString()}
              onClick={() => onSelectDate(day)}
              className={clsx(
                'relative flex flex-col items-center justify-center w-8 h-8 rounded-lg text-xs transition-colors',
                !inMonth && 'text-[var(--text-muted)] opacity-40',
                inMonth && !selected && !today && 'text-[var(--text-primary)] hover:bg-[var(--surface-hover)]',
                today && !selected && 'text-[var(--primary)] font-bold',
                selected && 'bg-[var(--primary)] text-white font-bold'
              )}
            >
              {format(day, 'd')}
              {hasEvent && (
                <span
                  className={clsx(
                    'absolute bottom-0.5 w-1 h-1 rounded-full',
                    selected ? 'bg-white' : 'bg-[var(--primary)]'
                  )}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
