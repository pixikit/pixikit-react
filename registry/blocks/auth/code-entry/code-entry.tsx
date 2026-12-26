'use client';

import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';

export type CodeEntryLabels = {
  /** Hidden label of each box; `{i}` is its place and `{n}` the length. */
  character: string;
};

export type CodeEntryProps = {
  /** The heading of the card. */
  heading?: string;
  /** The line under the heading. */
  text?: string;
  /** How many characters the code has. */
  length?: number;
  /** Boxes per visual group, with a small dash between groups; 0 for no grouping. */
  group?: number;
  /** Whether the code is made of digits or letters. */
  kind?: 'digits' | 'letters';
  /** The label of the submit button. */
  submitLabel?: string;
  /** The label of the resend button. */
  resendLabel?: string;
  /** Seconds before a new code can be asked for. */
  resendWait?: number;
  /** The resend label while counting; `{s}` is the seconds left. */
  waitLabel?: string;
  /** The text shown when the code did not match. */
  errorText?: string;
  /** The text shown when the code matched. */
  successText?: string;
  /** A link under the card; null hides it. */
  backLink?: { label: string; href: string } | null;
  /** Submit as soon as the last box is filled. */
  autoSubmit?: boolean;
  /** Every other announced string. */
  labels?: Partial<CodeEntryLabels>;
  /** Called with the code; false or a rejection shows the error, anything else shows success. */
  onComplete?: (code: string) => boolean | void | Promise<boolean | void>;
  /** Called when the resend button is pressed. */
  onResend?: () => void;
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)] [overflow-x:clip]',
  inner: 'mx-auto flex w-full max-w-md px-4 py-10',
  card: 'grid w-full gap-6 rounded-2xl border border-solid border-[var(--border)] bg-[var(--card)] [--field:var(--background)] p-6 @[420px]:p-8',
  head: 'grid gap-1.5 text-center',
  title: 'm-0 text-xl font-semibold leading-7 tracking-tight',
  text: 'm-0 text-sm leading-5 text-[color:var(--muted-foreground)]',
  form: 'grid gap-5',
  row: 'flex items-center justify-center gap-1.5',
  cell: 'relative h-12 min-w-0 max-w-12 flex-1',
  box: 'size-full min-w-0 rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] p-0 text-center font-[inherit] text-lg font-semibold tabular-nums text-[color:var(--foreground)] caret-transparent outline-none transition-[border-color,box-shadow,background-color,color] duration-200 data-[active=true]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[active=true]:data-[status=idle]:border-[var(--ring)] data-[status=error]:border-[var(--destructive,oklch(0.58_0.2_27))] data-[status=error]:bg-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_8%,var(--background))] data-[status=error]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] data-[status=success]:border-[var(--success,oklch(0.6_0.15_155))] data-[status=success]:bg-[color-mix(in_oklab,var(--success,oklch(0.6_0.15_155))_12%,var(--background))] data-[status=success]:text-[color:color-mix(in_oklab,var(--success,oklch(0.6_0.15_155))_75%,var(--foreground))] motion-reduce:transition-none motion-reduce:data-[status=busy]:opacity-70',
  caret: 'pointer-events-none absolute left-1/2 top-1/2 h-5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--foreground)]',
  dash: 'h-0.5 w-2 shrink-0 rounded-full bg-[var(--border)]',
  message: 'flex min-h-5 items-center justify-center text-sm leading-5',
  error: 'm-0 text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))]',
  success: 'm-0 inline-flex items-center gap-2 text-[color:color-mix(in_oklab,var(--success,oklch(0.6_0.15_155))_75%,var(--foreground))]',
  tick: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[in=true]:[stroke-dashoffset:0] motion-reduce:!transition-none motion-reduce:![stroke-dashoffset:0]',
  submit:
    'inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-solid border-[var(--primary)] bg-[var(--primary)] px-4 font-[inherit] text-sm font-medium text-[color:var(--primary-foreground)] outline-none transition-opacity duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  spinner: 'size-4 animate-spin motion-reduce:animate-none',
  foot: 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2',
  resend:
    'inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed disabled:text-[color:var(--muted-foreground)] disabled:hover:bg-transparent motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  ring: 'size-4 -rotate-90 [fill:none] [stroke-width:2]',
  track: '[stroke:var(--border)]',
  bar: '[stroke:var(--primary)] [stroke-dasharray:1] transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none',
  back: 'rounded-sm text-sm leading-5 text-[color:var(--muted-foreground)] underline-offset-2 outline-none hover:text-[color:var(--foreground)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
};

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SPRING = 'cubic-bezier(0.34, 1.4, 0.5, 1)';
const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const DEFAULT_LABELS: CodeEntryLabels = { character: 'Character {i} of {n}' };

