'use client';

import { useState } from 'react';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toggle } from '@/components/ui/Toggle';
import { Modal } from '@/components/ui/Modal';
import type { ScheduledJob } from '@/types/productivity';

interface SchedulerTableProps {
  jobs: ScheduledJob[];
  onSave: (job: Partial<ScheduledJob>) => void;
  onDelete: (jobId: string) => void;
  onToggle: (jobId: string, active: boolean) => void;
}

export function SchedulerTable({ jobs, onSave, onDelete, onToggle }: SchedulerTableProps) {
  const [editing, setEditing] = useState<Partial<ScheduledJob> | null>(null);

  const openNew = () => {
    setEditing({
      name: '',
      cronExpression: '0 7 * * *',
      description: '',
      isActive: true,
      config: {},
    });
  };

  const handleSave = () => {
    if (editing) {
      onSave(editing);
      setEditing(null);
    }
  };

  const formatDate = (d?: string) => {
    if (!d) return '-';
    return new Date(d).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-[var(--text-secondary)]">
          {jobs.length} scheduled job{jobs.length !== 1 ? 's' : ''}
        </span>
        <Button size="sm" icon={<Plus size={14} />} onClick={openNew}>
          Add Job
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="text-left py-2 px-3 text-xs font-medium text-[var(--text-muted)]">Active</th>
              <th className="text-left py-2 px-3 text-xs font-medium text-[var(--text-muted)]">Name</th>
              <th className="text-left py-2 px-3 text-xs font-medium text-[var(--text-muted)]">Schedule</th>
              <th className="text-left py-2 px-3 text-xs font-medium text-[var(--text-muted)]">Last Run</th>
              <th className="text-left py-2 px-3 text-xs font-medium text-[var(--text-muted)]">Next Run</th>
              <th className="text-right py-2 px-3 text-xs font-medium text-[var(--text-muted)]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr
                key={job.id}
                className="border-b border-[var(--border)] hover:bg-[var(--surface-elevated)] transition-colors"
              >
                <td className="py-2 px-3">
                  <Toggle
                    checked={job.isActive}
                    onChange={(active) => onToggle(job.id, active)}
                  />
                </td>
                <td className="py-2 px-3">
                  <div>
                    <span className="text-[var(--text-primary)] font-medium">{job.name}</span>
                    {job.description && (
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">{job.description}</p>
                    )}
                  </div>
                </td>
                <td className="py-2 px-3">
                  <code className="text-xs bg-[var(--surface)] px-2 py-1 rounded text-[var(--text-secondary)]">
                    {job.cronExpression}
                  </code>
                </td>
                <td className="py-2 px-3 text-xs text-[var(--text-muted)]">
                  {formatDate(job.lastRunAt)}
                </td>
                <td className="py-2 px-3 text-xs text-[var(--text-muted)]">
                  {formatDate(job.nextRunAt)}
                </td>
                <td className="py-2 px-3">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Pencil size={14} />}
                      onClick={() => setEditing({ ...job })}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 size={14} className="text-[var(--error)]" />}
                      onClick={() => onDelete(job.id)}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {jobs.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-[var(--text-muted)] py-8 text-sm">
                  No scheduled jobs. Add one to automate agent runs.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={editing.id ? 'Edit Scheduled Job' : 'New Scheduled Job'}
          footer={
            <>
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button onClick={handleSave}>Save</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input
              label="Name"
              value={editing.name || ''}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="e.g. Daily Briefing"
            />
            <Input
              label="Description"
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder="Optional description"
            />
            <Input
              label="Cron Expression"
              value={editing.cronExpression || ''}
              onChange={(e) => setEditing({ ...editing, cronExpression: e.target.value })}
              placeholder="0 7 * * *"
            />
            <p className="text-xs text-[var(--text-muted)]">
              Format: minute hour day month weekday (e.g. &quot;0 7 * * *&quot; = daily at 7am)
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}
