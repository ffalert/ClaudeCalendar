'use client';

import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toggle } from '@/components/ui/Toggle';
import { useToast } from '@/components/ui/Toast';
import {
  useCreateEvent,
  useUpdateEvent,
  useDeleteEvent,
  useCalendars,
} from '@/hooks/use-calendar-events';
import type { CalendarEvent, EventFormData } from '@/types/calendar';

interface EventFormProps {
  open: boolean;
  onClose: () => void;
  event?: CalendarEvent | null;
  defaultDate?: Date;
}

const COLORS = [
  '#3b82f6',
  '#ef4444',
  '#22c55e',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#f97316',
];

function toLocalDatetime(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

export function EventForm({ open, onClose, event, defaultDate }: EventFormProps) {
  const { toast } = useToast();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();
  const { data: calendars } = useCalendars();

  const isEdit = !!event;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [allDay, setAllDay] = useState(false);
  const [color, setColor] = useState(COLORS[0]);
  const [calendarId, setCalendarId] = useState('');
  const [recurrenceRule, setRecurrenceRule] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;

    if (event) {
      setTitle(event.title);
      setDescription(event.description || '');
      setLocation(event.location || '');
      setStartTime(toLocalDatetime(new Date(event.startTime)));
      setEndTime(toLocalDatetime(new Date(event.endTime)));
      setAllDay(event.allDay);
      setColor(event.color || COLORS[0]);
      setCalendarId(event.calendarId);
      setRecurrenceRule(event.recurrenceRule || '');
    } else {
      const start = defaultDate || new Date();
      const end = new Date(start.getTime() + 60 * 60 * 1000);
      setTitle('');
      setDescription('');
      setLocation('');
      setStartTime(toLocalDatetime(start));
      setEndTime(toLocalDatetime(end));
      setAllDay(false);
      setColor(COLORS[0]);
      setCalendarId(calendars?.[0]?.id || 'default');
      setRecurrenceRule('');
    }
    setErrors({});
  }, [open, event, defaultDate, calendars]);

  const validate = useCallback((): boolean => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'Title is required';
    if (!allDay && startTime && endTime && new Date(endTime) <= new Date(startTime)) {
      errs.endTime = 'End must be after start';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }, [title, allDay, startTime, endTime]);

  const handleSubmit = async () => {
    if (!validate()) return;

    const data: EventFormData = {
      title: title.trim(),
      description: description.trim() || undefined,
      location: location.trim() || undefined,
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      allDay,
      color,
      calendarId,
      recurrenceRule: recurrenceRule.trim() || undefined,
    };

    try {
      if (isEdit && event) {
        await updateEvent.mutateAsync({ id: event.id, data });
        toast('success', 'Event updated');
      } else {
        await createEvent.mutateAsync(data);
        toast('success', 'Event created');
      }
      onClose();
    } catch {
      toast('error', 'Failed to save event');
    }
  };

  const handleDelete = async () => {
    if (!event) return;
    try {
      await deleteEvent.mutateAsync(event.id);
      toast('success', 'Event deleted');
      onClose();
    } catch {
      toast('error', 'Failed to delete event');
    }
  };

  const loading = createEvent.isPending || updateEvent.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Event' : 'New Event'}
      footer={
        <>
          {isEdit && (
            <Button
              variant="danger"
              size="sm"
              icon={<Trash2 size={14} />}
              onClick={handleDelete}
              loading={deleteEvent.isPending}
              className="mr-auto"
            >
              Delete
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} loading={loading}>
            {isEdit ? 'Save' : 'Create'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event title"
          error={errors.title}
          autoFocus
        />

        <div className="flex items-center gap-4">
          <Toggle label="All day" checked={allDay} onChange={setAllDay} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Start"
            type={allDay ? 'date' : 'datetime-local'}
            value={allDay ? startTime.split('T')[0] : startTime}
            onChange={(e) => setStartTime(allDay ? `${e.target.value}T00:00` : e.target.value)}
          />
          <Input
            label="End"
            type={allDay ? 'date' : 'datetime-local'}
            value={allDay ? endTime.split('T')[0] : endTime}
            onChange={(e) => setEndTime(allDay ? `${e.target.value}T23:59` : e.target.value)}
            error={errors.endTime}
          />
        </div>

        <Input
          label="Location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Add location"
        />

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-[var(--text-secondary)]">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add description"
            rows={3}
            className="w-full rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-colors duration-150 px-3 py-2 text-sm resize-none"
          />
        </div>

        {/* Color picker */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-[var(--text-secondary)]">Color</label>
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className="w-7 h-7 rounded-full border-2 transition-transform"
                style={{
                  backgroundColor: c,
                  borderColor: color === c ? 'white' : 'transparent',
                  transform: color === c ? 'scale(1.15)' : 'scale(1)',
                }}
              />
            ))}
          </div>
        </div>

        {/* Calendar selector */}
        {calendars && calendars.length > 1 && (
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-secondary)]">
              Calendar
            </label>
            <select
              value={calendarId}
              onChange={(e) => setCalendarId(e.target.value)}
              className="w-full h-10 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent"
            >
              {calendars.map((cal) => (
                <option key={cal.id} value={cal.id}>
                  {cal.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Recurrence */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-[var(--text-secondary)]">
            Repeat
          </label>
          <select
            value={recurrenceRule}
            onChange={(e) => setRecurrenceRule(e.target.value)}
            className="w-full h-10 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent"
          >
            <option value="">Does not repeat</option>
            <option value="FREQ=DAILY">Daily</option>
            <option value="FREQ=WEEKLY">Weekly</option>
            <option value="FREQ=MONTHLY">Monthly</option>
            <option value="FREQ=YEARLY">Yearly</option>
          </select>
        </div>
      </div>
    </Modal>
  );
}
