'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SchedulerTable } from '@/components/dashboard/SchedulerTable';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api/client';
import type { ScheduledJob } from '@/types/productivity';

export default function SchedulerPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['scheduled-jobs'],
    queryFn: () => api.get<ScheduledJob[]>('/api/v1/scheduler/jobs'),
  });

  const saveMutation = useMutation({
    mutationFn: (job: Partial<ScheduledJob>) => {
      if (job.id) {
        return api.put(`/api/v1/scheduler/jobs/${job.id}`, job);
      }
      return api.post('/api/v1/scheduler/jobs', job);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduled-jobs'] });
      toast('success', 'Scheduled job saved');
    },
    onError: () => toast('error', 'Failed to save job'),
  });

  const deleteMutation = useMutation({
    mutationFn: (jobId: string) => api.del(`/api/v1/scheduler/jobs/${jobId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduled-jobs'] });
      toast('success', 'Job deleted');
    },
    onError: () => toast('error', 'Failed to delete job'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ jobId, active }: { jobId: string; active: boolean }) =>
      api.put(`/api/v1/scheduler/jobs/${jobId}`, { is_active: active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['scheduled-jobs'] }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <SchedulerTable
      jobs={jobs}
      onSave={(job) => saveMutation.mutate(job)}
      onDelete={(id) => deleteMutation.mutate(id)}
      onToggle={(id, active) => toggleMutation.mutate({ jobId: id, active })}
    />
  );
}
