export type ViewMode = 'day' | 'week' | 'month';

export interface Calendar {
  id: string;
  name: string;
  color: string;
  googleCalendarId?: string;
  isPrimary: boolean;
}

export interface CalendarEvent {
  id: string;
  calendarId: string;
  title: string;
  description?: string;
  location?: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  color?: string;
  recurrenceRule?: string;
  googleEventId?: string;
}

export interface EventFormData {
  title: string;
  description?: string;
  location?: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  color?: string;
  calendarId: string;
  recurrenceRule?: string;
}
