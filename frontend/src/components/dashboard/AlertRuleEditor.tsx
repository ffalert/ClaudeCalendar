'use client';

import { useState } from 'react';
import clsx from 'clsx';
import { Plus, Trash2, Bell, TestTube } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toggle } from '@/components/ui/Toggle';
import { Modal } from '@/components/ui/Modal';
import type { AlertRule, ConditionType, NotificationChannel } from '@/types/alert';

interface AlertRuleEditorProps {
  rules: AlertRule[];
  onSave: (rule: Partial<AlertRule>) => void;
  onDelete: (ruleId: string) => void;
  onTest: (ruleId: string) => void;
  onToggle: (ruleId: string, active: boolean) => void;
}

const conditionTypes: { value: ConditionType; label: string }[] = [
  { value: 'price', label: 'Price Alert' },
  { value: 'weather', label: 'Weather Condition' },
  { value: 'calendar', label: 'Calendar Trigger' },
  { value: 'custom', label: 'Custom Rule' },
];

const channels: { value: NotificationChannel; label: string }[] = [
  { value: 'screen', label: 'On Screen' },
  { value: 'discord', label: 'Discord' },
  { value: 'imessage', label: 'iMessage' },
];

function ConditionConfigFields({
  conditionType,
  config,
  onChange,
}: {
  conditionType: ConditionType;
  config: Record<string, unknown>;
  onChange: (config: Record<string, unknown>) => void;
}) {
  switch (conditionType) {
    case 'weather':
      return (
        <div className="space-y-3">
          <Input
            label="Threshold"
            type="number"
            value={String(config.threshold || '')}
            onChange={(e) => onChange({ ...config, threshold: parseFloat(e.target.value) || 0 })}
            placeholder="e.g. 90"
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-secondary)]">Direction</label>
            <div className="flex gap-2">
              {(['above', 'below'] as const).map((dir) => (
                <button
                  key={dir}
                  onClick={() => onChange({ ...config, direction: dir })}
                  className={clsx(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border capitalize',
                    config.direction === dir
                      ? 'bg-[var(--primary)]/10 border-[var(--primary)] text-[var(--primary)]'
                      : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  )}
                >
                  {dir}
                </button>
              ))}
            </div>
          </div>
          <Input
            label="Metric"
            value={String(config.metric || '')}
            onChange={(e) => onChange({ ...config, metric: e.target.value })}
            placeholder="e.g. temperature, humidity, wind_speed"
          />
        </div>
      );

    case 'calendar':
      return (
        <div className="space-y-3">
          <Input
            label="Minutes Before Event"
            type="number"
            value={String(config.minutesBefore || '')}
            onChange={(e) =>
              onChange({ ...config, minutesBefore: parseInt(e.target.value) || 0 })
            }
            placeholder="e.g. 15"
          />
          <Input
            label="Event Filter (optional)"
            value={String(config.eventFilter || '')}
            onChange={(e) => onChange({ ...config, eventFilter: e.target.value })}
            placeholder="e.g. keyword in event title"
          />
        </div>
      );

    case 'price':
      return (
        <div className="space-y-3">
          <Input
            label="Asset / Symbol"
            value={String(config.symbol || '')}
            onChange={(e) => onChange({ ...config, symbol: e.target.value })}
            placeholder="e.g. BTC, AAPL"
          />
          <Input
            label="Target Price"
            type="number"
            value={String(config.targetPrice || '')}
            onChange={(e) =>
              onChange({ ...config, targetPrice: parseFloat(e.target.value) || 0 })
            }
            placeholder="e.g. 100000"
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-secondary)]">Direction</label>
            <div className="flex gap-2">
              {(['above', 'below'] as const).map((dir) => (
                <button
                  key={dir}
                  onClick={() => onChange({ ...config, direction: dir })}
                  className={clsx(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border capitalize',
                    config.direction === dir
                      ? 'bg-[var(--primary)]/10 border-[var(--primary)] text-[var(--primary)]'
                      : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  )}
                >
                  {dir}
                </button>
              ))}
            </div>
          </div>
        </div>
      );

    case 'custom':
      return (
        <div className="space-y-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-secondary)]">Expression</label>
            <textarea
              value={String(config.expression || '')}
              onChange={(e) => onChange({ ...config, expression: e.target.value })}
              placeholder="e.g. weather.temp > 90 && calendar.next_event < 30m"
              rows={3}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/50 font-mono"
            />
            <p className="text-[10px] text-[var(--text-muted)]">
              Write a custom condition expression using available data sources.
            </p>
          </div>
        </div>
      );

    default:
      return null;
  }
}

