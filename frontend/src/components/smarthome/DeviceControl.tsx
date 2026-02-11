'use client';

import { useState, useCallback } from 'react';
import {
  Lightbulb,
  Power,
  Thermometer,
  ChevronUp,
  ChevronDown,
  ArrowUpFromLine,
  ArrowDownToLine,
  Square,
  Play,
  Pause,
  Volume2,
  Eye,
  Gauge,
  Lock,
  Unlock,
  Fan,
} from 'lucide-react';
import clsx from 'clsx';
import { Toggle } from '@/components/ui/Toggle';
import { api } from '@/lib/api/client';

interface DeviceControlProps {
  entityId: string;
  entityType: string;
  displayName: string;
  state: string;
  attributes: Record<string, unknown>;
  onStateChange?: () => void;
}

const ICON_MAP: Record<string, React.ElementType> = {
  light: Lightbulb,
  switch: Power,
  climate: Thermometer,
  cover: ArrowUpFromLine,
  media_player: Play,
  sensor: Gauge,
  binary_sensor: Eye,
  lock: Lock,
  fan: Fan,
};

async function sendCommand(entityId: string, command: string, data?: Record<string, unknown>) {
  await api.post('/api/v1/smarthome/control', { entity_id: entityId, command, data });
}

export function DeviceControl({
  entityId,
  entityType,
  displayName,
  state,
  attributes,
  onStateChange,
}: DeviceControlProps) {
  const [loading, setLoading] = useState(false);

  const exec = useCallback(
    async (command: string, data?: Record<string, unknown>) => {
      setLoading(true);
      try {
        await sendCommand(entityId, command, data);
        onStateChange?.();
      } finally {
        setLoading(false);
      }
    },
    [entityId, onStateChange]
  );

  const isOn = !['off', 'unavailable', 'unknown', 'idle', 'closed', 'locked'].includes(state);
  const Icon = ICON_MAP[entityType] || Power;

  return (
    <div
      className={clsx(
        'flex flex-col gap-2 p-3 rounded-xl border transition-colors min-h-[88px]',
        isOn
          ? 'bg-[var(--primary)]/10 border-[var(--primary)]/30'
          : 'bg-[var(--surface)] border-[var(--border)]',
        loading && 'opacity-60 pointer-events-none'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Icon
            size={18}
            className={clsx(
              'shrink-0',
              isOn ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
            )}
          />
          <span className="text-sm font-medium text-[var(--text-primary)] truncate">
            {displayName}
          </span>
        </div>
        <span
          className={clsx(
            'text-xs shrink-0',
            isOn ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
          )}
        >
          {state}
        </span>
      </div>

      {/* Type-specific controls */}
      {entityType === 'light' && <LightControl state={state} attributes={attributes} onCommand={exec} />}
      {entityType === 'switch' && <SwitchControl state={state} onCommand={exec} />}
      {entityType === 'fan' && <SwitchControl state={state} onCommand={exec} />}
      {entityType === 'climate' && <ClimateControl state={state} attributes={attributes} onCommand={exec} />}
      {entityType === 'cover' && <CoverControl onCommand={exec} />}
      {entityType === 'media_player' && <MediaControl state={state} attributes={attributes} onCommand={exec} />}
      {entityType === 'lock' && <LockControl state={state} onCommand={exec} />}
      {entityType === 'sensor' && <SensorDisplay state={state} attributes={attributes} />}
      {entityType === 'binary_sensor' && <SensorDisplay state={state} attributes={attributes} />}
    </div>
  );
}

/* ── Per-type controls ─────────────────────────────────── */

function LightControl({
  state,
  attributes,
  onCommand,
}: {
  state: string;
  attributes: Record<string, unknown>;
  onCommand: (cmd: string, data?: Record<string, unknown>) => Promise<void>;
}) {
  const brightness = (attributes.brightness as number) ?? 0;
  const pct = Math.round((brightness / 255) * 100);

  return (
    <div className="flex items-center gap-3">
      <Toggle checked={state === 'on'} onChange={() => onCommand('toggle')} />
      {state === 'on' && (
        <input
          type="range"
          min={0}
          max={255}
          value={brightness}
          onChange={(e) =>
            onCommand('turn_on', { brightness: Number(e.target.value) })
          }
          className="flex-1 h-1.5 appearance-none rounded-full bg-[var(--border)] accent-[var(--primary)] cursor-pointer"
          style={{ minHeight: 44 }}
        />
      )}
      {state === 'on' && (
        <span className="text-xs text-[var(--text-muted)] w-8 text-right">{pct}%</span>
      )}
    </div>
  );
}

function SwitchControl({
  state,
  onCommand,
}: {
  state: string;
  onCommand: (cmd: string) => Promise<void>;
}) {
  return (
    <div className="flex items-center" style={{ minHeight: 44 }}>
      <Toggle checked={state === 'on'} onChange={() => onCommand('toggle')} />
    </div>
  );
}

function ClimateControl({
  state,
  attributes,
  onCommand,
}: {
  state: string;
  attributes: Record<string, unknown>;
  onCommand: (cmd: string, data?: Record<string, unknown>) => Promise<void>;
}) {
  const currentTemp = attributes.current_temperature as number | undefined;
  const targetTemp = attributes.temperature as number | undefined;
  const unit = (attributes.temperature_unit as string) || '';

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="text-xs text-[var(--text-secondary)]">
        {currentTemp != null && <span>Now: {currentTemp}{unit}</span>}
        {targetTemp != null && <span className="ml-2">Target: {targetTemp}{unit}</span>}
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onCommand('set_temperature', { temperature: (targetTemp ?? 20) - 1 })}
          className="p-2 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-secondary)] min-w-[44px] min-h-[44px] flex items-center justify-center"
        >
          <ChevronDown size={18} />
        </button>
        <button
          onClick={() => onCommand('set_temperature', { temperature: (targetTemp ?? 20) + 1 })}
          className="p-2 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-secondary)] min-w-[44px] min-h-[44px] flex items-center justify-center"
        >
          <ChevronUp size={18} />
        </button>
      </div>
    </div>
  );
}

