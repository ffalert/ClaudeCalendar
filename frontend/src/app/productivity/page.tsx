'use client';

import { useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { startOfWeek, format } from 'date-fns';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { WorkdayTimeline } from '@/components/productivity/WorkdayTimeline';
import { GoalTracker } from '@/components/productivity/GoalTracker';
import { MealPlanCard } from '@/components/productivity/MealPlanCard';
import { GroceryList } from '@/components/productivity/GroceryList';
import { api } from '@/lib/api/client';
import type { WorkdayPlan, Goal, MealPlan } from '@/types/productivity';

export default function ProductivityPage() {
  const queryClient = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');
  const weekStart = useMemo(
    () => format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
    []
  );

  const { data: workdayPlan, isLoading: planLoading } = useQuery({
    queryKey: ['workday-plan', today],
    queryFn: () => api.get<WorkdayPlan>(`/api/v1/productivity/workday/${today}`),
    retry: false,
  });

  const { data: goals = [], isLoading: goalsLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => api.get<Goal[]>('/api/v1/productivity/goals'),
  });

  const { data: mealPlan, isLoading: mealLoading } = useQuery({
    queryKey: ['meal-plan', weekStart],
    queryFn: () => api.get<MealPlan>(`/api/v1/productivity/meals/${weekStart}`),
    retry: false,
  });

  const toggleBlock = useMutation({
    mutationFn: (blockId: string) => {
      if (!workdayPlan) return Promise.resolve();
      const blocks = workdayPlan.blocks.map((b) =>
        b.id === blockId ? { ...b, completed: !b.completed } : b
      );
      return api.put(`/api/v1/productivity/workday/${workdayPlan.id}`, { blocks });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workday-plan'] }),
  });

  const updateGoalProgress = useMutation({
    mutationFn: ({ goalId, progress }: { goalId: string; progress: number }) =>
      api.put(`/api/v1/productivity/goals/${goalId}`, { progress }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] }),
  });

  const toggleGrocery = useMutation({
    mutationFn: (itemId: string) => {
      if (!mealPlan) return Promise.resolve();
      const groceryList = mealPlan.groceryList.map((item) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item
      );
      return api.put(`/api/v1/productivity/meals/${mealPlan.id}`, { grocery_list: groceryList });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['meal-plan'] }),
  });

  const generateMealPlan = useMutation({
    mutationFn: () =>
      api.post('/api/v1/productivity/meals/generate', { week_start: weekStart }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['meal-plan'] }),
  });

  const isLoading = planLoading || goalsLoading || mealLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column - Workday */}
      <div className="space-y-6">
        <Card header={{ title: "Today's Plan" }}>
          <WorkdayTimeline
            plan={workdayPlan ?? null}
            onToggleBlock={(blockId) => toggleBlock.mutate(blockId)}
          />
        </Card>
      </div>

      {/* Center Column - Goals */}
      <div className="space-y-6">
        <Card header={{ title: 'Goals' }}>
          <GoalTracker
            goals={goals}
            onUpdateProgress={(goalId, progress) =>
              updateGoalProgress.mutate({ goalId, progress })
            }
          />
        </Card>
      </div>

      {/* Right Column - Meals & Grocery */}
      <div className="space-y-6">
        <Card header={{ title: 'Meal Plan' }}>
          <MealPlanCard
            mealPlan={mealPlan ?? null}
            onGenerate={() => generateMealPlan.mutate()}
            isGenerating={generateMealPlan.isPending}
          />
        </Card>

        <Card header={{ title: 'Grocery List' }}>
          <GroceryList
            items={mealPlan?.groceryList ?? []}
            onToggle={(itemId) => toggleGrocery.mutate(itemId)}
          />
        </Card>
      </div>
    </div>
  );
}
