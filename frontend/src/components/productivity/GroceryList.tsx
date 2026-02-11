'use client';

import { useCallback } from 'react';
import clsx from 'clsx';
import { ShoppingCart, Check, Clipboard } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { GroceryItem } from '@/types/productivity';

interface GroceryListProps {
  items: GroceryItem[];
  onToggle?: (itemId: string) => void;
}

export function GroceryList({ items, onToggle }: GroceryListProps) {
  const copyToClipboard = useCallback(() => {
    const grouped = items.reduce<Record<string, GroceryItem[]>>((acc, item) => {
      const cat = item.category || 'Other';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {});

    const lines: string[] = [];
    for (const [category, catItems] of Object.entries(grouped)) {
      lines.push(`${category}:`);
      for (const item of catItems) {
        const check = item.checked ? '[x]' : '[ ]';
        const qty = item.quantity ? ` (${item.quantity})` : '';
        lines.push(`  ${check} ${item.name}${qty}`);
      }
      lines.push('');
    }

    navigator.clipboard.writeText(lines.join('\n'));
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="text-center py-8">
        <ShoppingCart size={32} className="mx-auto text-[var(--text-muted)] mb-2" />
        <p className="text-sm text-[var(--text-muted)]">No grocery list</p>
      </div>
    );
  }

  // Group by category
  const grouped = items.reduce<Record<string, GroceryItem[]>>((acc, item) => {
    const cat = item.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  const checkedCount = items.filter((i) => i.checked).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--text-muted)]">
          {checkedCount}/{items.length} items
        </span>
        <Button
          variant="ghost"
          size="sm"
          icon={<Clipboard size={14} />}
          onClick={copyToClipboard}
        >
          Copy
        </Button>
      </div>

      {Object.entries(grouped).map(([category, catItems]) => (
        <div key={category}>
          <p className="text-[10px] uppercase font-medium text-[var(--text-muted)] tracking-wider mb-1.5">
            {category}
          </p>
          <div className="space-y-1">
            {catItems.map((item) => (
              <button
                key={item.id}
                onClick={() => onToggle?.(item.id)}
                className={clsx(
                  'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-colors',
                  'hover:bg-[var(--surface-hover)]',
                  item.checked && 'opacity-50'
                )}
              >
                <div
                  className={clsx(
                    'h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors',
                    item.checked
                      ? 'bg-[var(--success)] border-[var(--success)]'
                      : 'border-[var(--border)]'
                  )}
                >
                  {item.checked && <Check size={12} className="text-white" />}
                </div>
                <span
                  className={clsx(
                    'text-sm flex-1',
                    item.checked
                      ? 'text-[var(--text-muted)] line-through'
                      : 'text-[var(--text-primary)]'
                  )}
                >
                  {item.name}
                </span>
                {item.quantity && (
                  <span className="text-xs text-[var(--text-muted)] shrink-0">
                    {item.quantity}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
