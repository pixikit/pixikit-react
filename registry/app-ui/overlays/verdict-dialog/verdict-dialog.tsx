'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { Dialog } from '@/components/pixikit/dialog';
import { calm, useControlledOpen } from '@/lib/pixikit/layer';

export type VerdictTone = 'default' | 'danger' | 'success' | 'warning';

export type VerdictDialogProps = {
  /** What the trigger button shows. Leave it out to open the dialog with `open` instead. */
  trigger?: ReactNode;
  /** Whether the dialog is open, when you hold the state. */
  open?: boolean;
  /** Whether the dialog is open at first, when the dialog holds the state. */
  defaultOpen?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** Sets the icon, which draws itself, and the confirm button's colour. */
  tone?: VerdictTone;
  /** The heading; it names the dialog for screen readers. */
  title?: string;
  /** A line under the title; it describes the dialog for screen readers. */
  description?: string;
  /** Extra content under the description, such as a list of what will be affected. */
  children?: ReactNode;
  /** The confirm button's label. */
  confirmLabel?: string;
  /** The cancel button's label. */
  cancelLabel?: string;
  /** Runs on confirm. While it runs the dialog is locked; when it resolves the icon turns into a check and the dialog closes; when it rejects the dialog shakes, shows the message and offers Retry. */
  onConfirm?: () => void | Promise<void>;
  /** Called when the dialog is cancelled by the button, Escape or the backdrop. */
  onCancel?: () => void;
  /** An icon above centred text, or an icon beside text that starts at the left. */
  layout?: 'centered' | 'start';
  /** Buttons at the end, side by side across the width, or stacked with confirm on top. */
  actions?: 'end' | 'stretch' | 'stacked';
  /** Seconds before the confirm button works; a ring runs down on it. 0 turns it off. */
  countdown?: number;
  /** Adds a "Do not ask again" checkbox. Once ticked and confirmed, the choice is kept in localStorage under this key and `onConfirm` runs at once without opening. */
  dontAskKey?: string;
  /** Renders in a portal on the page body and locks page scroll; turn off to fill the nearest positioned parent instead. */
  portal?: boolean;
  /** Extra classes for the dialog panel. */
  className?: string;
};

const S = {
  root: '[&:has([data-layout=centered])>div:first-child]:flex-col [&:has([data-layout=centered])>div:first-child]:items-center [&:has([data-layout=centered])>div:first-child]:gap-3.5 [&:has([data-layout=centered])>div:first-child]:text-center',
  badge:
    'inline-flex size-10 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--pk-vd-tone,var(--foreground))_14%,var(--popover,var(--card)))] text-[color:color-mix(in_oklab,var(--pk-vd-tone,var(--foreground))_62%,var(--foreground))] transition-colors duration-300 data-[tone=danger]:[--pk-vd-tone:var(--destructive,oklch(0.58_0.2_27))] data-[tone=success]:[--pk-vd-tone:var(--success,oklch(0.6_0.15_155))] data-[tone=warning]:[--pk-vd-tone:var(--warning,oklch(0.72_0.16_70))] motion-reduce:transition-none',
  glyph: 'size-6 [&_path]:[stroke-dasharray:1]',
  body: 'grid gap-3',
  error: 'm-0 text-sm leading-5 text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] data-[layout=centered]:text-center',
  ask: 'flex cursor-pointer select-none items-center gap-2 text-sm text-[color:var(--muted-foreground)] data-[layout=centered]:justify-center [@media(pointer:coarse)]:min-h-11 min-h-6',
  check: 'size-4 shrink-0 cursor-pointer accent-[var(--foreground)]',
  actions:
    'flex w-full gap-2 data-[actions=end]:flex-wrap data-[actions=end]:justify-end data-[actions=stacked]:flex-col-reverse data-[actions=stretch]:[&>*]:flex-1 data-[actions=stacked]:[&>*]:w-full',
  button:
    'inline-flex h-9 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3.5 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] aria-disabled:cursor-default aria-disabled:opacity-60 data-[kind=primary]:border-transparent data-[kind=primary]:bg-[var(--primary)] data-[kind=primary]:text-[color:var(--primary-foreground)] data-[kind=primary]:hover:bg-[var(--primary)] data-[kind=primary]:hover:opacity-90 data-[kind=danger]:border-transparent data-[kind=danger]:bg-[var(--destructive,oklch(0.58_0.2_27))] data-[kind=danger]:text-[color:var(--background)] data-[kind=danger]:hover:bg-[var(--destructive,oklch(0.58_0.2_27))] data-[kind=danger]:hover:opacity-90 data-[kind=success]:border-transparent data-[kind=success]:bg-[var(--success,oklch(0.6_0.15_155))] data-[kind=success]:text-[color:var(--background)] data-[kind=success]:hover:bg-[var(--success,oklch(0.6_0.15_155))] data-[kind=success]:hover:opacity-90 data-[kind=warning]:border-transparent data-[kind=warning]:bg-[var(--warning,oklch(0.72_0.16_70))] data-[kind=warning]:text-[color:color-mix(in_oklab,var(--warning,oklch(0.72_0.16_70))_20%,black)] data-[kind=warning]:hover:bg-[var(--warning,oklch(0.72_0.16_70))] data-[kind=warning]:hover:opacity-90 motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  slot: 'inline-flex h-[18px] w-0 shrink-0 items-center justify-center overflow-hidden opacity-0 transition-[width,margin,opacity] duration-200 data-[shown=true]:mr-2 data-[shown=true]:w-[18px] data-[shown=true]:opacity-100 motion-reduce:transition-none',
  spinner: 'size-4 animate-spin',
  tick: 'size-4 [&_path]:[stroke-dasharray:1]',
  ring: 'size-[18px] -rotate-90',
  hidden: 'sr-only',
};

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SAVED = 'pixikit:verdict:';

