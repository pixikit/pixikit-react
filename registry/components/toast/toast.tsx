'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from 'react';
import { calm, usePortal } from '@/lib/pixikit/layer';

const S = {
  root: 'pointer-events-none fixed z-[100] box-border flex w-[calc(min(22rem,100vw-2*var(--pk-toast-offset))+1.5rem)] flex-col data-[position^=bottom]:bottom-[calc(var(--pk-toast-offset)-0.25rem)] data-[position^=top]:top-[calc(var(--pk-toast-offset)-0.25rem)] data-[position$=left]:left-[calc(var(--pk-toast-offset)-0.75rem)] data-[position$=right]:right-[calc(var(--pk-toast-offset)-0.75rem)] data-[position$=center]:left-1/2 data-[position$=center]:-translate-x-1/2',
  row: 'pointer-events-none grid grid-rows-[1fr] transition-[grid-template-rows] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=closed]:grid-rows-[0fr] motion-reduce:transition-none',
  clip: 'min-h-0 overflow-hidden px-3 py-1',
  card: 'pointer-events-auto relative box-border flex w-full cursor-grab touch-pan-y select-none items-start gap-3 rounded-xl border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] p-3.5 text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-10px_rgb(0_0_0/0.28),0_2px_8px_-2px_rgb(0_0_0/0.1)] transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[dragging=true]:cursor-grabbing data-[dragging=true]:transition-none motion-reduce:transition-none',
  icon: 'mt-px inline-flex size-5 shrink-0 items-center justify-center data-[kind=success]:text-[color:color-mix(in_oklab,var(--success,oklch(0.6_0.15_155))_75%,var(--foreground))] data-[kind=error]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] data-[kind=info]:text-[color:color-mix(in_oklab,var(--info,oklch(0.6_0.15_250))_75%,var(--foreground))] data-[kind=loading]:text-[color:var(--muted-foreground)] [&_svg]:size-5 data-[spin=true]:[&_svg]:animate-spin motion-reduce:data-[spin=true]:[&_svg]:[animation-duration:1.8s]',
  text: 'grid min-w-0 flex-1 gap-0.5',
  title: 'm-0 text-sm font-medium leading-5 text-[color:var(--foreground)]',
  description: 'm-0 text-xs leading-4 text-[color:var(--muted-foreground)]',
  action: 'inline-flex h-7 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-solid border-[var(--border)] bg-transparent px-2.5 font-[inherit] text-xs font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-y-[8px] [@media(pointer:coarse)]:after:inset-x-0 [@media(pointer:coarse)]:after:content-[""]',
  close: 'inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-[color:var(--muted-foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [&_svg]:size-4 [@media(pointer:coarse)]:relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-y-[8px] [@media(pointer:coarse)]:after:-inset-x-[8px] [@media(pointer:coarse)]:after:content-[""]',
};

export type ToastOptions = {
  /** A second line under the message. */
  description?: string;
  /** A button on the toast; it runs `onClick` and closes the toast. */
  action?: { label: string; onClick: () => void };
  /** Milliseconds before it closes; `Infinity` keeps it until it is dismissed. */
  duration?: number;
  /** A toast with the same id is updated in place. */
  id?: string | number;
};

export type ToasterProps = {
  /** Where the toasts stack. */
  position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  /** Distance from the edges of the window, in pixels. */
  offset?: number;
};

type Kind = 'default' | 'success' | 'error' | 'info' | 'loading';

type Item = ToastOptions & {
  id: string | number;
  kind: Kind;
  message: string;
  duration: number;
  open: boolean;
  rev: number;
};

const DURATION = 4000;
const VISIBLE = 3;
const LEAVE = 240;

let items: Item[] = [];
let count = 0;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const snapshot = () => items;
const empty: Item[] = [];
const server = () => empty;

function push(kind: Kind, message: string, options: ToastOptions = {}) {
  const id = options.id ?? `pk-toast-${++count}`;
  const before = items.find((item) => item.id === id);
  const next: Item = {
    ...options,
    id,
    kind,
    message,
    duration: options.duration ?? (kind === 'loading' ? Infinity : DURATION),
    open: true,
    rev: (before?.rev ?? 0) + 1,
  };
  items = before ? items.map((item) => (item.id === id ? next : item)) : [...items, next];
  emit();
  return id;
}

function remove(id: Item['id']) {
  items = items.filter((item) => item.id !== id);
  emit();
}

function close(id?: Item['id']) {
  items = items.map((item) => (id === undefined || item.id === id ? { ...item, open: false } : item));
  emit();
}

