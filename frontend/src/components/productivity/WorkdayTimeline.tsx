'use client';

import { useMemo } from 'react';
import clsx from 'clsx';
import { Clock, CheckCircle, Circle } from 'lucide-react';
import type { WorkdayPlan } from '@/types/productivity';

interface WorkdayTimelineProps {
  plan: WorkdayPlan | null;
  onToggleBlock?: (blockId: string) => void;
}

const blockTypeColors: Record<string, { bg: string; border: string; text: string }> = {
  focus: { bg: 'bg-[var(--primary)]/10', border: 'border-[var(--primary)]', text: 'text-[var(--primary)]' },
  meeting: { bg: 'bg-[var(--warning)]/10', border: 'border-[var(--warning)]', text: 'text-[var(--warning)]' },
  break: { bg: 'bg-[var(--success)]/10', border: 'border-[var(--success)]', text: 'text-[var(--success)]' },
  task: { bg: 'bg-[var(--accent)]/10', border: 'border-[var(--accent)]', text: 'text-[var(--accent)]' },
};

const blockTypeLabels: Record<string, string> = {
  focus: 'Focus',
  meeting: 'Meeting',
  break: 'Break',
  task: 'Task',
};

const TIMELINE_START = 8; // 8am
const TIMELINE_END = 18; // 6pm
const TOTAL_HOURS = TIMELINE_END - TIMELINE_START;

function parseTimeToHours(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h + m / 60;
}

function formatHour(hour: number): string {
  const h = hour % 12 || 12;
  const ampm = hour < 12 ? 'AM' : 'PM';
  return `${h}${ampm}`;
}

export function WorkdayTimeline({ plan, onToggleBlock }: WorkdayTimelineProps) {
  const currentTimePosition = useMemo(() => {
    const now = new Date();
    const hours = now.getHours() + now.getMinutes() / 60;
    if (hours < TIMELINE_START || hours > TIMELINE_END) return null;
    return ((hours - TIMELINE_START) / TOTAL_HOURS) * 100;
  }, []);

  if (!plan || plan.blocks.length === 0) {
    return (
      <div className="text-center py-8">
        <Clock size={32} className="mx-auto text-[var(--text-muted)] mb-2" />
        <p className="text-sm text-[var(--text-muted)]">No workday plan for today</p>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          The AI planner will generate one based on your calendar
        </p>
      </div>
    );
  }

  const completedCount = plan.blocks.filter((b) => b.completed).length;

  return (
    <div className="space-y-3">
      {/* Progress */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--text-muted)]">
          {completedCount}/{plan.blocks.length} completed
        </span>
        <div className="h-1.5 flex-1 mx-3 bg-[var(--surface)] rounded-full overflow-hidden">
          <div
            className="h-full bg-[var(--success)] rounded-full transition-all duration-300"
            style={{ width: `${(completedCount / plan.blocks.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Visual Timeline */}
      <div className="relative">
        {/* Time axis labels */}
        <div className="flex justify-between mb-1 px-1">
          {Array.from({ length: TOTAL_HOURS + 1 }, (_, i) => TIMELINE_START + i)
            .filter((h) => h % 2 === 0)
            .map((hour) => (
              <span
                key={hour}
                className="text-[9px] text-[var(--text-muted)]"
                style={{
                  position: 'absolute',
                  left: `${((hour - TIMELINE_START) / TOTAL_HOURS) * 100}%`,
                  transform: 'translateX(-50%)',
                }}
              >
                {formatHour(hour)}
              </span>
            ))}
        </div>

        {/* Timeline bar area */}
        <div className="relative mt-5 h-48 bg-[var(--surface)] rounded-xl border border-[var(--border)] overflow-hidden">
          {/* Hour grid lines */}
          {Array.from({ length: TOTAL_HOURS + 1 }, (_, i) => TIMELINE_START + i).map((hour) => (
            <div
              key={hour}
              className="absolute top-0 bottom-0 border-l border-[var(--border)]/50"
              style={{ left: `${((hour - TIMELINE_START) / TOTAL_HOURS) * 100}%` }}
            />
          ))}

          {/* Current time indicator */}
          {currentTimePosition !== null && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-[var(--error)] z-20"
              style={{ left: `${currentTimePosition}%` }}
            >
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full bg-[var(--error)]" />
            </div>
          )}

          {/* Blocks */}
          {plan.blocks.map((block) => {
            const startH = parseTimeToHours(block.startTime);
            const endH = parseTimeToHours(block.endTime);
            const left = Math.max(((startH - TIMELINE_START) / TOTAL_HOURS) * 100, 0);
            const width = Math.min(((endH - startH) / TOTAL_HOURS) * 100, 100 - left);
            const colors = blockTypeColors[block.type] || blockTypeColors.task;

            return (
              <button
                key={block.id}
                onClick={() => onToggleBlock?.(block.id)}
                className={clsx(
                  'absolute top-2 h-[calc(100%-16px)] rounded-lg border-l-3 px-2 py-1 text-left transition-opacity z-10',
                  colors.bg,
                  colors.border,
                  block.completed && 'opacity-40'
                )}
                style={{ left: `${left}%`, width: `${Math.max(width, 2)}%` }}
                title={`${block.title} (${block.startTime} - ${block.endTime})`}
              >
                <div className="flex items-center gap-1 mb-0.5">
                  {block.completed ? (
                    <CheckCircle size={10} className="text-[var(--success)] shrink-0" />
                  ) : (
                    <Circle size={10} className="text-[var(--text-muted)] shrink-0" />
                  )}
                  <span
                    className={clsx(
                      'text-[10px] font-medium truncate',
                      block.completed ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-primary)]'
                    )}
                  >
                    {block.title}
                  </span>
                </div>
                <span className="text-[9px] text-[var(--text-muted)]">
                  {block.startTime}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 flex-wrap">
        {Object.entries(blockTypeLabels).map(([type, label]) => {
          const colors = blockTypeColors[type];
          return (
            <span key={type} className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <span className={clsx('h-2 w-2 rounded-sm', colors?.bg, colors?.border, 'border')} />
              {label}
            </span>
          );
        })}
        {currentTimePosition !== null && (
          <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
            <span className="h-2 w-0.5 bg-[var(--error)] rounded" /> Now
          </span>
        )}
      </div>

      {/* Block list */}
      <div className="space-y-1.5">
        {plan.blocks.map((block) => {
          const colors = blockTypeColors[block.type] || blockTypeColors.task;
          return (
            <div
              key={block.id}
              className={clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg transition-colors',
                block.completed && 'opacity-50'
              )}
            >
              <button
                onClick={() => onToggleBlock?.(block.id)}
                className="shrink-0 text-[var(--text-muted)] hover:text-[var(--success)] transition-colors"
              >
                {block.completed ? (
                  <CheckCircle size={16} className="text-[var(--success)]" />
                ) : (
                  <Circle size={16} />
                )}
              </button>
              <span className={clsx('text-xs font-medium shrink-0 w-24', colors.text)}>
                {block.startTime} - {block.endTime}
              </span>
              <span
                className={clsx(
                  'text-sm flex-1 truncate',
                  block.completed ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-primary)]'
                )}
              >
                {block.title}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface)] text-[var(--text-muted)]">
                {blockTypeLabels[block.type]}
              </span>
            </div>
          );
        })}
      </div>

      {plan.notes && (
        <div className="mt-3 p-3 bg-[var(--surface)] rounded-xl">
          <p className="text-xs text-[var(--text-secondary)]">{plan.notes}</p>
        </div>
      )}
    </div>
  );
}
