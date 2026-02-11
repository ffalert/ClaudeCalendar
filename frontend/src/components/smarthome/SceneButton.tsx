'use client';

import { useState, useCallback } from 'react';
import { Check } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/api/client';

interface SceneButtonProps {
  id: string;
  name: string;
  icon?: string;
  haSceneId: string;
}

export function SceneButton({ id, name, icon }: SceneButtonProps) {
  const [activating, setActivating] = useState(false);
  const [activated, setActivated] = useState(false);

  const handleActivate = useCallback(async () => {
    setActivating(true);
    try {
      await api.post(`/api/v1/smarthome/scenes/${id}/activate`);
      setActivated(true);
      setTimeout(() => setActivated(false), 2000);
    } finally {
      setActivating(false);
    }
  }, [id]);

  return (
    <button
      onClick={handleActivate}
      disabled={activating}
      className={clsx(
        'flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border transition-all min-w-[80px] min-h-[72px]',
        activated
          ? 'bg-[var(--success)]/15 border-[var(--success)]/30 scale-95'
          : 'bg-[var(--surface-elevated)] border-[var(--border)] hover:bg-[var(--surface-hover)] active:scale-95',
        activating && 'opacity-60 pointer-events-none'
      )}
    >
      {activated ? (
        <Check size={20} className="text-[var(--success)]" />
      ) : (
        <span className="text-lg">{icon || '✨'}</span>
      )}
      <span
        className={clsx(
          'text-xs font-medium truncate max-w-full',
          activated ? 'text-[var(--success)]' : 'text-[var(--text-primary)]'
        )}
      >
        {activated ? 'Activated' : name}
      </span>
    </button>
  );
}
