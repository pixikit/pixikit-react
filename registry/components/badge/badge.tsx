'use client';

import { useRef, type CSSProperties, type ReactNode } from 'react';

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
  root: 'relative inline-flex max-w-full shrink-0 items-center whitespace-nowrap border border-solid font-medium leading-none data-[tone=neutral]:[--pk-b:var(--foreground)] data-[tone=neutral]:[--pk-bt:var(--background)] data-[tone=success]:[--pk-b:var(--success,oklch(0.6_0.15_155))] data-[tone=success]:[--pk-bt:var(--success-foreground,oklch(0.985_0_0))] data-[tone=info]:[--pk-b:var(--info,oklch(0.6_0.15_250))] data-[tone=info]:[--pk-bt:oklch(0.985_0_0)] data-[tone=warning]:[--pk-b:var(--warning,oklch(0.72_0.16_70))] data-[tone=warning]:[--pk-bt:var(--warning-foreground,oklch(0.2_0.02_70))] data-[tone=danger]:[--pk-b:var(--destructive,oklch(0.58_0.2_27))] data-[tone=danger]:[--pk-bt:var(--destructive-foreground,oklch(0.985_0_0))] data-[size=sm]:h-5 data-[size=sm]:gap-1 data-[size=sm]:px-1.5 data-[size=sm]:text-[12px] data-[size=md]:h-6 data-[size=md]:gap-1.5 data-[size=md]:px-2.5 data-[size=md]:text-xs data-[shape=rounded]:rounded-md data-[shape=pill]:rounded-full data-[variant=soft]:border-transparent data-[variant=soft]:bg-[color-mix(in_oklab,var(--pk-b)_13%,transparent)] data-[variant=soft]:text-[color:color-mix(in_oklab,var(--pk-b)_70%,var(--foreground))] data-[variant=outline]:border-[color-mix(in_oklab,var(--pk-b)_38%,var(--border))] data-[variant=outline]:bg-transparent data-[variant=outline]:text-[color:color-mix(in_oklab,var(--pk-b)_70%,var(--foreground))] data-[variant=solid]:border-transparent data-[variant=solid]:bg-[var(--pk-b)] data-[variant=solid]:data-[tone=success]:bg-[color-mix(in_oklab,var(--pk-b)_88%,black)] data-[variant=solid]:data-[tone=info]:bg-[color-mix(in_oklab,var(--pk-b)_88%,black)] data-[variant=solid]:text-[color:var(--pk-bt)] data-[removable=true]:pr-1',
  icon: 'inline-flex size-3.5 shrink-0 [&>svg]:size-full',
  dot: 'relative inline-flex size-1.5 shrink-0 rounded-full bg-current',
  ping: 'absolute inset-0 animate-ping rounded-full bg-current opacity-60 motion-reduce:animate-none',
  label: 'min-w-0 truncate',
  remove: 'relative inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-current opacity-70 transition-[opacity,background-color] duration-150 before:absolute before:-inset-1.5 before:content-[""] hover:bg-[color-mix(in_oklab,currentColor_16%,transparent)] hover:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] motion-reduce:transition-none',
  cross: 'size-3',
  hidden: 'sr-only',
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
