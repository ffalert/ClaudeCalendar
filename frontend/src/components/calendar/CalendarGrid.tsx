'use client';

import type { ViewMode, CalendarEvent } from '@/types/calendar';
import { DayView } from './DayView';
import { WeekView } from './WeekView';
import { MonthView } from './MonthView';

interface CalendarGridProps {
  viewMode: ViewMode;
  selectedDate: Date;
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  onSlotClick: (date: Date) => void;
  onDayClick: (date: Date) => void;
}

export function CalendarGrid({
  viewMode,
  selectedDate,
  events,
  onEventClick,
  onSlotClick,
  onDayClick,
}: CalendarGridProps) {
  switch (viewMode) {
    case 'day':
      return (
        <DayView
          date={selectedDate}
          events={events}
          onEventClick={onEventClick}
          onSlotClick={onSlotClick}
        />
      );
    case 'week':
      return (
        <WeekView
          date={selectedDate}
          events={events}
          onEventClick={onEventClick}
          onSlotClick={onSlotClick}
        />
      );
    case 'month':
      return (
        <MonthView
          date={selectedDate}
          events={events}
          onEventClick={onEventClick}
          onDayClick={onDayClick}
        />
      );
  }
}
