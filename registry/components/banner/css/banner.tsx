'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { calm } from '@/lib/pixikit/layer';
import './banner.css';

const S = {
  root: 'pk-banner',
  clip: 'pk-banner__clip',
  bar: 'pk-banner__bar',
  icon: 'pk-banner__icon',
  message: 'pk-banner__message',
  action: 'pk-banner__action',
  close: 'pk-banner__close',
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
