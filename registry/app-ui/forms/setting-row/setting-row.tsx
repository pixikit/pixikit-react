'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export type SettingRowProps = {
  /** The name of the setting. */
  title: string;
  /** A line that explains what the setting does. */
  description?: string;
  /** What the row holds at its end: a switch, a button, a link, a small field or your own content. */
  control?: 'switch' | 'button' | 'link' | 'input' | 'custom';
  /** The control itself, when `control` is `custom`. */
  children?: ReactNode;
  /** The switch state, when you hold it. Update it in the handler, or once the promise settles. */
  checked?: boolean;
  /** The switch state at first, when the row holds it. */
  defaultChecked?: boolean;
  /** Called with the next switch state. A promise puts the row in a pending state and a rejection rolls the change back. */
  onCheckedChange?: (next: boolean) => void | Promise<void>;
  /** The text of the button or link. */
  actionLabel?: string;
  /** Called when the button or link is used. A promise shows a spinner, a rejection shows the error line. */
  onAction?: () => void | Promise<void>;
  /** The saved text of the field, when you hold it. */
  value?: string;
  /** The text of the field at first. */
  defaultValue?: string;
  /** Called with the text when the field is submitted. */
  onSubmit?: (value: string) => void | Promise<void>;
  /** The name of the field for screen readers. Default: the title. */
  inputLabel?: string;
  /** Hint shown in the empty field. */
  placeholder?: string;
  /** The text of the field's submit button. */
  submitLabel?: string;
  /** `danger` is for destructive settings: the button turns red. */
  tone?: 'default' | 'danger';
  /** When set, the button first asks "Are you sure?" with this text on the Confirm button. */
  confirm?: string;
  /** After a switch change a short "Saved. Undo" note appears. */
  undoable?: boolean;
  /** A well under the text, such as the current plan or card. */
  detail?: ReactNode;
  /** `auto` puts the control at the end on wide rows and under the text on narrow ones. */
  layout?: 'auto' | 'stacked' | 'inline';
  /** `plain` has no box, `card` is a bordered card, `well` is a tinted panel. */
  surface?: 'plain' | 'card' | 'well';
  /** Turns the control off. */
  disabled?: boolean;
  className?: string;
};

