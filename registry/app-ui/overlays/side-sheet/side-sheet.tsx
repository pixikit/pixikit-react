'use client';

import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Sheet } from '@/components/pixikit/sheet';
import { calm, tabbables, useControlledOpen } from '@/lib/pixikit/layer';

export type SideSheetTab = {
  id: string;
  label: string;
};

export type SideSheetState = {
  /** The zero-based step being drawn. */
  step: number;
  /** The id of the tab being drawn, or an empty string without tabs. */
  tab: string;
};

export type SideSheetProps = {
  /** What the trigger button shows. Leave it out to open the sheet with `open` instead. */
  trigger?: ReactNode;
  /** Whether the sheet is open, when you hold the state. */
  open?: boolean;
  /** Whether the sheet is open at first, when the sheet holds the state. */
  defaultOpen?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** The edge the panel slides in from. */
  side?: 'right' | 'left' | 'top' | 'bottom';
  /** Width (left and right) or height (top and bottom): px, a preset, or `full`. */
  size?: number | 'sm' | 'md' | 'lg' | 'full';
  /** The heading; it names the sheet for screen readers. */
  title?: string;
  /** A line under the title. */
  description?: string;
  /** `filled` tints the header band. */
  header?: 'plain' | 'filled';
  /** The form fields. A function gets the step and tab and is called for each of them, so every field stays in the form. */
  children?: ReactNode | ((state: SideSheetState) => ReactNode);
  /** Called with the form's data when it is submitted. While the promise runs the button spins, then a check draws and the sheet closes; a rejection keeps it open and shows its message. */
  onSubmit?: (data: FormData) => void | Promise<void>;
  /** The submit button's label. */
  submitLabel?: string;
  /** The cancel button's label. */
  cancelLabel?: string;
  /** Refuses a close once while the form has changed, and asks to keep editing or discard. */
  guard?: boolean;
  /** Tabs under the header; a marker slides between them. */
  tabs?: SideSheetTab[];
  /** The id of the open tab, when you hold the state. */
  tab?: string;
  /** Called with the id of the tab chosen. */
  onTabChange?: (tab: string) => void;
  /** The number of steps (2 or more). The footer becomes Back and Next with a progress line, and the body slides between steps. */
  steps?: number;
  /** The zero-based step, when you hold the state. */
  step?: number;
  /** Called with the step chosen. */
  onStepChange?: (step: number) => void;
  /** Renders in a portal on the page body and locks page scroll; turn off to fill the nearest positioned parent instead. */
  portal?: boolean;
  /** Extra classes for the sheet panel. */
  className?: string;
};

