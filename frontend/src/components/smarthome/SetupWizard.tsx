'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Key,
  CheckCircle,
  XCircle,
  Layers,
  LayoutGrid,
  ArrowLeft,
  ArrowRight,
  Loader2,
  ExternalLink,
  Plus,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { api } from '@/lib/api/client';

interface DiscoveredInstance {
  name: string;
  host: string;
  port: number;
  url: string;
}

interface HAEntity {
  entity_id: string;
  domain: string;
  device_type: string;
  name: string;
  state: string;
  icon?: string;
}

interface CreatedRoom {
  id: string;
  name: string;
  icon?: string;
  assignedEntities: string[];
}

const STEPS = [
  { label: 'URL', icon: Search },
  { label: 'Token', icon: Key },
  { label: 'Test', icon: CheckCircle },
  { label: 'Discover', icon: Layers },
  { label: 'Rooms', icon: LayoutGrid },
];

export function SetupWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  // Step 1: URL
  const [url, setUrl] = useState('');
  const [discovering, setDiscovering] = useState(false);
  const [instances, setInstances] = useState<DiscoveredInstance[]>([]);

  // Step 2: Token
  const [token, setToken] = useState('');

  // Step 3: Test
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<boolean | null>(null);

  // Step 4: Entities
  const [loadingEntities, setLoadingEntities] = useState(false);
  const [entities, setEntities] = useState<HAEntity[]>([]);

  // Step 5: Rooms
  const [rooms, setRooms] = useState<CreatedRoom[]>([]);
  const [newRoomName, setNewRoomName] = useState('');
  const [saving, setSaving] = useState(false);

  const handleDiscover = useCallback(async () => {
    setDiscovering(true);
    try {
      const data = await api.get<{ instances: DiscoveredInstance[] }>('/api/v1/smarthome/discover');
      setInstances(data.instances);
      if (data.instances.length === 1) {
        setUrl(data.instances[0].url);
      }
    } finally {
      setDiscovering(false);
    }
  }, []);

  const handleTest = useCallback(async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const data = await api.post<{ connected: boolean }>('/api/v1/smarthome/config/test', {
        url,
        token,
      });
      setTestResult(data.connected);
    } catch {
      setTestResult(false);
    } finally {
      setTesting(false);
    }
  }, [url, token]);

  const handleLoadEntities = useCallback(async () => {
    setLoadingEntities(true);
    try {
      // Save config first
      await api.post('/api/v1/smarthome/config', { url, token });
      const data = await api.get<HAEntity[]>('/api/v1/smarthome/entities');
      setEntities(data);
    } finally {
      setLoadingEntities(false);
    }
  }, [url, token]);

  const handleAddRoom = useCallback(() => {
    if (!newRoomName.trim()) return;
    setRooms((prev) => [
      ...prev,
      { id: `temp-${Date.now()}`, name: newRoomName.trim(), assignedEntities: [] },
    ]);
    setNewRoomName('');
  }, [newRoomName]);

  const handleAssignEntity = useCallback((roomIndex: number, entityId: string) => {
    setRooms((prev) =>
      prev.map((r, i) =>
        i === roomIndex
          ? { ...r, assignedEntities: [...r.assignedEntities, entityId] }
          : r
      )
    );
  }, []);

  const handleUnassignEntity = useCallback((roomIndex: number, entityId: string) => {
    setRooms((prev) =>
      prev.map((r, i) =>
        i === roomIndex
          ? { ...r, assignedEntities: r.assignedEntities.filter((id) => id !== entityId) }
          : r
      )
    );
  }, []);

  const handleFinish = useCallback(async () => {
    setSaving(true);
    try {
      for (const room of rooms) {
        const created = await api.post<{ id: string }>('/api/v1/smarthome/rooms', {
          name: room.name,
          icon: room.icon,
        });
        for (const entityId of room.assignedEntities) {
          const entity = entities.find((e) => e.entity_id === entityId);
          await api.post(`/api/v1/smarthome/rooms/${created.id}/entities`, {
            room_id: created.id,
            entity_id: entityId,
            entity_type: entity?.device_type || entity?.domain || 'unknown',
            display_name: entity?.name || entityId,
          });
        }
      }
      router.push('/home');
    } finally {
      setSaving(false);
    }
  }, [rooms, entities, router]);

  const canNext = (): boolean => {
    switch (step) {
      case 0:
        return !!url.trim();
      case 1:
        return !!token.trim();
      case 2:
        return testResult === true;
      case 3:
        return entities.length > 0;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const handleNext = async () => {
    if (step === 2 && testResult === null) {
      await handleTest();
      return;
    }
    if (step === 3 && entities.length === 0) {
      await handleLoadEntities();
      return;
    }
    if (step === 4) {
      await handleFinish();
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const assignedEntityIds = new Set(rooms.flatMap((r) => r.assignedEntities));
  const unassignedEntities = entities.filter((e) => !assignedEntityIds.has(e.entity_id));
  const groupedUnassigned = unassignedEntities.reduce<Record<string, HAEntity[]>>((acc, e) => {
    const key = e.device_type || e.domain;
    (acc[key] ??= []).push(e);
    return acc;
  }, {});

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress bar */}
      <div className="flex items-center gap-1 mb-8">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const isActive = i === step;
          const isDone = i < step;
          return (
            <div key={s.label} className="flex items-center flex-1">
              <div
                className={clsx(
                  'flex items-center justify-center w-9 h-9 rounded-full border-2 transition-colors',
                  isActive && 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]',
                  isDone && 'border-[var(--success)] bg-[var(--success)]/10 text-[var(--success)]',
                  !isActive && !isDone && 'border-[var(--border)] text-[var(--text-muted)]'
                )}
              >
                {isDone ? <CheckCircle size={18} /> : <Icon size={18} />}
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={clsx(
                    'flex-1 h-0.5 mx-1',
                    isDone ? 'bg-[var(--success)]' : 'bg-[var(--border)]'
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Step content */}
      <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] p-6">
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Home Assistant URL
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Enter the URL of your Home Assistant instance, or auto-discover it on your network.
            </p>
            <Input
              label="URL"
              placeholder="http://homeassistant.local:8123"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              inputSize="lg"
            />
            <Button
              variant="secondary"
              onClick={handleDiscover}
              loading={discovering}
              icon={<Search size={16} />}
            >
              Auto-Discover
            </Button>
            {instances.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-[var(--text-muted)]">Found on network:</p>
                {instances.map((inst) => (
                  <button
                    key={inst.url}
                    onClick={() => setUrl(inst.url)}
                    className={clsx(
                      'block w-full text-left px-3 py-2 rounded-lg border text-sm transition-colors min-h-[44px]',
                      url === inst.url
                        ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]'
                        : 'border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                    )}
                  >
                    {inst.name} - {inst.url}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Access Token
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Create a long-lived access token in Home Assistant under your profile settings.
            </p>
            <Input
              label="Long-Lived Access Token"
              placeholder="eyJ..."
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              inputSize="lg"
            />
            <a
              href={url ? `${url}/profile` : '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-[var(--primary)] hover:underline"
            >
              Open HA Profile <ExternalLink size={14} />
            </a>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Test Connection
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Verifying connection to {url}
            </p>
            {testing && (
              <div className="flex items-center gap-3 py-8 justify-center">
                <Loader2 size={24} className="animate-spin text-[var(--primary)]" />
                <span className="text-sm text-[var(--text-secondary)]">Testing connection...</span>
              </div>
            )}
            {testResult === true && (
              <div className="flex items-center gap-3 py-8 justify-center text-[var(--success)]">
                <CheckCircle size={28} />
                <span className="text-lg font-medium">Connected successfully</span>
              </div>
            )}
            {testResult === false && (
              <div className="flex flex-col items-center gap-3 py-8">
                <div className="flex items-center gap-3 text-[var(--error)]">
                  <XCircle size={28} />
                  <span className="text-lg font-medium">Connection failed</span>
                </div>
                <p className="text-sm text-[var(--text-muted)]">
                  Check your URL and token, then try again.
                </p>
                <Button variant="secondary" onClick={handleTest}>
                  Retry
                </Button>
              </div>
            )}
            {!testing && testResult === null && (
              <div className="flex justify-center py-8">
                <Button onClick={handleTest} icon={<CheckCircle size={16} />}>
                  Test Connection
                </Button>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Discover Entities
            </h2>
            {loadingEntities && (
              <div className="flex items-center gap-3 py-8 justify-center">
                <Loader2 size={24} className="animate-spin text-[var(--primary)]" />
                <span className="text-sm text-[var(--text-secondary)]">
                  Loading entities from Home Assistant...
                </span>
              </div>
            )}
            {!loadingEntities && entities.length === 0 && (
              <div className="flex justify-center py-8">
                <Button onClick={handleLoadEntities} icon={<Layers size={16} />}>
                  Discover Entities
                </Button>
              </div>
            )}
            {entities.length > 0 && (
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                <p className="text-sm text-[var(--text-muted)]">
                  Found {entities.length} entities
                </p>
                {Object.entries(
                  entities.reduce<Record<string, HAEntity[]>>((acc, e) => {
                    const key = e.device_type || e.domain;
                    (acc[key] ??= []).push(e);
                    return acc;
                  }, {})
                ).map(([type, items]) => (
                  <div key={type}>
                    <h4 className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide mb-1">
                      {type} ({items.length})
                    </h4>
                    <div className="space-y-1">
                      {items.map((e) => (
                        <div
                          key={e.entity_id}
                          className="flex items-center justify-between px-3 py-1.5 rounded-lg text-sm bg-[var(--surface)] border border-[var(--border)]"
                        >
                          <span className="text-[var(--text-primary)]">{e.name}</span>
                          <span className="text-xs text-[var(--text-muted)]">{e.state}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Create Rooms
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Organize your entities into rooms. You can skip this and do it later.
            </p>

            {/* Add room */}
            <div className="flex gap-2">
              <Input
                placeholder="Room name (e.g. Living Room)"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddRoom()}
              />
              <Button onClick={handleAddRoom} icon={<Plus size={16} />} disabled={!newRoomName.trim()}>
                Add
              </Button>
            </div>

            {/* Room list with entity assignment */}
            <div className="space-y-3 max-h-[350px] overflow-y-auto">
              {rooms.map((room, ri) => (
                <div
                  key={room.id}
                  className="border border-[var(--border)] rounded-xl p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                      {room.name}
                    </h4>
                    <button
                      onClick={() => setRooms((prev) => prev.filter((_, i) => i !== ri))}
                      className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--error)] hover:bg-[var(--surface-hover)]"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Assigned entities */}
                  {room.assignedEntities.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {room.assignedEntities.map((eid) => {
                        const entity = entities.find((e) => e.entity_id === eid);
                        return (
                          <span
                            key={eid}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--primary)]/10 text-xs text-[var(--primary)]"
                          >
                            {entity?.name || eid}
                            <button
                              onClick={() => handleUnassignEntity(ri, eid)}
                              className="hover:text-[var(--error)]"
                            >
                              <X size={12} />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Unassigned entity selector */}
                  <select
                    className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text-primary)] min-h-[44px]"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) handleAssignEntity(ri, e.target.value);
                    }}
                  >
                    <option value="">Add entity...</option>
                    {Object.entries(groupedUnassigned).map(([type, items]) => (
                      <optgroup key={type} label={type}>
                        {items.map((e) => (
                          <option key={e.entity_id} value={e.entity_id}>
                            {e.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-6">
        <Button
          variant="ghost"
          onClick={() => setStep((s) => Math.max(s - 1, 0))}
          disabled={step === 0}
          icon={<ArrowLeft size={16} />}
        >
          Back
        </Button>
        <Button
          onClick={handleNext}
          disabled={!canNext() && step !== 4}
          loading={saving}
          icon={step < 4 ? <ArrowRight size={16} /> : undefined}
        >
          {step === 4 ? (rooms.length > 0 ? 'Save & Finish' : 'Skip & Finish') : 'Next'}
        </Button>
      </div>
    </div>
  );
}
