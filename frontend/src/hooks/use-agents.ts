'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import type { AgentDefinition, AgentRun, AgentLog } from '@/types/agent';
import type { ApiUsageEntry } from '@/types/productivity';

export function useAgentDefinitions() {
  return useQuery({
    queryKey: ['agent-definitions'],
    queryFn: () => api.get<AgentDefinition[]>('/api/v1/agents/definitions'),
  });
}

export function useAgentRuns(opts?: {
  definitionId?: string;
  status?: string;
  limit?: number;
}) {
  const params = new URLSearchParams();
  if (opts?.definitionId) params.set('definition_id', opts.definitionId);
  if (opts?.status) params.set('status', opts.status);
  if (opts?.limit) params.set('limit', String(opts.limit));
  const qs = params.toString();

  return useQuery({
    queryKey: ['agent-runs', opts?.definitionId, opts?.status, opts?.limit],
    queryFn: () => api.get<AgentRun[]>(`/api/v1/agents/runs${qs ? `?${qs}` : ''}`),
    refetchInterval: 5000,
  });
}

export function useAgentRun(runId: string | null) {
  const { data: run } = useQuery({
    queryKey: ['agent-run', runId],
    queryFn: () => api.get<AgentRun>(`/api/v1/agents/runs/${runId}`),
    enabled: !!runId,
    refetchInterval: 3000,
  });

  const { data: logs = [] } = useQuery({
    queryKey: ['agent-logs', runId],
    queryFn: () => api.get<AgentLog[]>(`/api/v1/agents/runs/${runId}/logs`),
    enabled: !!runId,
    refetchInterval: run?.status === 'running' || run?.status === 'pending' ? 2000 : false,
  });

  return { run, logs };
}

export function useTriggerAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (agentDefinitionId: string) =>
      api.post<AgentRun>('/api/v1/agents/runs', {
        agent_definition_id: agentDefinitionId,
        trigger_type: 'manual',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent-runs'] });
    },
  });
}

export function useCancelAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (runId: string) =>
      api.post<AgentRun>(`/api/v1/agents/runs/${runId}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent-runs'] });
    },
  });
}

export function useCosts(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ['api-usage', startDate, endDate],
    queryFn: () =>
      api.get<ApiUsageEntry[]>(
        `/api/v1/agents/usage?start=${encodeURIComponent(startDate)}&end=${encodeURIComponent(endDate)}`
      ),
  });
}

export function useDailyCosts(startDate: string, endDate: string) {
  const { data: entries = [], ...rest } = useCosts(startDate, endDate);

  const dailyBreakdown = entries.reduce<
    Record<string, { total: number; byModel: Record<string, number> }>
  >((acc, entry) => {
    const day = entry.recordedAt.split('T')[0];
    if (!acc[day]) acc[day] = { total: 0, byModel: {} };
    acc[day].total += entry.costUsd;
    acc[day].byModel[entry.model] = (acc[day].byModel[entry.model] || 0) + entry.costUsd;
    return acc;
  }, {});

  const days = Object.entries(dailyBreakdown)
    .map(([date, data]) => ({ date, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return { days, entries, ...rest };
}
