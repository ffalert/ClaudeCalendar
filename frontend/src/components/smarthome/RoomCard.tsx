'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import clsx from 'clsx';
import { DeviceControl } from './DeviceControl';

interface RoomEntity {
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
}

interface RoomCardProps {
  id: string;
  name: string;
  icon?: string;
  entities: RoomEntity[];
  activeCount: number;
  totalCount: number;
  onRefresh?: () => void;
}

const ROOM_ICONS: Record<string, string> = {
  living_room: '🛋️',
  bedroom: '🛏️',
  kitchen: '🍳',
  bathroom: '🚿',
  office: '💻',
  garage: '🚗',
  garden: '🌿',
  default: '🏠',
};

export function RoomCard({
  name,
  icon,
  entities,
  activeCount,
  totalCount,
  onRefresh,
}: RoomCardProps) {
  const [expanded, setExpanded] = useState(true);
  const roomIcon = icon || ROOM_ICONS[name.toLowerCase().replace(/\s+/g, '_')] || ROOM_ICONS.default;

  return (
    <div className="bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)] overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full px-4 py-3 hover:bg-[var(--surface-hover)] transition-colors min-h-[52px]"
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">{roomIcon}</span>
          <div className="text-left">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{name}</h3>
            <p className="text-xs text-[var(--text-muted)]">
              {activeCount} of {totalCount} on
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-pulse-subtle" />
          )}
          {expanded ? (
            <ChevronUp size={18} className="text-[var(--text-muted)]" />
          ) : (
            <ChevronDown size={18} className="text-[var(--text-muted)]" />
          )}
        </div>
      </button>

      {expanded && entities.length > 0 && (
        <div className="px-4 pb-4 grid gap-2 grid-cols-1 sm:grid-cols-2">
          {entities.map((entity) => (
            <DeviceControl
              key={entity.id}
              entityId={entity.entity_id}
              entityType={entity.entity_type}
              displayName={entity.display_name}
              state={entity.state}
              attributes={entity.attributes}
              onStateChange={onRefresh}
            />
          ))}
        </div>
      )}

      {expanded && entities.length === 0 && (
        <div className="px-4 pb-4">
          <p className="text-sm text-[var(--text-muted)] text-center py-4">
            No devices assigned to this room
          </p>
        </div>
      )}
    </div>
  );
}