const GLYPHS: Record<VerdictTone, string[]> = {
  default: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 11v5', 'M12 7.75v.01'],
  danger: ['M5 7h14', 'M9 7V5h6v2', 'M7 7l1 12h8l1-12', 'M10 11v5M14 11v5'],
  warning: ['M12 4l9.5 16h-19z', 'M12 10v4.5', 'M12 17.25v.01'],
  success: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M8 12.5l2.8 2.8L16 9.5'],
};

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener('storage', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', fn);
  };
};
const isSaved = (key: string) => {
  try {
    return window.localStorage.getItem(SAVED + key) === '1';
  } catch {
    return false;
  }
};
const save = (key: string) => {
  try {
    window.localStorage.setItem(SAVED + key, '1');
  } catch {
    return;
  }
  listeners.forEach((fn) => fn());
};

function Glyph({ paths }: { paths: string[] }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (calm()) return;
    svg.current?.querySelectorAll('path').forEach((path, i) => {
      path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 420, delay: i * 110, easing: EASE, fill: 'backwards' });
    });
  }, []);
  return (
    <svg ref={svg} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={S.glyph}>
      {paths.map((d) => (
        <path key={d} d={d} pathLength={1} />
      ))}
    </svg>
  );
}

function Tick() {
  const path = useRef<SVGPathElement>(null);
  useEffect(() => {
    if (calm()) return;
    path.current?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 320, easing: EASE, fill: 'backwards' });
  }, []);
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={S.tick}>
      <path ref={path} d="M3 8.5l3.2 3.2L13 4.5" pathLength={1} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const C = 2 * Math.PI * 7;

function Ring({ seconds }: { seconds: number }) {
  const arc = useRef<SVGCircleElement>(null);
  useEffect(() => {
    if (calm()) return;
    arc.current?.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: C }], { duration: seconds * 1000, easing: 'linear', fill: 'forwards' });
  }, [seconds]);
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" className={S.ring}>
      <circle cx="9" cy="9" r="7" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <circle ref={arc} cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={C} />
    </svg>
  );
}

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={S.spinner}>
      <path d="M8 2.5a5.5 5.5 0 1 0 5.5 5.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function ConfirmButton({
  buttonRef,
  label,
  kind,
  phase,
  countdown,
  onPress,
}: {
  buttonRef: RefObject<HTMLButtonElement | null>;
  label: string;
  kind: VerdictTone;
  phase: 'idle' | 'pending' | 'success';
  countdown: number;
  onPress: () => void;
}) {
  const [left, setLeft] = useState(countdown);
  const counting = left > 0;

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const slot = phase === 'pending' ? <Spinner /> : phase === 'success' ? <Tick /> : counting ? <Ring key={countdown} seconds={countdown} /> : null;

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-disabled={counting || phase !== 'idle' || undefined}
      data-kind={kind === 'default' ? 'primary' : kind}
      onClick={() => !counting && phase === 'idle' && onPress()}
      className={S.button}
    >
      <span aria-hidden="true" data-shown={counting || phase !== 'idle'} className={S.slot}>
        {slot}
      </span>
      {label}
      {counting && <span className={S.hidden}>, available in {left} seconds</span>}
    </button>
  );
}