const S = {
  root: '[&:has([data-header=filled])>div>div:has(>h2)]:border-0 [&:has([data-header=filled])>div>div:has(>h2)]:border-b [&:has([data-header=filled])>div>div:has(>h2)]:border-solid [&:has([data-header=filled])>div>div:has(>h2)]:border-[var(--border)] [&:has([data-header=filled])>div>div:has(>h2)]:bg-[color-mix(in_oklab,var(--muted)_70%,transparent)] [&:has([data-header=filled])>div>div:has(>h2)]:pb-4',
  content: 'min-w-0',
  tabs: 'sticky top-0 z-[2] -mx-5 mb-3 flex gap-1 border-0 border-b border-solid border-[var(--border)] bg-[var(--popover,var(--card))] [--field:var(--background)] px-5',
  tab: 'relative inline-flex h-10 cursor-pointer items-center border-0 bg-transparent px-3 font-[inherit] text-sm font-medium text-[color:var(--muted-foreground)] outline-none transition-colors duration-150 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] data-[active=true]:text-[color:var(--foreground)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  marker:
    'pointer-events-none absolute -bottom-px left-0 h-0.5 rounded-full bg-[var(--foreground)] data-[ready=true]:transition-[transform,width] data-[ready=true]:duration-300 data-[ready=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
  panel: 'min-w-0',
  view: '-mx-1 overflow-hidden px-1 transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
  track: 'grid grid-flow-col auto-cols-[100%] items-start transition-transform duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
  pane: 'min-w-0 transition-opacity duration-300 data-[active=false]:pointer-events-none data-[active=false]:opacity-0 motion-reduce:transition-none',
  form: 'min-w-0',
  footer: 'relative grid w-full gap-3',
  bar: 'absolute -left-5 -right-5 -top-4 h-0.5 overflow-hidden bg-[var(--muted)]',
  fill: 'block h-full bg-[var(--foreground)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
  error: 'm-0 text-sm leading-5 text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))]',
  swap: 'grid overflow-hidden p-0.5 -m-0.5',
  row: 'col-start-1 row-start-1 flex min-w-0 flex-wrap items-center justify-end gap-2 transition-[transform,opacity] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[pos=before]:pointer-events-none data-[pos=before]:-translate-x-6 data-[pos=before]:opacity-0 data-[pos=after]:pointer-events-none data-[pos=after]:translate-x-6 data-[pos=after]:opacity-0 motion-reduce:transition-none',
  count: 'mr-auto text-xs text-[color:var(--muted-foreground)]',
  ask: 'm-0 mr-auto text-sm font-medium text-[color:var(--foreground)]',
  button:
    'inline-flex h-9 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3.5 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:cursor-default disabled:opacity-50 aria-disabled:cursor-default data-[kind=primary]:border-transparent data-[kind=primary]:bg-[var(--primary)] data-[kind=primary]:text-[color:var(--primary-foreground)] data-[kind=primary]:hover:bg-[var(--primary)] data-[kind=primary]:hover:opacity-90 data-[kind=danger]:border-transparent data-[kind=danger]:bg-[var(--destructive,oklch(0.58_0.2_27))] data-[kind=danger]:text-[color:var(--background)] data-[kind=danger]:hover:bg-[var(--destructive,oklch(0.58_0.2_27))] data-[kind=danger]:hover:opacity-90 motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  slot: 'inline-flex h-4 w-0 shrink-0 items-center justify-center overflow-hidden opacity-0 transition-[width,margin,opacity] duration-200 data-[shown=true]:mr-2 data-[shown=true]:w-4 data-[shown=true]:opacity-100 motion-reduce:transition-none',
  spinner: 'size-4 animate-spin',
  glyph: 'size-4 [stroke-dasharray:1]',
  hidden: 'sr-only',
};

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={S.spinner}>
      <path d="M8 2.5a5.5 5.5 0 1 0 5.5 5.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function Check() {
  const path = useRef<SVGPathElement>(null);
  useEffect(() => {
    if (calm()) return;
    path.current?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 320, easing: EASE, fill: 'backwards' });
  }, []);
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={S.glyph}>
      <path ref={path} d="M3 8.5l3.2 3.2L13 4.5" pathLength={1} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ErrorLine({ message }: { message: string }) {
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (calm()) return;
    line.current?.animate(
      [
        { opacity: 0, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 260, easing: EASE },
    );
  }, [message]);
  return (
    <p ref={line} role="alert" className={S.error}>
      {message}
    </p>
  );
}

function TabBar({ tabs, value, onChange, uid }: { tabs: SideSheetTab[]; value: string; onChange: (id: string) => void; uid: string }) {
  const list = useRef<HTMLDivElement>(null);
  const [mark, setMark] = useState({ x: 0, w: 0, ready: false });
  const key = tabs.map((t) => `${t.id}:${t.label}`).join('|');

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      const on = el.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!on) return;
      setMark((prev) =>
        prev.x === on.offsetLeft && prev.w === on.offsetWidth && prev.ready ? prev : { x: on.offsetLeft, w: on.offsetWidth, ready: prev.w > 0 },
      );
    };
    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [value, key]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = tabs.findIndex((t) => t.id === value);
    const last = tabs.length - 1;
    const to =
      event.key === 'ArrowRight' ? (at + 1) % tabs.length : event.key === 'ArrowLeft' ? (at - 1 + tabs.length) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? last : -1;
    if (to < 0) return;
    event.preventDefault();
    onChange(tabs[to].id);
    list.current?.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus();
  };

  return (
    <div ref={list} role="tablist" onKeyDown={onKeyDown} className={S.tabs}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`${uid}-tab-${t.id}`}
          aria-selected={t.id === value}
          aria-controls={`${uid}-panel-${t.id}`}
          tabIndex={t.id === value ? 0 : -1}
          data-active={t.id === value}
          onClick={() => onChange(t.id)}
          className={S.tab}
        >
          {t.label}
        </button>
      ))}
      <span aria-hidden="true" data-ready={mark.ready} className={S.marker} style={{ width: mark.w, transform: `translateX(${mark.x}px)` }} />
    </div>
  );
}

