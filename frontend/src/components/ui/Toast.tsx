'use client';

import { createContext, useContext, useCallback, useEffect } from 'react';
import clsx from 'clsx';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { useUIStore } from '@/store/ui-store';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

const variantConfig: Record<ToastVariant, { icon: React.ElementType; color: string }> = {
  success: { icon: CheckCircle, color: 'text-[var(--success)]' },
  error: { icon: AlertCircle, color: 'text-[var(--error)]' },
  warning: { icon: AlertTriangle, color: 'text-[var(--warning)]' },
  info: { icon: Info, color: 'text-[var(--primary)]' },
};

interface ToastContextValue {
  toast: (variant: ToastVariant, message: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  toast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { toasts, addToast, dismissToast } = useUIStore();

  const toast = useCallback(
    (variant: ToastVariant, message: string) => {
      addToast({ variant, message });
    },
    [addToast]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <ToastItem key={t.id} id={t.id} variant={t.variant as ToastVariant} message={t.message} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({
  id,
  variant,
  message,
  onDismiss,
}: {
  id: string;
  variant: ToastVariant;
  message: string;
  onDismiss: (id: string) => void;
}) {
  const { icon: Icon, color } = variantConfig[variant];

  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), 5000);
    return () => clearTimeout(timer);
  }, [id, onDismiss]);

  return (
    <div
      className={clsx(
        'flex items-start gap-3 p-4 rounded-xl shadow-lg border border-[var(--border)]',
        'bg-[var(--surface-elevated)] animate-[slideUp_0.2s_ease-out]'
      )}
    >
      <Icon size={18} className={clsx('shrink-0 mt-0.5', color)} />
      <p className="text-sm text-[var(--text-primary)] flex-1">{message}</p>
      <button
        onClick={() => onDismiss(id)}
        className="shrink-0 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
      >
        <X size={16} />
      </button>
    </div>
  );
}
