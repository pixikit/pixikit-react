import { cn } from '@/lib/utils';

export type StatusDotProps = {
  /** What the dot says. */
  status?: 'online' | 'away' | 'offline';
  /** The words beside the dot; screen readers read them too. */
  label: string;
  /** A ring that grows and fades, for a live state. */
  pulse?: boolean;
  /** The dot's size in pixels. */
  size?: number;
  className?: string;
};

const COLORS = {
  online: 'bg-emerald-500',
  away: 'bg-amber-500',
  offline: 'bg-muted-foreground',
};

/** A colored dot and a word: someone's or something's state at a glance. */
export function StatusDot({
  status = 'online',
  label,
  pulse = false,
  size = 8,
  className,
}: StatusDotProps) {
  return (
    <span data-slot="status-dot" className={cn('inline-flex items-center gap-2 text-sm', className)}>
      <span className="relative inline-flex" style={{ width: size, height: size }}>
        {pulse && (
          <span
            aria-hidden
            className={cn(
              'absolute inset-0 animate-ping rounded-full opacity-75 motion-reduce:animate-none',
              COLORS[status],
            )}
          />
        )}
        <span aria-hidden className={cn('relative size-full rounded-full', COLORS[status])} />
      </span>
      {label}
    </span>
  );
}