/** A confirmation that waits for the result: the icon draws itself, the buttons lock while the action runs, success turns the icon into a check, and a failure shakes the dialog and offers Retry. */
export function VerdictDialog({
  trigger,
  open: openProp,
  defaultOpen,
  onOpenChange,
  tone = 'default',
  title,
  description,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  layout = 'centered',
  actions = 'end',
  countdown = 0,
  dontAskKey,
  portal = true,
  className,
}: VerdictDialogProps) {
  const uid = useId();
  const [open, setOpen] = useControlledOpen(openProp, defaultOpen, onOpenChange);
  const [phase, setPhase] = useState<'idle' | 'pending' | 'success'>('idle');
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(false);
  const [bypass, setBypass] = useState(false);
  const saved = useSyncExternalStore(
    subscribe,
    () => (dontAskKey ? isSaved(dontAskKey) : false),
    () => false,
  );
  const cancelButton = useRef<HTMLButtonElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const latest = useRef<(silent: boolean) => Promise<void>>(async () => {});
  const locked = phase !== 'idle';
  const skip = saved && !bypass;
  const armed = open && skip;

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  const shake = () => {
    if (calm()) return;
    const panel = foot.current?.closest('[role="alertdialog"],[role="dialog"]');
    const at = (x: number) => ({ transform: `translateX(${x}px)` });
    panel?.animate([at(0), at(-7), at(6), at(-4), at(2), at(0)], { duration: 380, easing: EASE });
  };

  const run = async (silent: boolean) => {
    setError('');
    setPhase('pending');
    try {
      await onConfirm?.();
    } catch (e) {
      setPhase('idle');
      setError(e instanceof Error && e.message ? e.message : 'Something went wrong. Try again.');
      if (silent) setBypass(true);
      else requestAnimationFrame(shake);
      return;
    }
    if (remember && dontAskKey) save(dontAskKey);
    if (silent) {
      setPhase('idle');
      setOpen(false);
      return;
    }
    setPhase('success');
    later(
      () => {
        setOpen(false);
        later(() => {
          setPhase('idle');
          setRemember(false);
        }, 320);
      },
      calm() ? 150 : 900,
    );
  };

  useEffect(() => {
    latest.current = run;
  });

  useEffect(() => {
    if (!armed) return;
    const frame = requestAnimationFrame(() => void latest.current(true));
    return () => cancelAnimationFrame(frame);
  }, [armed]);

  const change = (next: boolean) => {
    if (locked) return;
    if (next) {
      setOpen(true);
      return;
    }
    onCancel?.();
    setBypass(false);
    setError('');
    setOpen(false);
  };

  const shown = phase === 'success' ? 'success' : tone;
  const extra = error || children || dontAskKey;

  const footer = (
    <div ref={foot} data-slot="verdict-dialog" data-layout={layout} data-actions={actions} className={S.actions}>
      <button ref={cancelButton} type="button" aria-disabled={locked || undefined} onClick={() => !locked && change(false)} className={S.button}>
        {cancelLabel}
      </button>
      <ConfirmButton
        buttonRef={confirmButton}
        label={error ? 'Retry' : confirmLabel}
        kind={tone}
        phase={phase}
        countdown={countdown}
        onPress={() => void run(false)}
      />
    </div>
  );

  return (
    <Dialog
      trigger={trigger}
      open={open && !skip}
      onOpenChange={change}
      title={title}
      description={description}
      size="sm"
      tone={tone === 'danger' ? 'danger' : 'default'}
      icon={
        <span data-tone={shown} className={S.badge}>
          <Glyph key={shown} paths={GLYPHS[shown]} />
        </span>
      }
      showClose={false}
      closeOnBackdrop={!locked}
      initialFocus={tone === 'danger' ? cancelButton : confirmButton}
      footer={footer}
      portal={portal}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      {extra ? (
        <div className={S.body}>
          {error && (
            <p role="alert" data-layout={layout} className={S.error}>
              {error}
            </p>
          )}
          {children}
          {dontAskKey && (
            <label htmlFor={`${uid}-ask`} data-layout={layout} className={S.ask}>
              <input id={`${uid}-ask`} type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className={S.check} />
              Do not ask again
            </label>
          )}
        </div>
      ) : undefined}
    </Dialog>
  );
}