/** Shows a message and returns its id. */
export const toast = Object.assign((message: string, options?: ToastOptions) => push('default', message, options), {
  success: (message: string, options?: ToastOptions) => push('success', message, options),
  error: (message: string, options?: ToastOptions) => push('error', message, options),
  info: (message: string, options?: ToastOptions) => push('info', message, options),
  /** One toast that shows `loading`, then turns into `success` or `error`. */
  promise: <T,>(promise: Promise<T>, text: { loading: string; success: string; error: string }) => {
    const id = push('loading', text.loading);
    promise.then(
      () => push('success', text.success, { id }),
      () => push('error', text.error, { id }),
    );
    return id;
  },
  /** Closes the toast with this id, or every toast when there is no id. */
  dismiss: (id?: string | number) => close(id),
});

const ICON = {
  success: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </svg>
  ),
  error: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5M12 16v.01" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8v.01" />
    </svg>
  ),
  loading: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" />
    </svg>
  ),
};

const CLOSE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="m7 7 10 10M17 7 7 17" />
  </svg>
);

function ToastView({ item, bottom }: { item: Item; bottom: boolean }) {
  const { id, kind, message, description, action, duration, open, rev } = item;
  const [shown, setShown] = useState(false);
  const [paused, setPaused] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const [exit, setExit] = useState(0);
  const left = useRef(duration);
  const start = useRef<{ x: number; pointer: number; moved: boolean } | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    left.current = duration;
  }, [rev, duration]);

  useEffect(() => {
    if (!open || paused || !Number.isFinite(left.current)) return;
    const began = Date.now();
    const timer = window.setTimeout(() => close(id), Math.max(0, left.current));
    return () => {
      window.clearTimeout(timer);
      left.current -= Date.now() - began;
    };
  }, [id, rev, open, paused]);

  useEffect(() => {
    if (open) return;
    const timer = window.setTimeout(() => remove(id), calm() ? 0 : LEAVE);
    return () => window.clearTimeout(timer);
  }, [id, open]);

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button') || (event.pointerType === 'mouse' && event.button !== 0)) return;
    start.current = { x: event.clientX, pointer: event.pointerId, moved: false };
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const from = start.current;
    if (!from || from.pointer !== event.pointerId) return;
    const dx = event.clientX - from.x;
    if (!from.moved && Math.abs(dx) < 4) return;
    if (!from.moved) event.currentTarget.setPointerCapture(event.pointerId);
    from.moved = true;
    setDrag(dx);
  };
  const onUp = (event: PointerEvent<HTMLDivElement>) => {
    const from = start.current;
    start.current = null;
    if (!from || !from.moved) return;
    const dx = event.clientX - from.x;
    if (Math.abs(dx) > 80) {
      setExit(dx > 0 ? 1 : -1);
      close(id);
    }
    setDrag(null);
  };
  const onCancel = () => {
    start.current = null;
    setDrag(null);
  };

  const live = kind === 'error';
  const closed = !open || !shown;
  let transform = 'none';
  if (drag !== null) transform = `translateX(${drag}px)`;
  else if (exit) transform = `translateX(${exit * 110}%)`;
  else if (closed) transform = `translateY(${bottom ? 14 : -14}px) scale(0.96)`;

  return (
    <div data-slot="toast" data-state={closed ? 'closed' : 'open'} className={S.row}>
      <div className={S.clip}>
        <div
          role={live ? 'alert' : 'status'}
          aria-live={live ? 'assertive' : 'polite'}
          aria-atomic="true"
          data-kind={kind}
          data-dragging={drag !== null}
          className={S.card}
          style={{ transform, opacity: closed ? 0 : 1 }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onCancel}
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
          }}
        >
          {kind !== 'default' && (
            <span data-kind={kind} data-spin={kind === 'loading'} className={S.icon}>
              {ICON[kind]}
            </span>
          )}
          <div className={S.text}>
            <p className={S.title}>{message}</p>
            {description && <p className={S.description}>{description}</p>}
          </div>
          {action && (
            <button
              type="button"
              className={S.action}
              onClick={() => {
                action.onClick();
                close(id);
              }}
            >
              {action.label}
            </button>
          )}
          <button type="button" aria-label="Close" className={S.close} onClick={() => close(id)}>
            {CLOSE}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Mount once. Shows the toasts made with `toast()` in a stack at one edge of the window. */
export function Toaster({ position = 'bottom-right', offset = 16 }: ToasterProps) {
  const list = useSyncExternalStore(subscribe, snapshot, server);
  const place = usePortal(true);
  const bottom = position.startsWith('bottom');
  const visible = list.slice(-VISIBLE);
  const ordered = bottom ? visible : [...visible].reverse();
  return place(
    <div
      data-slot="toaster"
      data-position={position}
      className={S.root}
      style={{ '--pk-toast-offset': `${offset}px` } as CSSProperties}
    >
      {ordered.map((item) => (
        <ToastView key={item.id} item={item} bottom={bottom} />
      ))}
    </div>,
  );
}
