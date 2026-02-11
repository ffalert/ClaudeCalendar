'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertRuleEditor } from '@/components/dashboard/AlertRuleEditor';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api/client';
import type { AlertRule, AlertHistory } from '@/types/alert';

export default function AlertsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['alert-rules'],
    queryFn: () => api.get<AlertRule[]>('/api/v1/alerts/rules'),
  });

  const { data: history = [] } = useQuery({
    queryKey: ['alert-history'],
    queryFn: () => api.get<AlertHistory[]>('/api/v1/alerts/history?limit=20'),
  });

  const saveMutation = useMutation({
    mutationFn: (rule: Partial<AlertRule>) => {
      if (rule.id) {
        return api.put(`/api/v1/alerts/rules/${rule.id}`, rule);
      }
      return api.post('/api/v1/alerts/rules', rule);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-rules'] });
      toast('success', 'Alert rule saved');
    },
    onError: () => toast('error', 'Failed to save alert rule'),
  });

  const deleteMutation = useMutation({
    mutationFn: (ruleId: string) => api.del(`/api/v1/alerts/rules/${ruleId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-rules'] });
      toast('success', 'Alert rule deleted');
    },
    onError: () => toast('error', 'Failed to delete alert rule'),
  });

  const testMutation = useMutation({
    mutationFn: (ruleId: string) =>
      api.post<{ triggered: boolean }>(`/api/v1/alerts/rules/${ruleId}/test`),
    onSuccess: (data) => {
      const result = data as { triggered: boolean };
      toast(
        result.triggered ? 'warning' : 'info',
        result.triggered ? 'Alert would trigger!' : 'Alert would not trigger'
      );
    },
    onError: () => toast('error', 'Failed to test alert rule'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ ruleId, active }: { ruleId: string; active: boolean }) =>
      api.put(`/api/v1/alerts/rules/${ruleId}`, { is_active: active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['alert-rules'] }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AlertRuleEditor
        rules={rules}
        onSave={(rule) => saveMutation.mutate(rule)}
        onDelete={(id) => deleteMutation.mutate(id)}
        onTest={(id) => testMutation.mutate(id)}
        onToggle={(id, active) => toggleMutation.mutate({ ruleId: id, active })}
      />

      {/* Alert History Timeline */}
      {history.length > 0 && (
        <Card header={{ title: 'Alert History' }}>
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-3 top-0 bottom-0 w-px bg-[var(--border)]" />

            <div className="space-y-3">
              {history.map((entry) => {
                const rule = rules.find((r) => r.id === entry.alertRuleId);
                const time = new Date(entry.triggeredAt);
                return (
                  <div key={entry.id} className="flex items-start gap-3 pl-1">
                    <div className={`relative z-10 h-5 w-5 rounded-full flex items-center justify-center shrink-0 ${
                      entry.notificationSent
                        ? 'bg-[var(--warning)]/20'
                        : 'bg-[var(--surface-hover)]'
                    }`}>
                      <div className={`h-2 w-2 rounded-full ${
                        entry.notificationSent
                          ? 'bg-[var(--warning)]'
                          : 'bg-[var(--text-muted)]'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {rule?.name || 'Unknown Rule'}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                          {time.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}{' '}
                          {time.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`text-xs ${
                          entry.notificationSent ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'
                        }`}>
                          {entry.notificationSent ? 'Notification sent' : 'Suppressed (cooldown)'}
                        </span>
                        {rule?.conditionType && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-hover)] text-[var(--text-muted)]">
                            {rule.conditionType}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
