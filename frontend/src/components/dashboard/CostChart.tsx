'use client';

import { useMemo } from 'react';
import clsx from 'clsx';
import type { CostSummary } from '@/types/productivity';

interface CostChartProps {
  data: CostSummary;
  perAgent?: { name: string; cost: number; runs: number }[];
}

const modelColors: Record<string, string> = {
  'claude-3-haiku': 'bg-[var(--success)]',
  'claude-3-sonnet': 'bg-[var(--primary)]',
  'claude-3-opus': 'bg-purple-500',
  'claude-3.5-haiku': 'bg-[var(--success)]',
  'claude-3.5-sonnet': 'bg-[var(--primary)]',
  'claude-sonnet-4-5': 'bg-[var(--primary)]',
  'claude-opus-4': 'bg-purple-500',
};

function getModelColor(model: string): string {
  for (const [key, color] of Object.entries(modelColors)) {
    if (model.toLowerCase().includes(key.toLowerCase())) return color;
  }
  if (model.toLowerCase().includes('haiku')) return 'bg-[var(--success)]';
  if (model.toLowerCase().includes('sonnet')) return 'bg-[var(--primary)]';
  if (model.toLowerCase().includes('opus')) return 'bg-purple-500';
  return 'bg-[var(--text-muted)]';
}

function getModelDot(model: string): string {
  for (const [key] of Object.entries(modelColors)) {
    if (model.toLowerCase().includes(key.toLowerCase())) {
      if (key.includes('haiku')) return 'text-[var(--success)]';
      if (key.includes('sonnet')) return 'text-[var(--primary)]';
      if (key.includes('opus')) return 'text-purple-500';
    }
  }
  if (model.toLowerCase().includes('haiku')) return 'text-[var(--success)]';
  if (model.toLowerCase().includes('sonnet')) return 'text-[var(--primary)]';
  if (model.toLowerCase().includes('opus')) return 'text-purple-500';
  return 'text-[var(--text-muted)]';
}

export function CostChart({ data, perAgent }: CostChartProps) {
  const maxDailyCost = useMemo(() => {
    if (data.byDay.length === 0) return 1;
    return Math.max(...data.byDay.map((d) => d.cost), 0.001);
  }, [data.byDay]);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <SummaryCard label="Total Cost" value={`$${data.totalCost.toFixed(4)}`} />
        <SummaryCard label="Total Tokens" value={data.totalTokens.toLocaleString()} />
        <SummaryCard label="API Calls" value={String(data.entries.length)} />
        <SummaryCard label="Models Used" value={String(Object.keys(data.byModel).length)} />
      </div>

      {/* Daily Bar Chart with model color coding */}
      <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Daily Cost</h3>
        {data.byDay.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] text-center py-8">No usage data for this period</p>
        ) : (
          <div className="space-y-2">
            {data.byDay.map((day) => {
              const pct = (day.cost / maxDailyCost) * 100;
              return (
                <div key={day.date} className="flex items-center gap-3">
                  <span className="text-xs text-[var(--text-muted)] w-20 shrink-0">
                    {new Date(day.date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                  <div className="flex-1 h-6 bg-[var(--surface)] rounded-lg overflow-hidden">
                    <div
                      className="h-full bg-[var(--primary)] rounded-lg transition-all duration-300"
                      style={{ width: `${Math.max(pct, 1)}%` }}
                    />
                  </div>
                  <span className="text-xs text-[var(--text-secondary)] w-16 text-right shrink-0 font-mono">
                    ${day.cost.toFixed(4)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* By Model Breakdown with color coding */}
      {Object.keys(data.byModel).length > 0 && (
        <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">By Model</h3>
          <div className="space-y-2">
            {Object.entries(data.byModel).map(([model, stats]) => (
              <div
                key={model}
                className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-0"
              >
                <div className="flex items-center gap-2">
                  <span className={clsx('h-2.5 w-2.5 rounded-full', getModelColor(model))} />
                  <span className="text-sm text-[var(--text-primary)] font-medium">{model}</span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {stats.tokens.toLocaleString()} tokens
                  </span>
                </div>
                <span className="text-sm text-[var(--text-secondary)] font-mono">
                  ${stats.cost.toFixed(4)}
                </span>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mt-3 pt-2 border-t border-[var(--border)]">
            <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <span className="h-2 w-2 rounded-full bg-[var(--success)]" /> Haiku
            </span>
            <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <span className="h-2 w-2 rounded-full bg-[var(--primary)]" /> Sonnet
            </span>
            <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <span className="h-2 w-2 rounded-full bg-purple-500" /> Opus
            </span>
          </div>
        </div>
      )}

      {/* Per-Agent Breakdown */}
      {perAgent && perAgent.length > 0 && (
        <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">By Agent</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="text-left py-2 text-xs font-medium text-[var(--text-muted)]">Agent</th>
                <th className="text-right py-2 text-xs font-medium text-[var(--text-muted)]">Runs</th>
                <th className="text-right py-2 text-xs font-medium text-[var(--text-muted)]">Cost</th>
              </tr>
            </thead>
            <tbody>
              {perAgent.map((agent) => (
                <tr key={agent.name} className="border-b border-[var(--border)] last:border-0">
                  <td className="py-2 text-[var(--text-primary)]">{agent.name}</td>
                  <td className="py-2 text-right text-[var(--text-muted)]">{agent.runs}</td>
                  <td className="py-2 text-right font-mono text-[var(--text-secondary)]">
                    ${agent.cost.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-3">
      <p className="text-xs text-[var(--text-muted)]">{label}</p>
      <p className="text-lg font-bold text-[var(--text-primary)] mt-1">{value}</p>
    </div>
  );
}