type Status = 'idle' | 'busy' | 'error' | 'success';

const clean = (text: string, kind: 'digits' | 'letters') =>
  kind === 'digits' ? text.replace(/\D/g, '') : text.replace(/[^a-zA-Z]/g, '').toUpperCase();

const boxesOf = (from: HTMLInputElement) =>
  Array.from(from.parentElement?.parentElement?.querySelectorAll('input') ?? []);

function Caret() {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node || window.matchMedia(QUERY).matches) return;
    const anim = node.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], {
      duration: 1060,
      iterations: Infinity,
    });
    return () => anim.cancel();
  }, []);
  return <span ref={el} aria-hidden="true" className={S.caret} />;
}

function Tick() {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setArmed(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
      <path pathLength={1} data-in={armed} className={S.tick} d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** A verification card with one box per character: typing, deleting, arrows and paste move between boxes, and the card shows busy, error and success states. */
export function CodeEntry({
  heading = 'Check your inbox',
  text = 'Enter the 6 digit code we sent you.',
  length = 6,
  group = 3,
  kind = 'digits',
  submitLabel = 'Verify',
  resendLabel = 'Send a new code',
  resendWait = 30,
  waitLabel = 'New code in {s}s',
  errorText = 'That code did not match',
  successText = 'Verified',
  backLink = { label: 'Use another way', href: '#' },
  autoSubmit = true,
  labels,
  onComplete,
  onResend,
  className,
}: CodeEntryProps) {
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const uid = useId();
  const t = { ...DEFAULT_LABELS, ...labels };
  const count = Math.max(1, length);

  const [chars, setChars] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [focus, setFocus] = useState<number | null>(null);
  const [left, setLeft] = useState(resendWait);
  const cells = Array.from({ length: count }, (_, i) => chars[i] ?? '');
  const complete = cells.every(Boolean);
  const locked = status === 'busy' || status === 'success';

  const rowEl = useRef<HTMLDivElement>(null);

  const verify = async (code: string) => {
    setStatus('busy');
    let ok = true;
    try {
      ok = (await onComplete?.(code)) !== false;
    } catch {
      ok = false;
    }
    if (ok) {
      setStatus('success');
    } else {
      setChars([]);
      setStatus('error');
    }
  };

  const place = (from: HTMLInputElement, start: number, value: string) => {
    const boxes = boxesOf(from);
    const next = cells.slice();
    let at = start;
    for (const ch of value) {
      if (at >= count) break;
      next[at] = ch;
      at += 1;
    }
    setChars(next);
    if (status === 'error') setStatus('idle');
    if (!calm) {
      for (let i = start; i < at; i += 1) {
        boxes[i]?.parentElement?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], {
          duration: 220,
          easing: SPRING,
        });
      }
    }
    boxes[Math.min(at, count - 1)]?.focus();
    if (autoSubmit && next.every(Boolean)) void verify(next.join(''));
  };

  const onChange = (from: HTMLInputElement, index: number, raw: string) => {
    if (locked) return;
    let value = clean(raw, kind);
    if (value.length === 2 && cells[index] && value[0] === cells[index]) value = value[1];
    if (!value) {
      const next = cells.slice();
      next[index] = '';
      setChars(next);
      return;
    }
    place(from, index, value);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    const boxes = boxesOf(event.currentTarget);
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      boxes[Math.max(0, index - 1)]?.focus();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      boxes[Math.min(count - 1, index + 1)]?.focus();
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      if (locked) return;
      const next = cells.slice();
      if (next[index] || event.key === 'Delete' || index === 0) {
        next[index] = '';
      } else {
        next[index - 1] = '';
        boxes[index - 1]?.focus();
      }
      setChars(next);
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>, index: number) => {
    event.preventDefault();
    if (locked) return;
    const value = clean(event.clipboardData.getData('text'), kind);
    if (!value) return;
    place(event.currentTarget, value.length >= count ? 0 : index, value.slice(0, count));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (complete && !locked) void verify(cells.join(''));
  };

  const resend = () => {
    onResend?.();
    setLeft(resendWait);
  };

  useEffect(() => {
    if (left <= 0) return;
    const id = window.setTimeout(() => setLeft((prev) => prev - 1), 1000);
    return () => window.clearTimeout(id);
  }, [left]);

  useEffect(() => {
    if (status !== 'error') return;
    const row = rowEl.current;
    row?.querySelector('input')?.focus();
    if (!row || calm) return;
    row.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-7px)' },
        { transform: 'translateX(6px)' },
        { transform: 'translateX(-4px)' },
        { transform: 'translateX(2px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 420, easing: EASE },
    );
  }, [status, calm]);

  useEffect(() => {
    if (status !== 'busy' || calm) return;
    const anims = Array.from(rowEl.current?.querySelectorAll('input') ?? []).map((el, i) =>
      el.parentElement?.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 900, delay: i * 90, iterations: Infinity, easing: 'ease-in-out' }),
    );
    return () => anims.forEach((anim) => anim?.cancel());
  }, [status, calm, count]);

  const waiting = left > 0;
  const boxes = cells.map((char, i) => {
    const active = focus === i && status === 'idle';
    return (
      <Fragment key={i}>
        {group > 0 && i > 0 && i % group === 0 ? <span aria-hidden="true" className={S.dash} /> : null}
        <div className={S.cell}>
          <input
            type="text"
            inputMode={kind === 'digits' ? 'numeric' : 'text'}
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            autoCapitalize={kind === 'letters' ? 'characters' : 'off'}
            spellCheck={false}
            value={char}
            readOnly={locked}
            aria-label={t.character.replace('{i}', String(i + 1)).replace('{n}', String(count))}
            aria-invalid={status === 'error' ? true : undefined}
            data-active={active}
            data-status={status}
            className={S.box}
            onChange={(event) => onChange(event.currentTarget, i, event.target.value)}
            onKeyDown={(event) => onKeyDown(event, i)}
            onPaste={(event) => onPaste(event, i)}
            onFocus={(event) => {
              setFocus(i);
              event.target.select();
            }}
            onBlur={() => setFocus((prev) => (prev === i ? null : prev))}
          />
          {active && !char ? <Caret /> : null}
        </div>
      </Fragment>
    );
  });

  return (
    <div data-slot="auth-code-entry" data-status={status} className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        <div className={S.card}>
          <div className={S.head}>
            <h2 id={`${uid}-title`} className={S.title}>
              {heading}
            </h2>
            <p id={`${uid}-text`} className={S.text}>
              {text}
            </p>
          </div>
          <form noValidate className={S.form} onSubmit={submit}>
            <div
              ref={rowEl}
              role="group"
              aria-labelledby={`${uid}-title`}
              aria-describedby={status === 'error' ? `${uid}-error` : `${uid}-text`}
              className={S.row}
            >
              {boxes}
            </div>
            <div className={S.message}>
              {status === 'error' ? (
                <p id={`${uid}-error`} role="alert" className={S.error}>
                  {errorText}
                </p>
              ) : null}
              {status === 'success' ? (
                <p role="status" className={S.success}>
                  <Tick />
                  {successText}
                </p>
              ) : null}
            </div>
            <button type="submit" disabled={locked || !complete} aria-busy={status === 'busy' || undefined} className={S.submit}>
              {status === 'busy' ? (
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={S.spinner}>
                  <path d="M8 2a6 6 0 016 6" />
                </svg>
              ) : null}
              {submitLabel}
            </button>
          </form>
          <div className={S.foot}>
            <button type="button" disabled={waiting} className={S.resend} onClick={resend}>
              {waiting ? (
                <svg aria-hidden="true" viewBox="0 0 16 16" className={S.ring}>
                  <circle cx="8" cy="8" r="6" className={S.track} />
                  <circle
                    cx="8"
                    cy="8"
                    r="6"
                    pathLength={1}
                    className={S.bar}
                    style={{ strokeDashoffset: resendWait > 0 ? 1 - left / resendWait : 1 }}
                  />
                </svg>
              ) : null}
              {waiting ? waitLabel.replace('{s}', String(left)) : resendLabel}
            </button>
            {backLink ? (
              <a href={backLink.href} className={S.back}>
                {backLink.label}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
