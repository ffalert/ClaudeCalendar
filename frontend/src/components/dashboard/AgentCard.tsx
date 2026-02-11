'use client';

import clsx from 'clsx';
import { Bot, Play, Square, RotateCcw, ChevronRight, Clock, Timer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { AgentDefinition, AgentRun, AgentStatus } from '@/types/agent';

interface AgentCardProps {
  agent: AgentDefinition;
  latestRun?: AgentRun;
  onRun: (agentId: string) => void;
  onStop: (runId: string) => void;
  onViewLogs: (agentId: string) => void;
}

const statusColors: Record<AgentStatus, string> = {
  pending: 'bg-[var(--warning)]/20 text-[var(--warning)]',
  running: 'bg-[var(--primary)]/20 text-[var(--primary)]',
  completed: 'bg-[var(--success)]/20 text-[var(--success)]',
  failed: 'bg-[var(--error)]/20 text-[var(--error)]',
  cancelled: 'bg-[var(--text-muted)]/20 text-[var(--text-muted)]',
};

const statusLabels: Record<AgentStatus, string> = {
  pending: 'Pending',
  running: 'Running',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

function getRelativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function AgentCard({ agent, latestRun, onRun, onStop, onViewLogs }: AgentCardProps) {
  const status = latestRun?.status;
  const isRunning = status === 'running' || status === 'pending';

  return (
    <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-4 hover:border-[var(--text-muted)]/30 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={clsx(
            'h-10 w-10 rounded-xl flex items-center justify-center',
            isRunning ? 'bg-[var(--primary)]/10' : 'bg-[var(--surface-hover)]'
          )}>
            <Bot size={20} className={isRunning ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{agent.name}</h3>
            <p className="text-xs text-[var(--text-muted)]">{agent.slug}</p>
          </div>
        </div>
        {status && (
          <span
            className={clsx(
              'px-2 py-1 rounded-lg text-xs font-medium',
              statusColors[status]
            )}
          >
            {statusLabels[status]}
            {isRunning && (
              <span className="inline-block ml-1 h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
            )}
          </span>
        )}
      </div>

      {agent.description && (
        <p className="text-xs text-[var(--text-secondary)] mb-3 line-clamp-2">
          {agent.description}
        </p>
      )}

      {/* Schedule & Last Run info */}
      <div className="flex items-center gap-3 mb-3 text-xs text-[var(--text-muted)]">
        {agent.defaultSchedule && (
          <span className="flex items-center gap-1">
            <Timer size={12} />
            {agent.defaultSchedule}
          </span>
        )}
        {latestRun?.startedAt && (
          <span className="flex items-center gap-1">
            <Clock size={12} />
            {getRelativeTime(latestRun.startedAt)}
          </span>
        )}
      </div>

      {latestRun && (
        <div className="flex items-center gap-4 mb-3 text-xs text-[var(--text-muted)]">
          {latestRun.tokensUsed > 0 && (
            <span>{latestRun.tokensUsed.toLocaleString()} tokens</span>
          )}
          {latestRun.costUsd > 0 && (
            <span>${latestRun.costUsd.toFixed(4)}</span>
          )}
          {latestRun.errorMessage && (
            <span className="text-[var(--error)] truncate max-w-[200px]">
              {latestRun.errorMessage}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        {isRunning ? (
          <Button
            variant="danger"
            size="sm"
            icon={<Square size={14} />}
            onClick={() => latestRun && onStop(latestRun.id)}
          >
            Stop
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            icon={status === 'failed' ? <RotateCcw size={14} /> : <Play size={14} />}
            onClick={() => onRun(agent.id)}
          >
            {status === 'failed' ? 'Retry' : 'Run'}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          icon={<ChevronRight size={14} />}
          onClick={() => onViewLogs(agent.id)}
        >
          Logs
        </Button>
      </div>
    </div>
  );
}