const S = {
  root: 'relative flex min-w-0 flex-col text-sm [--pk-sr-danger:var(--destructive,oklch(0.58_0.2_27))] [--pk-sr-success:var(--success,oklch(0.6_0.15_155))] data-[surface=plain]:py-3 data-[surface=card]:rounded-xl data-[surface=card]:border data-[surface=card]:border-solid data-[surface=card]:border-[var(--border)] data-[surface=card]:bg-[var(--card)] data-[surface=card]:[--field:var(--background)] data-[surface=card]:p-4 data-[surface=well]:rounded-xl data-[surface=well]:bg-[color-mix(in_oklab,var(--muted)_60%,transparent)] data-[surface=well]:p-4',
  main: 'flex min-w-0 data-[layout=inline]:flex-row data-[layout=inline]:items-center data-[layout=inline]:justify-between data-[layout=inline]:gap-4 data-[layout=stacked]:flex-col data-[layout=stacked]:items-stretch data-[layout=stacked]:gap-3',
  text: 'flex min-w-0 flex-1 flex-col gap-0.5',
  head: 'flex min-w-0 items-center gap-2',
  title: 'text-sm font-medium leading-5 text-[color:var(--foreground)] data-[toggle=true]:cursor-pointer data-[toggle=true]:select-none',
  check: 'size-4 shrink-0 text-[color:color-mix(in_oklab,var(--pk-sr-success)_75%,var(--foreground))] opacity-0 transition-opacity duration-500 data-[show=true]:opacity-100 motion-reduce:transition-none',
  path: '[stroke-dasharray:14] [stroke-dashoffset:14] transition-[stroke-dashoffset] duration-300 data-[show=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  description: 'm-0 text-sm leading-5 text-[color:var(--muted-foreground)]',
  control: 'flex min-w-0 shrink-0 items-center gap-2 data-[layout=stacked]:w-full data-[layout=stacked]:shrink',
  switch: 'relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border-0 bg-[color-mix(in_oklab,var(--foreground)_20%,var(--background))] p-0 transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50 data-[checked=true]:bg-[var(--primary)] motion-reduce:transition-none [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-x-0.5 [@media(pointer:coarse)]:after:-inset-y-2.5 [@media(pointer:coarse)]:after:content-[""]',
  thumb: 'absolute left-0.5 top-0.5 inline-flex size-5 items-center justify-center rounded-full bg-[var(--background)] text-[color:var(--muted-foreground)] shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] data-[checked=true]:translate-x-4 motion-reduce:transition-none',
  spinner: 'size-3 animate-spin motion-reduce:animate-none',
  button: 'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3 text-sm font-medium text-[color:var(--foreground)] transition-[background-color,border-color,transform] duration-150 hover:bg-[var(--muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[var(--background)] disabled:active:scale-100 data-[tone=danger]:border-[color-mix(in_oklab,var(--pk-sr-danger)_45%,var(--border))] data-[tone=danger]:data-[solid=false]:text-[color:color-mix(in_oklab,var(--pk-sr-danger)_80%,var(--foreground))] data-[tone=danger]:data-[solid=false]:hover:bg-[color-mix(in_oklab,var(--pk-sr-danger)_10%,transparent)] data-[solid=true]:border-[var(--pk-sr-danger)] data-[solid=true]:bg-[var(--pk-sr-danger)] data-[solid=true]:text-[color:var(--destructive-foreground,oklch(0.985_0_0))] data-[solid=true]:hover:bg-[color-mix(in_oklab,var(--pk-sr-danger)_88%,black)] motion-reduce:transition-none motion-reduce:active:scale-100 [@media(pointer:coarse)]:min-h-11',
  link: 'inline-flex cursor-pointer items-center gap-1.5 rounded-sm border-0 bg-transparent p-0 text-sm font-medium text-[color:var(--foreground)] underline decoration-[color-mix(in_oklab,currentColor_40%,transparent)] underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50 data-[tone=danger]:text-[color:color-mix(in_oklab,var(--pk-sr-danger)_80%,var(--foreground))] [@media(pointer:coarse)]:min-h-11 min-h-6',
  confirm: 'inline-flex flex-wrap items-center gap-2',
  ask: 'text-sm font-medium text-[color:var(--foreground)]',
  field: 'flex min-w-0 items-center gap-2 data-[layout=inline]:w-[min(20rem,100%)] data-[layout=stacked]:w-full',
  input: 'h-9 min-w-0 flex-1 rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] px-3 text-sm text-[color:var(--foreground)] placeholder:text-[color:var(--muted-foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50 [@media(pointer:coarse)]:min-h-11',
  detail: 'mt-3 min-w-0 rounded-lg border border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))] px-3 py-2.5 text-sm text-[color:var(--foreground)]',
  extra: 'grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:grid-rows-[1fr] data-[open=true]:opacity-100 motion-reduce:transition-none',
  inner: 'min-h-0 overflow-hidden',
  message: 'flex items-center gap-2 pt-3 text-sm text-[color:var(--muted-foreground)] data-[tone=error]:text-[color:color-mix(in_oklab,var(--pk-sr-danger)_80%,var(--foreground))]',
  retry: 'cursor-pointer rounded-sm border-0 bg-transparent p-0 text-sm font-medium text-[color:var(--foreground)] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] [@media(pointer:coarse)]:min-h-11 min-h-6',
  hidden: 'sr-only',
};

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  !!value && typeof (value as PromiseLike<unknown>).then === 'function';

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={S.spinner}>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** One setting with its explanation and its control: a switch, a button, a link or a small field, with pending, error, confirm and undo built in. */
export function SettingRow({
  title,
  description,
  control = 'switch',
  children,
  checked,
  defaultChecked = false,
  onCheckedChange,
  actionLabel = 'Change',
  onAction,
  value,
  defaultValue = '',
  onSubmit,
  inputLabel,
  placeholder,
  submitLabel = 'Save',
  tone = 'default',
  confirm,
  undoable = false,
  detail,
  layout = 'auto',
  surface = 'plain',
  disabled = false,
  className,
}: SettingRowProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-description`;
  const root = useRef<HTMLDivElement>(null);
  const timers = useRef<{ flash?: number; undo?: number }>({});
  const actionRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);
  const [innerChecked, setInnerChecked] = useState(defaultChecked);
  const [shown, setShown] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [flash, setFlash] = useState(false);
  const [undo, setUndo] = useState<boolean | null>(null);
  const [asking, setAsking] = useState(false);
  const [live, setLive] = useState('');
  const [wide, setWide] = useState(false);
  const [text, setText] = useState(value ?? defaultValue);
  const [base, setBase] = useState(value ?? defaultValue);
  const [seen, setSeen] = useState(value);
  const retry = useRef<() => void>(() => {});

  if (value !== seen) {
    setSeen(value);
    if (value !== undefined) {
      setText(value);
      setBase(value);
    }
  }

  const on = shown ?? checked ?? innerChecked;
  const placed = layout === 'auto' ? (wide ? 'inline' : 'stacked') : layout;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= 480));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const t = timers.current;
    return () => {
      window.clearTimeout(t.flash);
      window.clearTimeout(t.undo);
    };
  }, []);

  useEffect(() => {
    if (asking) cancelRef.current?.focus();
    else if (wasAsking.current) actionRef.current?.focus();
    wasAsking.current = asking;
  }, [asking]);

  const attempt = async (job: () => void | Promise<void>, onFail: () => void, again: () => void) => {
    window.clearTimeout(timers.current.flash);
    setFailed(false);
    setFlash(false);
    try {
      const result = job();
      if (isThenable(result)) {
        setPending(true);
        setLive(`Saving ${title}`);
        await result;
      }
    } catch {
      onFail();
      retry.current = again;
      setPending(false);
      setFailed(true);
      setLive(`${title} could not be saved`);
      return false;
    }
    setPending(false);
    setFlash(true);
    setLive(`${title} saved`);
    timers.current.flash = window.setTimeout(() => setFlash(false), 1600);
    return true;
  };

  const flip = async (next: boolean, isUndo = false) => {
    const before = on;
    window.clearTimeout(timers.current.undo);
    setUndo(null);
    setShown(next);
    const ok = await attempt(
      () => onCheckedChange?.(next),
      () => setShown(null),
      () => void flip(next, isUndo),
    );
    if (!ok) return;
    if (checked === undefined) setInnerChecked(next);
    setShown(null);
    if (undoable && !isUndo) {
      setUndo(before);
      timers.current.undo = window.setTimeout(() => setUndo(null), 5000);
    }
  };

  const fire = async () => {
    setAsking(false);
    await attempt(() => onAction?.(), () => {}, () => void fire());
  };

  const send = async () => {
    const sent = text;
    const ok = await attempt(() => onSubmit?.(sent), () => {}, () => void send());
    if (ok) setBase(sent);
  };

  const press = () => {
    if (confirm && !asking) setAsking(true);
    else void fire();
  };

  const busy = pending;
  const off = disabled;
  const describedBy = description ? descId : undefined;
  const danger = tone === 'danger';

  let control_: ReactNode = null;
  if (control === 'switch') {
    control_ = (
      <button
        type="button"
        id={`${uid}-switch`}
        role="switch"
        aria-checked={on}
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        aria-busy={busy}
        disabled={off || busy}
        data-checked={on}
        onClick={() => void flip(!on)}
        className={S.switch}
      >
        <span aria-hidden="true" data-checked={on} className={S.thumb}>
          {busy && <Spinner />}
        </span>
      </button>
    );
  } else if (control === 'button' || control === 'link') {
    const cls = control === 'button' ? S.button : S.link;
    control_ = asking ? (
      <span className={S.confirm} onKeyDown={(event) => event.key === 'Escape' && setAsking(false)}>
        <span className={S.ask}>Are you sure?</span>
        <button type="button" data-tone={tone} data-solid={danger} disabled={off} onClick={() => void fire()} className={S.button}>
          {confirm}
        </button>
        <button ref={cancelRef} type="button" onClick={() => setAsking(false)} className={S.button}>
          Cancel
        </button>
      </span>
    ) : (
      <button
        ref={actionRef}
        type="button"
        data-tone={tone}
        aria-describedby={describedBy}
        aria-busy={busy}
        disabled={off || busy}
        onClick={press}
        className={cls}
      >
        {busy && <Spinner />}
        {actionLabel}
      </button>
    );
  } else if (control === 'input') {
    control_ = (
      <form
        data-layout={placed}
        className={S.field}
        onSubmit={(event) => {
          event.preventDefault();
          if (text !== base && !busy) void send();
        }}
      >
        <input
          type="text"
          value={text}
          placeholder={placeholder}
          aria-label={inputLabel ?? title}
          aria-describedby={describedBy}
          aria-invalid={failed || undefined}
          disabled={off || busy}
          onChange={(event) => setText(event.target.value)}
          className={S.input}
        />
        <button type="submit" disabled={off || busy || text === base} aria-busy={busy} className={S.button}>
          {busy && <Spinner />}
          {submitLabel}
        </button>
      </form>
    );
  } else {
    control_ = children;
  }

  return (
    <div
      ref={root}
      data-slot="setting-row"
      data-surface={surface}
      data-tone={tone}
      data-disabled={off}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      <div data-layout={placed} className={S.main}>
        <div className={S.text}>
          <div className={S.head}>
            {control === 'switch' ? (
              <label id={titleId} htmlFor={`${uid}-switch`} data-toggle={!off && !busy} className={S.title}>
                {title}
              </label>
            ) : (
              <span id={titleId} className={S.title}>
                {title}
              </span>
            )}
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" data-show={flash} className={S.check}>
              <path
                d="M3.5 8.5 6.5 11.5 12.5 4.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                data-show={flash}
                className={S.path}
              />
            </svg>
          </div>
          {description && (
            <p id={descId} className={S.description}>
              {description}
            </p>
          )}
        </div>
        <div data-layout={placed} className={S.control}>
          {control_}
        </div>
      </div>
      {detail && <div className={S.detail}>{detail}</div>}
      <div data-open={failed} className={S.extra}>
        <div className={S.inner} inert={!failed}>
          <div data-tone="error" className={S.message}>
            <span>Could not save.</span>
            <button type="button" onClick={() => retry.current()} className={S.retry}>
              Retry
            </button>
          </div>
        </div>
      </div>
      <div data-open={undo !== null} className={S.extra}>
        <div className={S.inner} inert={undo === null}>
          <div className={S.message}>
            <span>Saved.</span>
            <button type="button" onClick={() => undo !== null && void flip(undo, true)} className={S.retry}>
              Undo
            </button>
          </div>
        </div>
      </div>
      <span role="status" aria-live="polite" className={S.hidden}>
        {live}
      </span>
    </div>
  );
}
