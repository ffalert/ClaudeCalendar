'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { AlertCircle, Info, AlertTriangle, Bug, Filter } from 'lucide-react';
import type { AgentLog } from '@/types/agent';

interface AgentLogViewerProps {
  logs: AgentLog[];
  streaming?: boolean;
}

const levelConfig: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  info: { icon: Info, color: 'text-[var(--primary)]', label: 'Info' },
  warning: { icon: AlertTriangle, color: 'text-[var(--warning)]', label: 'Warn' },
  error: { icon: AlertCircle, color: 'text-[var(--error)]', label: 'Error' },
  debug: { icon: Bug, color: 'text-[var(--text-muted)]', label: 'Debug' },
};

const ALL_LEVELS = ['info', 'warning', 'error', 'debug'];

export function AgentLogViewer({ logs, streaming }: AgentLogViewerProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [filterLevels, setFilterLevels] = useState<Set<string>>(new Set(ALL_LEVELS));
  const [showFilter, setShowFilter] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs.length]);

  const toggleLevel = (level: string) => {
    setFilterLevels((prev) => {
      const next = new Set(prev);
      if (next.has(level)) {
        if (next.size > 1) next.delete(level);
      } else {
        next.add(level);
      }
      return next;
    });
  };

  const filteredLogs = logs.filter((log) => filterLevels.has(log.level));

  return (
    <div className="bg-[var(--surface)] rounded-xl border border-[var(--border)] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border)]">
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          Agent Logs ({filteredLogs.length}{filteredLogs.length !== logs.length ? `/${logs.length}` : ''})
        </span>
        <div className="flex items-center gap-2">
          {streaming && (
            <span className="flex items-center gap-1.5 text-xs text-[var(--success)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)] animate-pulse" />
              Live
            </span>
          )}
          <button
            onClick={() => setShowFilter(!showFilter)}
            className={clsx(
              'p-1 rounded-lg transition-colors',
              showFilter
                ? 'text-[var(--primary)] bg-[var(--primary)]/10'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            )}
          >
            <Filter size={14} />
          </button>
        </div>
      </div>

      {showFilter && (
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-[var(--border)]">
          {ALL_LEVELS.map((level) => {
            const cfg = levelConfig[level];
            const active = filterLevels.has(level);
            return (
              <button
                key={level}
                onClick={() => toggleLevel(level)}
                className={clsx(
                  'px-2 py-1 rounded-lg text-[10px] font-medium transition-colors border',
                  active
                    ? 'bg-[var(--surface-elevated)] border-[var(--border)] text-[var(--text-primary)]'
                    : 'bg-transparent border-transparent text-[var(--text-muted)] opacity-50'
                )}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="max-h-96 overflow-y-auto p-2 space-y-1 font-mono text-xs">
        {filteredLogs.length === 0 && (
          <p className="text-center text-[var(--text-muted)] py-8">No logs yet</p>
        )}
        {filteredLogs.map((log) => {
          const config = levelConfig[log.level] || levelConfig.info;
          const Icon = config.icon;
          const time = new Date(log.createdAt).toLocaleTimeString();

          return (
            <div
              key={log.id}
              className="flex items-start gap-2 px-2 py-1 rounded hover:bg-[var(--surface-elevated)] transition-colors"
            >
              <Icon size={14} className={clsx('shrink-0 mt-0.5', config.color)} />
              <span className="text-[var(--text-muted)] shrink-0">{time}</span>
              <span className="text-[var(--text-primary)] break-all">{log.message}</span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
