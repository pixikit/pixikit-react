'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { calm } from '@/lib/pixikit/layer';

const S = {
  root: 'group sticky top-0 z-40 grid grid-rows-[1fr] transition-[grid-template-rows] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=closed]:grid-rows-[0fr] motion-reduce:transition-none',
  clip: 'min-h-0 overflow-hidden',
  bar: 'box-border flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 border-0 border-b border-solid px-4 py-2.5 text-sm leading-5 text-[color:var(--foreground)] group-data-[tone=neutral]:border-[var(--border)] group-data-[tone=neutral]:bg-[var(--muted)] group-data-[tone=info]:bg-[color-mix(in_oklab,var(--info,oklch(0.6_0.15_250))_14%,var(--background))] group-data-[tone=info]:border-[color-mix(in_oklab,var(--info,oklch(0.6_0.15_250))_32%,var(--background))] group-data-[tone=warning]:bg-[color-mix(in_oklab,var(--warning,oklch(0.72_0.16_70))_14%,var(--background))] group-data-[tone=warning]:border-[color-mix(in_oklab,var(--warning,oklch(0.72_0.16_70))_32%,var(--background))] group-data-[tone=danger]:bg-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_14%,var(--background))] group-data-[tone=danger]:border-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_32%,var(--background))] group-data-[tone=brand]:border-transparent group-data-[tone=brand]:bg-[var(--primary)] group-data-[tone=brand]:text-[color:var(--primary-foreground)]',
  icon: 'inline-flex shrink-0 items-center justify-center group-data-[tone=info]:text-[color:color-mix(in_oklab,var(--info,oklch(0.6_0.15_250))_75%,var(--foreground))] group-data-[tone=warning]:text-[color:color-mix(in_oklab,var(--warning,oklch(0.72_0.16_70))_60%,var(--foreground))] group-data-[tone=danger]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] [&_svg]:size-4',
  message: 'min-w-[12rem] flex-1 [overflow-wrap:anywhere]',
  action: 'inline-flex shrink-0 items-center gap-2 font-medium',
  close: 'ml-auto inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-current opacity-70 outline-none transition-[background-color,opacity] duration-150 hover:bg-[color-mix(in_oklab,currentColor_12%,transparent)] hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [&_svg]:size-4 [@media(pointer:coarse)]:relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-y-[8px] [@media(pointer:coarse)]:after:-inset-x-[8px] [@media(pointer:coarse)]:after:content-[""]',
};

export type BannerProps = {
  /** The colour of the strip. */
  tone?: 'neutral' | 'info' | 'warning' | 'danger' | 'brand';
  /** An icon before the message. */
  icon?: ReactNode;
  /** The message. */
  children?: ReactNode;
  /** A link or button after the message. */
  action?: ReactNode;
  /** Shows a close button; called after the banner has collapsed. */
  onDismiss?: () => void;
  className?: string;
};

const CLOSE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="m7 7 10 10M17 7 7 17" />
  </svg>
);

const live = new Set<HTMLElement>();
let watcher: ResizeObserver | undefined;

/** Stacks the banners in document order and writes their total height to `--sticky-top`. */
function layout() {
  const list = [...live].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  let top = 0;
  for (const el of list) {
    el.style.top = `${top}px`;
    top += el.getBoundingClientRect().height;
  }
  document.documentElement.style.setProperty('--sticky-top', `${top}px`);
}

/** A strip pinned to the top of the window for a notice or a warning. */
export function Banner({ tone = 'neutral', icon, children, action, onDismiss, className }: BannerProps) {
  const root = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    watcher ??= new ResizeObserver(layout);
    live.add(el);
    watcher.observe(el);
    layout();
    return () => {
      live.delete(el);
      watcher?.unobserve(el);
      layout();
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => onDismiss?.(), calm() ? 0 : 260);
    return () => window.clearTimeout(timer);
  }, [leaving, onDismiss]);

  return (
    <div
      ref={root}
      data-slot="banner"
      data-tone={tone}
      data-state={shown && !leaving ? 'open' : 'closed'}
      role={tone === 'danger' ? 'alert' : 'status'}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      <div className={S.clip}>
        <div className={S.bar}>
          {icon != null && <span className={S.icon}>{icon}</span>}
          <div className={S.message}>{children}</div>
          {action != null && <div className={S.action}>{action}</div>}
          {onDismiss && (
            <button type="button" aria-label="Dismiss" className={S.close} onClick={() => setLeaving(true)}>
              {CLOSE}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
