import clsx from 'clsx';

interface CardProps {
  header?: { title: string; action?: React.ReactNode };
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function Card({ header, footer, className, children }: CardProps) {
  return (
    <div
      className={clsx(
        'bg-[var(--surface-elevated)] rounded-xl border border-[var(--border)]',
        className
      )}
    >
      {header && (
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">{header.title}</h3>
          {header.action}
        </div>
      )}
      <div className="p-4">{children}</div>
      {footer && (
        <div className="px-4 pb-4 pt-2 border-t border-[var(--border)]">{footer}</div>
      )}
    </div>
  );
}
