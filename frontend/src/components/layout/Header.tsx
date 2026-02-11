'use client';

import { usePathname } from 'next/navigation';
import { Bell, Settings } from 'lucide-react';
import { format } from 'date-fns';
import { useUIStore } from '@/store/ui-store';

const pageTitles: Record<string, string> = {
  '/calendar': 'Calendar',
  '/home': 'Smart Home',
  '/home/setup': 'Smart Home Setup',
  '/dashboard': 'Dashboard',
  '/dashboard/agents': 'Agents',
  '/dashboard/alerts': 'Alerts',
  '/dashboard/scheduler': 'Scheduler',
  '/dashboard/costs': 'Costs',
  '/productivity': 'Productivity',
};

export function Header() {
  const pathname = usePathname();
  const notifications = useUIStore((s) => s.notifications);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const title = pageTitles[pathname] || 'SmartCal';

  return (
    <header className="sticky top-0 z-20 h-14 flex items-center justify-between px-6 bg-[var(--surface)]/80 backdrop-blur-md border-b border-[var(--border)]">
      <div className="flex items-center gap-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">{title}</h2>
        <span className="text-sm text-[var(--text-muted)] hidden sm:block">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button className="relative p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors">
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 h-4 min-w-4 px-1 flex items-center justify-center rounded-full bg-[var(--error)] text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </button>
        <button className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors">
          <Settings size={20} />
        </button>
      </div>
    </header>
  );
}
