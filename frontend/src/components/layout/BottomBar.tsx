'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { CalendarDays, Home, LayoutDashboard, CheckSquare } from 'lucide-react';

const items = [
  { label: 'Calendar', href: '/calendar', icon: CalendarDays },
  { label: 'Home', href: '/home', icon: Home },
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Tasks', href: '/productivity', icon: CheckSquare },
];

export function BottomBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 md:hidden bg-[var(--surface-elevated)] border-t border-[var(--border)] safe-area-pb">
      <div className="flex items-center justify-around h-16">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-colors',
                isActive
                  ? 'text-[var(--primary)]'
                  : 'text-[var(--text-muted)]'
              )}
            >
              <Icon size={22} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
