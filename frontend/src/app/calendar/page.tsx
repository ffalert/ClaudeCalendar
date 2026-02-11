'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  format,
  addDays,
  subDays,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfDay,
  endOfDay,
} from 'date-fns';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useCalendarStore } from '@/store/calendar-store';
import { useCalendarEvents } from '@/hooks/use-calendar-events';
import { CalendarGrid } from '@/components/calendar/CalendarGrid';
import { MiniCalendar } from '@/components/calendar/MiniCalendar';
import { WeatherStrip } from '@/components/calendar/WeatherStrip';
import { EventForm } from '@/components/calendar/EventForm';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import type { CalendarEvent, ViewMode } from '@/types/calendar';

export default function CalendarPage() {
  const { selectedDate, viewMode, setDate, setView, selectEvent, selectedEvent } =
    useCalendarStore();

  const [showEventForm, setShowEventForm] = useState(false);
  const [formDefaultDate, setFormDefaultDate] = useState<Date | undefined>();
  const [miniCalMonth, setMiniCalMonth] = useState(new Date());
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Compute visible date range based on view mode
  const { rangeStart, rangeEnd } = useMemo(() => {
    switch (viewMode) {
      case 'day':
        return {
          rangeStart: startOfDay(selectedDate).toISOString(),
          rangeEnd: endOfDay(selectedDate).toISOString(),
        };
      case 'week':
        return {
          rangeStart: startOfWeek(selectedDate, { weekStartsOn: 0 }).toISOString(),
          rangeEnd: endOfWeek(selectedDate, { weekStartsOn: 0 }).toISOString(),
        };
      case 'month':
        return {
          rangeStart: startOfWeek(startOfMonth(selectedDate), { weekStartsOn: 0 }).toISOString(),
          rangeEnd: endOfWeek(endOfMonth(selectedDate), { weekStartsOn: 0 }).toISOString(),
        };
    }
  }, [selectedDate, viewMode]);

  const { data: events = [], isLoading } = useCalendarEvents(rangeStart, rangeEnd);

  const navigate = useCallback(
    (direction: 'prev' | 'next') => {
      const fn = direction === 'next'
        ? viewMode === 'day' ? addDays : viewMode === 'week' ? addWeeks : addMonths
        : viewMode === 'day' ? subDays : viewMode === 'week' ? subWeeks : subMonths;
      setDate(fn(selectedDate, 1));
    },
    [viewMode, selectedDate, setDate]
  );

  const goToToday = useCallback(() => setDate(new Date()), [setDate]);

  const handleEventClick = useCallback(
    (event: CalendarEvent) => {
      selectEvent(event);
      setFormDefaultDate(undefined);
      setShowEventForm(true);
    },
    [selectEvent]
  );

  const handleSlotClick = useCallback((date: Date) => {
    selectEvent(null);
    setFormDefaultDate(date);
    setShowEventForm(true);
  }, [selectEvent]);

  const handleDayClick = useCallback(
    (date: Date) => {
      setDate(date);
      setView('day');
    },
    [setDate, setView]
  );

  const handleNewEvent = useCallback(() => {
    selectEvent(null);
    setFormDefaultDate(undefined);
    setShowEventForm(true);
  }, [selectEvent]);

  const handleCloseForm = useCallback(() => {
    setShowEventForm(false);
    selectEvent(null);
    setFormDefaultDate(undefined);
  }, [selectEvent]);

  const headerTitle = useMemo(() => {
    switch (viewMode) {
      case 'day':
        return format(selectedDate, 'EEEE, MMMM d, yyyy');
      case 'week': {
        const weekStart = startOfWeek(selectedDate, { weekStartsOn: 0 });
        const weekEnd = endOfWeek(selectedDate, { weekStartsOn: 0 });
        return `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`;
      }
      case 'month':
        return format(selectedDate, 'MMMM yyyy');
    }
  }, [selectedDate, viewMode]);

  const VIEW_OPTIONS: { label: string; value: ViewMode }[] = [
    { label: 'Day', value: 'day' },
    { label: 'Week', value: 'week' },
    { label: 'Month', value: 'month' },
  ];

  return (
    <div className="flex h-[calc(100vh-7rem)] md:h-[calc(100vh-5rem)] gap-4">
      {/* Sidebar - hidden on mobile */}
      <aside
        className={clsx(
          'hidden lg:flex flex-col gap-4 w-64 shrink-0',
          !sidebarOpen && 'lg:hidden'
        )}
      >
        <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-3">
          <MiniCalendar
            selectedDate={selectedDate}
            displayMonth={miniCalMonth}
            events={events}
            onSelectDate={(date) => {
              setDate(date);
              setMiniCalMonth(date);
            }}
            onChangeMonth={setMiniCalMonth}
          />
        </div>

        <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-3">
          <h3 className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
            Weather
          </h3>
          <WeatherStrip />
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={goToToday}>
              Today
            </Button>
            <button
              onClick={() => navigate('prev')}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => navigate('next')}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors"
            >
              <ChevronRight size={18} />
            </button>
            <h2 className="text-base md:text-lg font-semibold text-[var(--text-primary)] whitespace-nowrap">
              {headerTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* View mode toggle */}
            <div className="flex bg-[var(--surface)] rounded-lg border border-[var(--border)] p-0.5">
              {VIEW_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setView(opt.value)}
                  className={clsx(
                    'px-3 py-1 text-xs font-medium rounded-md transition-colors',
                    viewMode === opt.value
                      ? 'bg-[var(--primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Button
              size="sm"
              icon={<Plus size={16} />}
              onClick={handleNewEvent}
            >
              <span className="hidden sm:inline">New Event</span>
            </Button>
          </div>
        </div>

        {/* Calendar grid */}
        <div className="flex-1 bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] overflow-hidden relative">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-[var(--surface-elevated)]/80 z-30">
              <Spinner size="lg" />
            </div>
          )}
          <CalendarGrid
            viewMode={viewMode}
            selectedDate={selectedDate}
            events={events}
            onEventClick={handleEventClick}
            onSlotClick={handleSlotClick}
            onDayClick={handleDayClick}
          />
        </div>
      </div>

      {/* Event form modal */}
      <EventForm
        open={showEventForm}
        onClose={handleCloseForm}
        event={selectedEvent}
        defaultDate={formDefaultDate}
      />
    </div>
  );
}