function StepView({ index, count, pane }: { index: number; count: number; pane: (i: number) => ReactNode }) {
  const view = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const active = view.current?.querySelector<HTMLElement>(`[data-step="${index}"]`);
    if (!active) return;
    const observer = new ResizeObserver(() => setHeight(active.offsetHeight));
    observer.observe(active);
    return () => observer.disconnect();
  }, [index, count]);

  return (
    <div ref={view} className={S.view} style={{ height }}>
      <div className={S.track} style={{ transform: `translateX(${-index * 100}%)` }}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} data-step={i} data-active={i === index} inert={i !== index} className={S.pane}>
            {pane(i)}
          </div>
        ))}
      </div>
    </div>
  );
}

const firstInvalid = (root: ParentNode): HTMLInputElement | null => {
  for (const el of root.querySelectorAll<HTMLInputElement>('input,select,textarea')) if (!el.checkValidity()) return el;
  return null;
};

const fingerprint = (form: HTMLFormElement) =>
  JSON.stringify(Array.from(new FormData(form).entries()).map(([name, value]) => [name, typeof value === 'string' ? value : value.name]));

/** A sheet for creating or editing something: a real form with a submit that waits for the result, a guard against losing changes, optional tabs and optional steps. */
export function SideSheet({
  trigger,
  open: openProp,
  defaultOpen,
  onOpenChange,
  side = 'right',
  size = 'md',
  title,
  description,
  header = 'plain',
  children,
  onSubmit,
  submitLabel = 'Save',
  cancelLabel = 'Cancel',
  guard = true,
  tabs,
  tab: tabProp,
  onTabChange,
  steps,
  step: stepProp,
  onStepChange,
  portal = true,
  className,
}: SideSheetProps) {
  const uid = useId();
  const formId = `${uid}-form`;
  const [open, setOpen] = useControlledOpen(openProp, defaultOpen, onOpenChange);
  const [phase, setPhase] = useState<'idle' | 'pending' | 'done'>('idle');
  const [error, setError] = useState('');
  const [discarding, setDiscarding] = useState(false);
  const firstTab = tabs?.[0]?.id ?? '';
  const [tabState, setTabState] = useState(firstTab);
  const [stepState, setStepState] = useState(0);
  const form = useRef<HTMLFormElement | null>(null);
  const baseline = useRef('');
  const dirty = useRef(false);
  const timers = useRef<number[]>([]);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);

  const count = steps && steps > 1 ? Math.floor(steps) : 0;
  const index = count ? Math.min(Math.max(stepProp ?? stepState, 0), count - 1) : 0;
  const wanted = tabProp ?? tabState;
  const activeTab = tabs?.some((t) => t.id === wanted) ? wanted : firstTab;
  const pending = phase === 'pending';
  const busy = phase !== 'idle';
  const lastStep = count === 0 || index === count - 1;

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  useEffect(() => {
    if (open) return;
    const id = window.setTimeout(() => {
      setPhase('idle');
      setError('');
      setDiscarding(false);
      if (stepProp === undefined) setStepState(0);
      if (tabProp === undefined) setTabState(firstTab);
      dirty.current = false;
    }, 320);
    return () => window.clearTimeout(id);
  }, [open, stepProp, tabProp, firstTab]);

  const attach = useCallback((el: HTMLFormElement | null) => {
    form.current = el;
    if (!el) return;
    baseline.current = fingerprint(el);
    dirty.current = false;
  }, []);

  const measure = (el: HTMLFormElement) => {
    dirty.current = fingerprint(el) !== baseline.current;
  };

  const setTab = (id: string) => {
    if (tabProp === undefined) setTabState(id);
    onTabChange?.(id);
  };
  const setStep = (n: number) => {
    if (stepProp === undefined) setStepState(n);
    onStepChange?.(n);
  };

  const askDiscard = (on: boolean) => {
    setDiscarding(on);
    requestAnimationFrame(() => (on ? keepButton : cancelButton).current?.focus({ preventScroll: true }));
  };

  const mayClose = () => {
    if (busy) return false;
    if (guard && dirty.current) {
      askDiscard(!discarding);
      return false;
    }
    return true;
  };

  const focusIn = (n: number) => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const pane = form.current?.querySelector<HTMLElement>(`[data-step="${n}"]`);
        const first = pane && tabbables(pane)[0];
        first?.focus({ preventScroll: true });
        const view = pane?.parentElement?.parentElement;
        if (view) view.scrollLeft = 0;
      }),
    );
  };

  const go = (n: number) => {
    setStep(n);
    focusIn(n);
  };

  const reveal = (el: HTMLInputElement) => {
    const at = Number(el.closest<HTMLElement>('[data-step]')?.dataset.step ?? index);
    const on = el.closest<HTMLElement>('[data-tab]')?.dataset.tab;
    if (count && at !== index) setStep(at);
    if (on && on !== activeTab) setTab(on);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        el.focus({ preventScroll: true });
        el.reportValidity();
      }),
    );
  };

  const next = () => {
    const pane = form.current?.querySelector<HTMLElement>(`[data-step="${index}"]`);
    const bad = pane && firstInvalid(pane);
    if (bad) {
      reveal(bad);
      return;
    }
    go(index + 1);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const el = event.currentTarget;
    if (!lastStep) {
      next();
      return;
    }
    const bad = firstInvalid(el);
    if (bad) {
      reveal(bad);
      return;
    }
    setError('');
    setDiscarding(false);
    setPhase('pending');
    try {
      await onSubmit?.(new FormData(el));
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Something went wrong. Try again.');
      setPhase('idle');
      return;
    }
    setPhase('done');
    dirty.current = false;
    later(() => setOpen(false), calm() ? 150 : 800);
  };

  const render = (i: number): ReactNode => {
    if (typeof children !== 'function') return children;
    if (!tabs?.length) return children({ step: i, tab: '' });
    return tabs.map((t) => (
      <div key={t.id} id={`${uid}-panel-${t.id}`} role="tabpanel" aria-labelledby={`${uid}-tab-${t.id}`} data-tab={t.id} hidden={t.id !== activeTab} className={S.panel}>
        {children({ step: i, tab: t.id })}
      </div>
    ));
  };

  const primary = lastStep ? submitLabel : 'Next';
  const backLabel = index > 0 ? 'Back' : cancelLabel;
  const slot = pending ? <Spinner /> : phase === 'done' ? <Check /> : null;

  const footer = (
    <div className={S.footer}>
      {count > 0 && (
        <div aria-hidden="true" className={S.bar}>
          <span className={S.fill} style={{ width: `${((index + 1) / count) * 100}%` }} />
        </div>
      )}
      {error && <ErrorLine message={error} />}
      <div className={S.swap}>
        <div data-pos={discarding ? 'before' : 'now'} inert={discarding} className={S.row}>
          {count > 0 && (
            <span className={S.count}>
              Step {index + 1} of {count}
            </span>
          )}
          <button
            ref={cancelButton}
            type="button"
            disabled={busy}
            onClick={() => (index > 0 ? go(index - 1) : mayClose() && setOpen(false))}
            className={S.button}
          >
            {backLabel}
          </button>
          <button
            type={lastStep ? 'submit' : 'button'}
            form={lastStep ? formId : undefined}
            aria-disabled={busy || undefined}
            data-kind="primary"
            onClick={lastStep ? undefined : next}
            className={S.button}
          >
            <span data-shown={phase !== 'idle'} className={S.slot}>
              {slot}
            </span>
            {primary}
          </button>
        </div>
        <div data-pos={discarding ? 'now' : 'after'} inert={!discarding} className={S.row}>
          <p className={S.ask}>Discard changes?</p>
          <button ref={keepButton} type="button" onClick={() => askDiscard(false)} className={S.button}>
            Keep editing
          </button>
          <button
            type="button"
            data-kind="danger"
            onClick={() => {
              dirty.current = false;
              setOpen(false);
            }}
            className={S.button}
          >
            Discard
          </button>
        </div>
      </div>
      <span role="status" className={S.hidden}>
        {pending ? 'Saving' : phase === 'done' ? 'Saved' : ''}
      </span>
    </div>
  );

  return (
    <Sheet
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
      side={side}
      size={size}
      title={title}
      description={description}
      footer={footer}
      onCloseRequest={mayClose}
      portal={portal}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      <div data-slot="side-sheet" data-header={header} className={S.content}>
        {tabs && tabs.length > 0 && <TabBar tabs={tabs} value={activeTab} onChange={setTab} uid={uid} />}
        <form
          ref={attach}
          id={formId}
          noValidate
          onSubmit={submit}
          onInput={(event) => measure(event.currentTarget)}
          onChange={(event) => measure(event.currentTarget)}
          className={S.form}
        >
          <button type="submit" hidden tabIndex={-1} aria-hidden="true" />
          {count > 0 ? <StepView index={index} count={count} pane={render} /> : <div data-step={0}>{render(0)}</div>}
        </form>
      </div>
    </Sheet>
  );
}
