'use client';

import { useRef, type CSSProperties, type ReactNode } from 'react';
import './badge.css';

export type BadgeProps = {
  /** What the badge says about its subject. */
  tone?: 'neutral' | 'success' | 'info' | 'warning' | 'danger';
  /** `soft` tints the badge, `outline` draws a border, `solid` fills it. */
  variant?: 'soft' | 'outline' | 'solid';
  /** How big the badge is. */
  size?: 'sm' | 'md';
  /** The corners. */
  shape?: 'rounded' | 'pill';
  /** Any CSS colour for the badge; it replaces the tone's colour. */
  color?: string;
  /** Shows a small dot before the label. */
  dot?: boolean;
  /** An icon before the label. */
  icon?: ReactNode;
  /** Makes the dot send out a soft ping; needs `dot`. */
  pulse?: boolean;
  /** Shows a remove button; the badge shrinks away, then this is called. */
  onRemove?: () => void;
  /** The words a screen reader hears for the remove button. */
  removeLabel?: string;
  /** The label. */
  children?: ReactNode;
  className?: string;
};

const S = {
  root: 'pk-badge',
  icon: 'pk-badge__icon',
  dot: 'pk-badge__dot',
  ping: 'pk-badge__ping',
  label: 'pk-badge__label',
  remove: 'pk-badge__remove',
  cross: 'pk-badge__cross',
  hidden: 'pk-badge__hidden',
};

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A small label for a status, a count or a tag, which can be removed. */
export function Badge({
  tone = 'neutral',
  variant = 'soft',
  size = 'md',
  shape = 'pill',
  color,
  dot = false,
  icon,
  pulse = false,
  onRemove,
  removeLabel = 'Remove',
  children,
  className,
}: BadgeProps) {
  const root = useRef<HTMLSpanElement>(null);
  const busy = useRef(false);

  const remove = () => {
    const el = root.current;
    if (!onRemove || busy.current) return;
    if (!el || calm()) {
      onRemove();
      return;
    }
    busy.current = true;
    const width = el.getBoundingClientRect().width;
    const pad = getComputedStyle(el);
    el.style.overflow = 'hidden';
    const motion = el.animate(
      [
        { width: `${width}px`, opacity: 1, paddingLeft: pad.paddingLeft, paddingRight: pad.paddingRight },
        { width: '0px', opacity: 0, paddingLeft: '0px', paddingRight: '0px' },
      ],
      { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
    );
    motion.onfinish = () => {
      onRemove();
      requestAnimationFrame(() => {
        motion.cancel();
        el.style.overflow = '';
        busy.current = false;
      });
    };
  };

  return (
    <span
      ref={root}
      data-slot="badge"
      data-tone={tone}
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      data-removable={onRemove ? true : undefined}
      style={color ? ({ '--pk-b': color, '--pk-bt': 'oklch(0.985 0 0)' } as CSSProperties) : undefined}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      {icon && (
        <span aria-hidden="true" className={S.icon}>
          {icon}
        </span>
      )}
      {dot && (
        <span aria-hidden="true" className={S.dot}>
          {pulse && <span className={S.ping} />}
        </span>
      )}
      <span className={S.label}>{children}</span>
      {onRemove && (
        <button type="button" onClick={remove} className={S.remove}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className={S.cross}>
            <path d="M7 7l10 10M17 7L7 17" />
          </svg>
          <span className={S.hidden}>{removeLabel}</span>
        </button>
      )}
    </span>
  );
}
