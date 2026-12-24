import './status-dot.css';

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

/** A colored dot and a word: someone's or something's state at a glance. */
export function StatusDot({
  status = 'online',
  label,
  pulse = false,
  size = 8,
  className,
}: StatusDotProps) {
  return (
    <span data-slot="status-dot" className={['pk-status-dot', className].filter(Boolean).join(' ')}>
      <span className="pk-status-dot__mark" style={{ width: size, height: size }}>
        {pulse && <span aria-hidden className={`pk-status-dot__ping pk-status-dot--${status}`} />}
        <span aria-hidden className={`pk-status-dot__dot pk-status-dot--${status}`} />
      </span>
      {label}
    </span>
  );
}
