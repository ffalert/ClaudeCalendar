'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import {
  CalendarDays,
  Home,
  LayoutDashboard,
  CheckSquare,
  Bot,
  Bell,
  Clock,
  DollarSign,
  ChevronDown,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  children?: { label: string; href: string; icon: React.ElementType }[];
}

const navItems: NavItem[] = [
  { label: 'Calendar', href: '/calendar', icon: CalendarDays },
  { label: 'Smart Home', href: '/home', icon: Home },
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    children: [
      { label: 'Agents', href: '/dashboard/agents', icon: Bot },
      { label: 'Alerts', href: '/dashboard/alerts', icon: Bell },
      { label: 'Scheduler', href: '/dashboard/scheduler', icon: Clock },
      { label: 'Costs', href: '/dashboard/costs', icon: DollarSign },
    ],
  },
  { label: 'Productivity', href: '/productivity', icon: CheckSquare },
];

export function Sidebar() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState<string | null>('Dashboard');

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-[var(--surface-elevated)] border-r border-[var(--border)] hidden md:flex flex-col z-30">
      <div className="px-6 py-5">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">SmartCal</h1>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + '/');
          const hasChildren = item.children && item.children.length > 0;
          const isExpanded = expanded === item.label;

          return (
            <div key={item.label}>
              {hasChildren ? (
                <button
                  onClick={() =>
                    setExpanded(isExpanded ? null : item.label)
                  }
                  className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[var(--primary)]/10 text-[var(--primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <Icon size={20} />
                  <span className="flex-1 text-left">{item.label}</span>
                  <ChevronDown
                    size={16}
                    className={clsx(
                      'transition-transform duration-200',
                      isExpanded && 'rotate-180'
                    )}
                  />
                </button>
              ) : (
                <Link
                  href={item.href}
                  className={clsx(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[var(--primary)]/10 text-[var(--primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </Link>
              )}

              {hasChildren && isExpanded && (
                <div className="ml-4 mt-1 space-y-1">
                  {item.children!.map((child) => {
                    const ChildIcon = child.icon;
                    const childActive = pathname === child.href;
                    return (
                      <Link
                        key={child.href}
                        href={child.href}
                        className={clsx(
                          'flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors',
                          childActive
                            ? 'bg-[var(--primary)]/10 text-[var(--primary)] font-medium'
                            : 'text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        <ChildIcon size={18} />
                        <span>{child.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
