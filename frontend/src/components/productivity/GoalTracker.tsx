'use client';

import { useState } from 'react';
import clsx from 'clsx';
import { Target, Plus, ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Goal } from '@/types/productivity';

interface GoalTrackerProps {
  goals: Goal[];
  onUpdateProgress?: (goalId: string, progress: number) => void;
  onAdd?: () => void;
}

export function GoalTracker({ goals, onUpdateProgress, onAdd }: GoalTrackerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const activeGoals = goals.filter((g) => g.status === 'active');
  const completedGoals = goals.filter((g) => g.status === 'completed');

  if (goals.length === 0) {
    return (
      <div className="text-center py-8">
        <Target size={32} className="mx-auto text-[var(--text-muted)] mb-2" />
        <p className="text-sm text-[var(--text-muted)]">No goals set</p>
        {onAdd && (
          <Button variant="ghost" size="sm" icon={<Plus size={14} />} onClick={onAdd} className="mt-2">
            Add Goal
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {onAdd && (
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" icon={<Plus size={14} />} onClick={onAdd}>
            Add Goal
          </Button>
        </div>
      )}

      {activeGoals.map((goal) => (
        <GoalItem
          key={goal.id}
          goal={goal}
          expanded={expandedId === goal.id}
          onToggle={() => setExpandedId(expandedId === goal.id ? null : goal.id)}
          onUpdateProgress={onUpdateProgress}
        />
      ))}

      {completedGoals.length > 0 && (
        <div className="mt-4">
          <p className="text-xs text-[var(--text-muted)] font-medium mb-2">
            Completed ({completedGoals.length})
          </p>
          {completedGoals.map((goal) => (
            <GoalItem
              key={goal.id}
              goal={goal}
              expanded={expandedId === goal.id}
              onToggle={() => setExpandedId(expandedId === goal.id ? null : goal.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function GoalItem({
  goal,
  expanded,
  onToggle,
  onUpdateProgress,
}: {
  goal: Goal;
  expanded: boolean;
  onToggle: () => void;
  onUpdateProgress?: (goalId: string, progress: number) => void;
}) {
  const isCompleted = goal.status === 'completed';

  return (
    <div
      className={clsx(
        'bg-[var(--surface)] rounded-xl border border-[var(--border)] overflow-hidden',
        isCompleted && 'opacity-60'
      )}
    >
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 p-3 text-left hover:bg-[var(--surface-hover)] transition-colors"
      >
        {expanded ? (
          <ChevronDown size={14} className="text-[var(--text-muted)] shrink-0" />
        ) : (
          <ChevronRight size={14} className="text-[var(--text-muted)] shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium text-[var(--text-primary)] truncate block">
            {goal.title}
          </span>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
              <div
                className={clsx(
                  'h-full rounded-full transition-all',
                  goal.progress >= 100 ? 'bg-[var(--success)]' : 'bg-[var(--primary)]'
                )}
                style={{ width: `${Math.min(goal.progress, 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-[var(--text-muted)] shrink-0">
              {goal.progress}%
            </span>
          </div>
        </div>
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-muted)] shrink-0">
          {goal.category}
        </span>
      </button>

      {expanded && (
        <div className="px-3 pb-3 border-t border-[var(--border)] pt-2 space-y-2">
          {goal.description && (
            <p className="text-xs text-[var(--text-secondary)]">{goal.description}</p>
          )}
          {goal.targetDate && (
            <p className="text-xs text-[var(--text-muted)]">
              Target: {new Date(goal.targetDate).toLocaleDateString()}
            </p>
          )}
          {onUpdateProgress && !isCompleted && (
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={100}
                value={goal.progress}
                onChange={(e) => onUpdateProgress(goal.id, parseInt(e.target.value))}
                className="flex-1 accent-[var(--primary)]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