export function AlertRuleEditor({ rules, onSave, onDelete, onTest, onToggle }: AlertRuleEditorProps) {
  const [editing, setEditing] = useState<Partial<AlertRule> | null>(null);

  const openNew = () => {
    setEditing({
      name: '',
      conditionType: 'custom',
      conditionConfig: {},
      notificationChannels: ['screen'],
      isActive: true,
      cooldownMinutes: 60,
    });
  };

  const openEdit = (rule: AlertRule) => {
    setEditing({ ...rule });
  };

  const handleSave = () => {
    if (editing) {
      onSave(editing);
      setEditing(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-[var(--text-secondary)]">
          {rules.length} rule{rules.length !== 1 ? 's' : ''} configured
        </span>
        <Button size="sm" icon={<Plus size={14} />} onClick={openNew}>
          Add Rule
        </Button>
      </div>

      <div className="space-y-2">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="flex items-center gap-4 p-3 bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] hover:border-[var(--text-muted)]/30 transition-colors"
          >
            <Toggle
              checked={rule.isActive}
              onChange={(active) => onToggle(rule.id, active)}
            />
            <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openEdit(rule)}>
              <div className="flex items-center gap-2">
                <Bell size={14} className="text-[var(--text-muted)]" />
                <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                  {rule.name}
                </span>
                <span
                  className={clsx(
                    'px-1.5 py-0.5 rounded text-[10px] font-medium',
                    'bg-[var(--surface-hover)] text-[var(--text-muted)]'
                  )}
                >
                  {rule.conditionType}
                </span>
              </div>
              {rule.description && (
                <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
                  {rule.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                icon={<TestTube size={14} />}
                onClick={() => onTest(rule.id)}
              />
              <Button
                variant="ghost"
                size="sm"
                icon={<Trash2 size={14} className="text-[var(--error)]" />}
                onClick={() => onDelete(rule.id)}
              />
            </div>
          </div>
        ))}
        {rules.length === 0 && (
          <p className="text-center text-[var(--text-muted)] py-8 text-sm">
            No alert rules configured. Add one to get started.
          </p>
        )}
      </div>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={editing.id ? 'Edit Alert Rule' : 'New Alert Rule'}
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
              placeholder="e.g. Bitcoin above $100k"
            />
            <Input
              label="Description"
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder="Optional description"
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-secondary)]">
                Condition Type
              </label>
              <div className="flex flex-wrap gap-2">
                {conditionTypes.map((ct) => (
                  <button
                    key={ct.value}
                    onClick={() =>
                      setEditing({
                        ...editing,
                        conditionType: ct.value,
                        conditionConfig: {},
                      })
                    }
                    className={clsx(
                      'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border',
                      editing.conditionType === ct.value
                        ? 'bg-[var(--primary)]/10 border-[var(--primary)] text-[var(--primary)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    )}
                  >
                    {ct.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic condition config fields */}
            {editing.conditionType && (
              <div className="bg-[var(--surface)] rounded-xl p-3 border border-[var(--border)]">
                <p className="text-xs font-medium text-[var(--text-muted)] mb-3 uppercase tracking-wider">
                  Condition Config
                </p>
                <ConditionConfigFields
                  conditionType={editing.conditionType}
                  config={(editing.conditionConfig || {}) as Record<string, unknown>}
                  onChange={(config) => setEditing({ ...editing, conditionConfig: config })}
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--text-secondary)]">
                Notification Channels
              </label>
              <div className="flex flex-wrap gap-2">
                {channels.map((ch) => {
                  const selected = editing.notificationChannels?.includes(ch.value);
                  return (
                    <button
                      key={ch.value}
                      onClick={() => {
                        const current = editing.notificationChannels || [];
                        setEditing({
                          ...editing,
                          notificationChannels: selected
                            ? current.filter((c) => c !== ch.value)
                            : [...current, ch.value],
                        });
                      }}
                      className={clsx(
                        'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border',
                        selected
                          ? 'bg-[var(--primary)]/10 border-[var(--primary)] text-[var(--primary)]'
                          : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                      )}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <Input
              label="Cooldown (minutes)"
              type="number"
              value={String(editing.cooldownMinutes || 60)}
              onChange={(e) =>
                setEditing({ ...editing, cooldownMinutes: parseInt(e.target.value) || 60 })
              }
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
