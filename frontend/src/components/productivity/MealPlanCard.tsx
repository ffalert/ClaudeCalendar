'use client';

import { useMemo } from 'react';
import clsx from 'clsx';
import { UtensilsCrossed, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { MealPlan, MealEntry } from '@/types/productivity';

interface MealPlanCardProps {
  mealPlan: MealPlan | null;
  onGenerate?: () => void;
  isGenerating?: boolean;
}

const dayLabels = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const mealTypeColors: Record<string, string> = {
  breakfast: 'text-[var(--warning)]',
  lunch: 'text-[var(--primary)]',
  dinner: 'text-[var(--accent)]',
  snack: 'text-[var(--text-muted)]',
};

const mealTypeEmoji: Record<string, string> = {
  breakfast: 'B',
  lunch: 'L',
  dinner: 'D',
  snack: 'S',
};

function getCurrentDayKey(): string {
  const dayIndex = (new Date().getDay() + 6) % 7; // Monday = 0
  return dayKeys[dayIndex];
}

export function MealPlanCard({ mealPlan, onGenerate, isGenerating }: MealPlanCardProps) {
  const currentDay = useMemo(() => getCurrentDayKey(), []);

  if (!mealPlan || Object.keys(mealPlan.meals).length === 0) {
    return (
      <div className="text-center py-8">
        <UtensilsCrossed size={32} className="mx-auto text-[var(--text-muted)] mb-2" />
        <p className="text-sm text-[var(--text-muted)]">No meal plan this week</p>
        <p className="text-xs text-[var(--text-muted)] mt-1 mb-3">
          The meal planner agent will generate one weekly
        </p>
        {onGenerate && (
          <Button
            size="sm"
            icon={<Sparkles size={14} />}
            onClick={onGenerate}
            disabled={isGenerating}
          >
            {isGenerating ? 'Generating...' : 'Generate with AI'}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--text-muted)]">
          Week of{' '}
          {new Date(mealPlan.weekStart).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
          })}
        </p>
        {onGenerate && (
          <Button
            variant="ghost"
            size="sm"
            icon={<Sparkles size={14} />}
            onClick={onGenerate}
            disabled={isGenerating}
          >
            Regenerate
          </Button>
        )}
      </div>

      {/* 7-column day view */}
      <div className="grid grid-cols-7 gap-1">
        {dayLabels.map((day, i) => {
          const dayKey = dayKeys[i];
          const meals: MealEntry[] = mealPlan.meals[dayKey] || [];
          const isToday = dayKey === currentDay;

          return (
            <div
              key={dayKey}
              className={clsx(
                'rounded-xl border p-2 min-h-[120px] transition-colors',
                isToday
                  ? 'bg-[var(--primary)]/5 border-[var(--primary)]'
                  : 'bg-[var(--surface)] border-[var(--border)]'
              )}
            >
              <p
                className={clsx(
                  'text-[10px] font-medium mb-1.5 text-center',
                  isToday ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
                )}
              >
                {day.slice(0, 3)}
              </p>
              <div className="space-y-1">
                {meals.map((meal, mi) => (
                  <div
                    key={mi}
                    className="text-[10px] leading-tight"
                    title={`${meal.type}: ${meal.name}${meal.notes ? ` - ${meal.notes}` : ''}`}
                  >
                    <span
                      className={clsx(
                        'font-semibold',
                        mealTypeColors[meal.type] || 'text-[var(--text-muted)]'
                      )}
                    >
                      {mealTypeEmoji[meal.type] || '?'}
                    </span>{' '}
                    <span className="text-[var(--text-primary)] truncate">{meal.name}</span>
                  </div>
                ))}
                {meals.length === 0 && (
                  <p className="text-[9px] text-[var(--text-muted)] text-center italic">--</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 flex-wrap">
        {Object.entries(mealTypeEmoji).map(([type, letter]) => (
          <span
            key={type}
            className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]"
          >
            <span className={clsx('font-semibold', mealTypeColors[type])}>{letter}</span>{' '}
            <span className="capitalize">{type}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