function CoverControl({
  onCommand,
}: {
  onCommand: (cmd: string) => Promise<void>;
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => onCommand('open_cover')}
        className="p-2 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-secondary)] min-w-[44px] min-h-[44px] flex items-center justify-center"
        title="Open"
      >
        <ArrowUpFromLine size={18} />
      </button>
      <button
        onClick={() => onCommand('stop_cover')}
        className="p-2 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-secondary)] min-w-[44px] min-h-[44px] flex items-center justify-center"
        title="Stop"
      >
        <Square size={16} />
      </button>
      <button
        onClick={() => onCommand('close_cover')}
        className="p-2 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-secondary)] min-w-[44px] min-h-[44px] flex items-center justify-center"
        title="Close"
      >
        <ArrowDownToLine size={18} />
      </button>
    </div>
  );
}

function MediaControl({
  state,
  attributes,
  onCommand,
}: {
  state: string;
  attributes: Record<string, unknown>;
  onCommand: (cmd: string, data?: Record<string, unknown>) => Promise<void>;
}) {
  const volume = (attributes.volume_level as number) ?? 0;

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onCommand('media_play_pause')}
        className="p-2 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--text-secondary)] min-w-[44px] min-h-[44px] flex items-center justify-center"
      >
        {state === 'playing' ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <Volume2 size={14} className="text-[var(--text-muted)]" />
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        onChange={(e) => onCommand('volume_set', { volume_level: Number(e.target.value) })}
        className="flex-1 h-1.5 appearance-none rounded-full bg-[var(--border)] accent-[var(--primary)] cursor-pointer"
        style={{ minHeight: 44 }}
      />
    </div>
  );
}

function LockControl({
  state,
  onCommand,
}: {
  state: string;
  onCommand: (cmd: string) => Promise<void>;
}) {
  const isLocked = state === 'locked';
  return (
    <button
      onClick={() => onCommand(isLocked ? 'unlock' : 'lock')}
      className={clsx(
        'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium min-h-[44px] transition-colors',
        isLocked
          ? 'bg-[var(--success)]/10 text-[var(--success)] hover:bg-[var(--success)]/20'
          : 'bg-[var(--warning)]/10 text-[var(--warning)] hover:bg-[var(--warning)]/20'
      )}
    >
      {isLocked ? <Lock size={16} /> : <Unlock size={16} />}
      {isLocked ? 'Locked' : 'Unlocked'}
    </button>
  );
}

function SensorDisplay({
  state,
  attributes,
}: {
  state: string;
  attributes: Record<string, unknown>;
}) {
  const unit = (attributes.unit_of_measurement as string) || '';
  return (
    <div className="text-lg font-semibold text-[var(--text-primary)]">
      {state}
      {unit && <span className="text-sm text-[var(--text-muted)] ml-1">{unit}</span>}
    </div>
  );
}
