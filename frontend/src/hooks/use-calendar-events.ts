'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import type { CalendarEvent, Calendar, EventFormData } from '@/types/calendar';

export function useCalendarEvents(start: string, end: string, calendarId?: string) {
  return useQuery<CalendarEvent[]>({
    queryKey: ['events', start, end, calendarId],
    queryFn: () => {
      const params = new URLSearchParams({ start, end });
      if (calendarId) params.set('calendar_id', calendarId);
      return api.get<CalendarEvent[]>(`/api/v1/events?${params}`);
    },
    enabled: !!start && !!end,
  });
}

export function useCalendars() {
  return useQuery<Calendar[]>({
    queryKey: ['calendars'],
    queryFn: () => api.get<Calendar[]>('/api/v1/calendars'),
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: EventFormData) =>
      api.post<CalendarEvent>('/api/v1/events', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<EventFormData> }) =>
      api.put<CalendarEvent>(`/api/v1/events/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.del<void>(`/api/v1/events/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}
