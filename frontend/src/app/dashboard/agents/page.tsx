'use client';

import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bot, PlayCircle } from 'lucide-react';
import { AgentCard } from '@/components/dashboard/AgentCard';
import { AgentLogViewer } from '@/components/dashboard/AgentLogViewer';
import { NotificationFeed } from '@/components/dashboard/NotificationFeed';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api/client';
import {
  useAgentDefinitions,
  useAgentRuns,
  useAgentRun,
  useTriggerAgent,
  useCancelAgent,
} from '@/hooks/use-agents';
import type { AgentRun } from '@/types/agent';
import type { Notification } from '@/types/productivity';
import { useQuery } from '@tanstack/react-query';

export default function AgentsPage() {
  const queryClient = useQueryClient();
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  const { data: agents = [], isLoading: agentsLoading } = useAgentDefinitions();
  const { data: runs = [] } = useAgentRuns({ limit: 50 });

  const getLatestRun = useCallback(
    (agentId: string): AgentRun | undefined =>
      runs.find((r) => r.agentDefinitionId === agentId),
    [runs]
  );

  const selectedRun = selectedAgentId ? getLatestRun(selectedAgentId) : undefined;
  const { run: _selectedRunDetail, logs } = useAgentRun(selectedRun?.id ?? null);

  const triggerAgent = useTriggerAgent();
  const cancelAgent = useCancelAgent();

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<Notification[]>('/api/v1/notifications?limit=20'),
  });

  const markRead = useMutation({
    mutationFn: (id: string) => api.put(`/api/v1/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllRead = useMutation({
    mutationFn: () => api.post('/api/v1/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const triggerAll = () => {
    agents.forEach((agent) => {
      if (agent.isActive) {
        triggerAgent.mutate(agent.id);
      }
    });
  };

  const selectedAgent = agents.find((a) => a.id === selectedAgentId);

  // Recent runs across all agents for the table
  const recentRuns = runs.slice(0, 10);

  if (agentsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Agents Grid */}
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[var(--text-secondary)]">
            {agents.length} agent{agents.length !== 1 ? 's' : ''}
          </h2>
          {agents.length > 0 && (
            <Button
              size="sm"
              variant="secondary"
              icon={<PlayCircle size={14} />}
              onClick={triggerAll}
              disabled={triggerAgent.isPending}
            >
              Trigger All
            </Button>
          )}
        </div>

        {agents.length === 0 ? (
          <div className="text-center py-12">
            <Bot size={40} className="mx-auto text-[var(--text-muted)] mb-3" />
            <p className="text-[var(--text-secondary)]">No agents configured</p>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Agents will appear here once the system is set up
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {agents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                latestRun={getLatestRun(agent.id)}
                onRun={(id) => triggerAgent.mutate(id)}
                onStop={(id) => cancelAgent.mutate(id)}
                onViewLogs={setSelectedAgentId}
              />
            ))}
          </div>
        )}

        {/* Recent Runs Table */}
        {recentRuns.length > 0 && (
          <Card header={{ title: 'Recent Runs' }}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  <th className="text-left py-2 text-xs font-medium text-[var(--text-muted)]">Agent</th>
                  <th className="text-left py-2 text-xs font-medium text-[var(--text-muted)]">Status</th>
                  <th className="text-left py-2 text-xs font-medium text-[var(--text-muted)]">Trigger</th>
                  <th className="text-right py-2 text-xs font-medium text-[var(--text-muted)]">Tokens</th>
                  <th className="text-right py-2 text-xs font-medium text-[var(--text-muted)]">Cost</th>
                  <th className="text-right py-2 text-xs font-medium text-[var(--text-muted)]">Started</th>
                </tr>
              </thead>
              <tbody>
                {recentRuns.map((run) => {
                  const agentDef = agents.find((a) => a.id === run.agentDefinitionId);
                  return (
                    <tr
                      key={run.id}
                      className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                      onClick={() => {
                        if (run.agentDefinitionId) setSelectedAgentId(run.agentDefinitionId);
                      }}
                    >
                      <td className="py-2 text-[var(--text-primary)]">
                        {agentDef?.name || 'Unknown'}
                      </td>
                      <td className="py-2">
                        <span className={`text-xs font-medium ${
                          run.status === 'completed' ? 'text-[var(--success)]' :
                          run.status === 'failed' ? 'text-[var(--error)]' :
                          run.status === 'running' ? 'text-[var(--primary)]' :
                          'text-[var(--text-muted)]'
                        }`}>
                          {run.status}
                        </span>
                      </td>
                      <td className="py-2 text-xs text-[var(--text-muted)]">{run.triggerType}</td>
                      <td className="py-2 text-right text-xs text-[var(--text-muted)] font-mono">
                        {run.tokensUsed > 0 ? run.tokensUsed.toLocaleString() : '-'}
                      </td>
                      <td className="py-2 text-right text-xs text-[var(--text-secondary)] font-mono">
                        {run.costUsd > 0 ? `$${run.costUsd.toFixed(4)}` : '-'}
                      </td>
                      <td className="py-2 text-right text-xs text-[var(--text-muted)]">
                        {run.startedAt
                          ? new Date(run.startedAt).toLocaleTimeString(undefined, {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}
      </div>

      {/* Notifications Sidebar */}
      <div className="space-y-4">
        <Card header={{ title: 'Notifications' }}>
          <NotificationFeed
            notifications={notifications}
            onMarkRead={(id) => markRead.mutate(id)}
            onMarkAllRead={() => markAllRead.mutate()}
          />
        </Card>
      </div>

      {/* Log Viewer Modal */}
      {selectedAgentId && (
        <Modal
          open
          onClose={() => setSelectedAgentId(null)}
          title={`Logs: ${selectedAgent?.name || 'Agent'}`}
        >
          <AgentLogViewer
            logs={logs}
            streaming={selectedRun?.status === 'running'}
          />
        </Modal>
      )}
    </div>
  );
}
