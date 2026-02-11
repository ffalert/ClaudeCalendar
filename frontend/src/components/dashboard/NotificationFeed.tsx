'use client';

import clsx from 'clsx';
import { Bell, Bot, Calendar, AlertTriangle, Info, Check, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Notification } from '@/types/productivity';

interface NotificationFeedProps {
  notifications: Notification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead?: () => void;
}

const sourceIcons: Record<string, React.ElementType> = {
  agent: Bot,
  calendar: Calendar,
  alert: AlertTriangle,
  system: Info,
};

export function NotificationFeed({ notifications, onMarkRead, onMarkAllRead }: NotificationFeedProps) {
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  if (notifications.length === 0) {
    return (
      <div className="text-center py-8">
        <Bell size={32} className="mx-auto text-[var(--text-muted)] mb-2" />
        <p className="text-sm text-[var(--text-muted)]">No notifications</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {unreadCount > 0 && onMarkAllRead && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            icon={<CheckCheck size={14} />}
            onClick={onMarkAllRead}
          >
            Mark all read
          </Button>
        </div>
      )}

      <div className="space-y-1">
        {notifications.map((notif) => {
          const Icon = sourceIcons[notif.source] || Bell;
          const timeAgo = getRelativeTime(notif.createdAt);

          return (
            <div
              key={notif.id}
              className={clsx(
                'flex items-start gap-3 p-3 rounded-xl transition-colors',
                notif.isRead ? 'bg-transparent' : 'bg-[var(--primary)]/5'
              )}
            >
              <div
                className={clsx(
                  'h-8 w-8 rounded-lg flex items-center justify-center shrink-0 relative',
                  notif.isRead
                    ? 'bg-[var(--surface-hover)] text-[var(--text-muted)]'
                    : 'bg-[var(--primary)]/10 text-[var(--primary)]'
                )}
              >
                <Icon size={16} />
                {!notif.isRead && (
                  <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[var(--primary)]" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {notif.title}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] shrink-0">{timeAgo}</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                  {notif.message}
                </p>
              </div>
              {!notif.isRead && (
                <button
                  onClick={() => onMarkRead(notif.id)}
                  className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--success)] hover:bg-[var(--surface-hover)] transition-colors shrink-0"
                  title="Mark as read"
                >
                  <Check size={14} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getRelativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return 'now';
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d`;
}
