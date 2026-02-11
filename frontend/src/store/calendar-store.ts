'use client';

import { create } from 'zustand';
import type { CalendarEvent, ViewMode } from '@/types/calendar';

interface CalendarStore {
  selectedDate: Date;
  viewMode: ViewMode;
  events: CalendarEvent[];
  selectedEvent: CalendarEvent | null;
  setDate: (date: Date) => void;
  setView: (mode: ViewMode) => void;
  setEvents: (events: CalendarEvent[]) => void;
  selectEvent: (event: CalendarEvent | null) => void;
  clearSelection: () => void;
}

export const useCalendarStore = create<CalendarStore>((set) => ({
  selectedDate: new Date(),
  viewMode: 'week',
  events: [],
  selectedEvent: null,
  setDate: (date) => set({ selectedDate: date }),
  setView: (mode) => set({ viewMode: mode }),
  setEvents: (events) => set({ events }),
  selectEvent: (event) => set({ selectedEvent: event }),
  clearSelection: () => set({ selectedEvent: null }),
}));
