'use client';

import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Sheet } from '@/components/pixikit/sheet';
import { calm, tabbables, useControlledOpen } from '@/lib/pixikit/layer';
import './side-sheet.css';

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
  root: 'pk-side-sheet',
  content: 'pk-side-sheet__content',
  tabs: 'pk-side-sheet__tabs',
  tab: 'pk-side-sheet__tab',
  marker: 'pk-side-sheet__marker',
  panel: 'pk-side-sheet__panel',
  view: 'pk-side-sheet__view',
  track: 'pk-side-sheet__track',
  pane: 'pk-side-sheet__pane',
  form: 'pk-side-sheet__form',
  footer: 'pk-side-sheet__footer',
  bar: 'pk-side-sheet__bar',
  fill: 'pk-side-sheet__fill',
  error: 'pk-side-sheet__error',
  swap: 'pk-side-sheet__swap',
  row: 'pk-side-sheet__row',
  count: 'pk-side-sheet__count',
  ask: 'pk-side-sheet__ask',
  button: 'pk-side-sheet__button',
  slot: 'pk-side-sheet__slot',
  spinner: 'pk-side-sheet__spinner',
  glyph: 'pk-side-sheet__glyph',
  hidden: 'pk-side-sheet__hidden',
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
