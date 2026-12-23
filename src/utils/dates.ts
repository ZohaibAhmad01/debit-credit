import { format, formatDistanceToNow, isToday, isTomorrow, isPast } from 'date-fns';

export function formatDate(date: Date): string {
  return format(date, 'd MMM yyyy');
}

export function formatDateShort(date: Date): string {
  return format(date, 'd MMM');
}

export function formatDateFull(date: Date): string {
  return format(date, 'd MMMM yyyy');
}

export function formatDateISO(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function formatRelativeDate(date: Date): string {
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  return format(date, 'd MMM yyyy');
}

export function formatTimeAgo(date: Date): string {
  return formatDistanceToNow(date, { addSuffix: true });
}

export function isDateOverdue(date: Date | null): boolean {
  if (!date) return false;
  return isPast(date) && !isToday(date);
}

export function getDaysUntil(date: Date): number {
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDueDate(date: Date | null): string | null {
  if (!date) return null;
  const days = getDaysUntil(date);
  if (days < 0) return `Overdue ${Math.abs(days)}d`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days <= 7) return `Due in ${days}d`;
  return `Due ${format(date, 'd MMM')}`;
}
