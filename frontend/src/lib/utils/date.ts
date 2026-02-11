import {
  format,
  formatRelative,
  isToday as isTodayFn,
  isSameDay as isSameDayFn,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
} from 'date-fns';

export function formatTime(date: Date | string): string {
  return format(new Date(date), 'h:mm a');
}

export function formatDate(date: Date | string): string {
  return format(new Date(date), 'MMM d, yyyy');
}

export function formatDateRelative(date: Date | string): string {
  return formatRelative(new Date(date), new Date());
}

export function getWeekDays(date: Date): Date[] {
  const start = startOfWeek(date, { weekStartsOn: 0 });
  const end = endOfWeek(date, { weekStartsOn: 0 });
  return eachDayOfInterval({ start, end });
}

export function getMonthDays(date: Date): Date[] {
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(date);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  return eachDayOfInterval({ start: calStart, end: calEnd });
}

export function isToday(date: Date): boolean {
  return isTodayFn(date);
}

export function isSameDay(a: Date, b: Date): boolean {
  return isSameDayFn(a, b);
}
