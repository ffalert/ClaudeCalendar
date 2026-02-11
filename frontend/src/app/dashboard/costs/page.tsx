'use client';

import { useState, useMemo } from 'react';
import { CostChart } from '@/components/dashboard/CostChart';
import { Spinner } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';
import { useCosts } from '@/hooks/use-agents';
import type { ApiUsageEntry, CostSummary } from '@/types/productivity';

type TimeRange = '7d' | '30d' | '90d';

function getDateRange(range: TimeRange): { start: string; end: string } {
  const end = new Date();
  const start = new Date();
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  start.setDate(start.getDate() - days);
  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
}

function buildSummary(entries: ApiUsageEntry[]): CostSummary {
  const byModel: Record<string, { cost: number; tokens: number }> = {};
  const byDayMap: Record<string, number> = {};
  let totalCost = 0;
  let totalTokens = 0;

  for (const entry of entries) {
    totalCost += entry.costUsd;
    totalTokens += entry.inputTokens + entry.outputTokens;

    if (!byModel[entry.model]) {
      byModel[entry.model] = { cost: 0, tokens: 0 };
    }
    byModel[entry.model].cost += entry.costUsd;
    byModel[entry.model].tokens += entry.inputTokens + entry.outputTokens;

    const day = entry.recordedAt.split('T')[0];
    byDayMap[day] = (byDayMap[day] || 0) + entry.costUsd;
  }

  const byDay = Object.entries(byDayMap)
    .map(([date, cost]) => ({ date, cost }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return { totalCost, totalTokens, entries, byModel, byDay };
}

function buildPerAgent(
  entries: ApiUsageEntry[],
  agentNames: Map<string, string>
): { name: string; cost: number; runs: number }[] {
  const map: Record<string, { cost: number; runs: Set<string> }> = {};

  for (const entry of entries) {
    const runId = entry.agentRunId || 'unknown';
    const name = agentNames.get(runId) || 'Unknown';
    if (!map[name]) map[name] = { cost: 0, runs: new Set() };
    map[name].cost += entry.costUsd;
    map[name].runs.add(runId);
  }

  return Object.entries(map)
    .map(([name, data]) => ({ name, cost: data.cost, runs: data.runs.size }))
    .sort((a, b) => b.cost - a.cost);
}

function getTimePeriodCost(entries: ApiUsageEntry[], days: number): number {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return entries
    .filter((e) => new Date(e.recordedAt) >= cutoff)
    .reduce((sum, e) => sum + e.costUsd, 0);
}

export default function CostsPage() {
  const [range, setRange] = useState<TimeRange>('7d');
  const { start, end } = useMemo(() => getDateRange(range), [range]);

  const { data: entries = [], isLoading } = useCosts(start, end);

  const summary = useMemo(() => buildSummary(entries), [entries]);

  const todayCost = useMemo(() => getTimePeriodCost(entries, 1), [entries]);
  const weekCost = useMemo(() => getTimePeriodCost(entries, 7), [entries]);
  const monthCost = useMemo(() => getTimePeriodCost(entries, 30), [entries]);

  // Build per-agent data (simplified without a separate agent name lookup)
  const perAgent = useMemo(() => {
    const map: Record<string, { cost: number; runIds: Set<string> }> = {};
    for (const entry of entries) {
      const key = entry.agentRunId || 'other';
      if (!map[key]) map[key] = { cost: 0, runIds: new Set() };
      map[key].cost += entry.costUsd;
      map[key].runIds.add(entry.id);
    }
    return Object.entries(map)
      .map(([name, data]) => ({
        name: name === 'other' ? 'Other' : `Run ${name.slice(0, 8)}`,
        cost: data.cost,
        runs: data.runIds.size,
      }))
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 10);
  }, [entries]);

  return (
    <div className="space-y-4">
      {/* Time range selector */}
      <div className="flex items-center gap-2">
        {(['7d', '30d', '90d'] as TimeRange[]).map((r) => (
          <Button
            key={r}
            variant={range === r ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setRange(r)}
          >
            {r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : '90 Days'}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : (
        <>
          {/* Quick summary cards: today / week / month */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Today</p>
              <p className="text-lg font-bold text-[var(--text-primary)] mt-1 font-mono">
                ${todayCost.toFixed(4)}
              </p>
            </div>
            <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-3">
              <p className="text-xs text-[var(--text-muted)]">This Week</p>
              <p className="text-lg font-bold text-[var(--text-primary)] mt-1 font-mono">
                ${weekCost.toFixed(4)}
              </p>
            </div>
            <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-3">
              <p className="text-xs text-[var(--text-muted)]">This Month</p>
              <p className="text-lg font-bold text-[var(--text-primary)] mt-1 font-mono">
                ${monthCost.toFixed(4)}
              </p>
            </div>
          </div>

          <CostChart data={summary} perAgent={perAgent} />
        </>
      )}
    </div>
  );
}
