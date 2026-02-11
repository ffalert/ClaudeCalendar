'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Home,
  Plus,
  Settings,
  Wifi,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { RoomCard } from '@/components/smarthome/RoomCard';
import { SceneButton } from '@/components/smarthome/SceneButton';
import { api } from '@/lib/api/client';

interface RoomData {
  id: string;
  name: string;
  icon?: string;
  sort_order: number;
  entities: Array<{
    id: string;
    room_id: string;
    entity_id: string;
    entity_type: string;
    display_name: string;
    icon?: string;
    sort_order: number;
    state: string;
    attributes: Record<string, unknown>;
    last_changed?: string;
  }>;
  active_count: number;
  total_count: number;
}

interface SceneData {
  id: string;
  name: string;
  icon?: string;
  ha_scene_id: string;
  room_id?: string;
}

interface ConfigData {
  configured: boolean;
  is_connected?: boolean;
  url?: string;
}

export default function SmartHomePage() {
  const [config, setConfig] = useState<ConfigData | null>(null);
  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [scenes, setScenes] = useState<SceneData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const cfg = await api.get<ConfigData>('/api/v1/smarthome/config');
      setConfig(cfg);

      if (cfg.configured) {
        const [roomsData, scenesData] = await Promise.all([
          api.get<RoomData[]>('/api/v1/smarthome/rooms'),
          api.get<SceneData[]>('/api/v1/smarthome/scenes'),
        ]);
        setRooms(roomsData);
        setScenes(scenesData);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  // Not configured - show setup prompt
  if (!config?.configured) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-6">
        <div className="w-16 h-16 rounded-2xl bg-[var(--primary)]/10 flex items-center justify-center">
          <Home size={32} className="text-[var(--primary)]" />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Smart Home</h1>
          <p className="mt-2 text-[var(--text-secondary)] max-w-md">
            Connect your Home Assistant instance to control smart home devices from this dashboard.
          </p>
        </div>
        <Link href="/home/setup">
          <Button size="lg" icon={<Settings size={18} />}>
            Set up Home Assistant
          </Button>
        </Link>
      </div>
    );
  }

  // Configured - show dashboard
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Smart Home</h1>
          <span
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium"
            style={{
              background: config.is_connected
                ? 'rgba(34,197,94,0.1)'
                : 'rgba(239,68,68,0.1)',
              color: config.is_connected
                ? 'var(--success)'
                : 'var(--error)',
            }}
          >
            {config.is_connected ? (
              <>
                <Wifi size={12} /> Connected
              </>
            ) : (
              <>
                <WifiOff size={12} /> Disconnected
              </>
            )}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            loading={refreshing}
            icon={<RefreshCw size={16} />}
          >
            Refresh
          </Button>
          <Link href="/home/setup">
            <Button variant="ghost" size="sm" icon={<Settings size={16} />}>
              Setup
            </Button>
          </Link>
        </div>
      </div>

      {/* Scenes row */}
      {scenes.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {scenes.map((scene) => (
            <SceneButton
              key={scene.id}
              id={scene.id}
              name={scene.name}
              icon={scene.icon ?? undefined}
              haSceneId={scene.ha_scene_id}
            />
          ))}
        </div>
      )}

      {/* Rooms grid */}
      {rooms.length > 0 ? (
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          {rooms.map((room) => (
            <RoomCard
              key={room.id}
              id={room.id}
              name={room.name}
              icon={room.icon ?? undefined}
              entities={room.entities}
              activeCount={room.active_count}
              totalCount={room.total_count}
              onRefresh={handleRefresh}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)]">
          <p className="text-[var(--text-secondary)] mb-4">No rooms configured yet</p>
          <Link href="/home/setup">
            <Button variant="secondary" icon={<Plus size={16} />}>
              Add Rooms
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
