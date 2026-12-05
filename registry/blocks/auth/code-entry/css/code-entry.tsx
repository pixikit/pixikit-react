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
import './code-entry.css';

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
  root: 'pk-auth-code-entry',
  inner: 'pk-auth-code-entry__inner',
  card: 'pk-auth-code-entry__card',
  head: 'pk-auth-code-entry__head',
  title: 'pk-auth-code-entry__title',
  text: 'pk-auth-code-entry__text',
  form: 'pk-auth-code-entry__form',
  row: 'pk-auth-code-entry__row',
  cell: 'pk-auth-code-entry__cell',
  box: 'pk-auth-code-entry__box',
  caret: 'pk-auth-code-entry__caret',
  dash: 'pk-auth-code-entry__dash',
  message: 'pk-auth-code-entry__message',
  error: 'pk-auth-code-entry__error',
  success: 'pk-auth-code-entry__success',
  tick: 'pk-auth-code-entry__tick',
  submit: 'pk-auth-code-entry__submit',
  spinner: 'pk-auth-code-entry__spinner',
  foot: 'pk-auth-code-entry__foot',
  resend: 'pk-auth-code-entry__resend',
  ring: 'pk-auth-code-entry__ring',
  track: 'pk-auth-code-entry__track',
  bar: 'pk-auth-code-entry__bar',
  back: 'pk-auth-code-entry__back',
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

  const boxEls = useRef<(HTMLInputElement | null)[]>([]);
  const cellEls = useRef<(HTMLDivElement | null)[]>([]);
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

  const place = (start: number, value: string) => {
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
        cellEls.current[i]?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], {
          duration: 220,
          easing: SPRING,
        });
      }
    }
    boxEls.current[Math.min(at, count - 1)]?.focus();
    if (autoSubmit && next.every(Boolean)) void verify(next.join(''));
  };

  const onChange = (index: number, raw: string) => {
    if (locked) return;
    let value = clean(raw, kind);
    if (value.length === 2 && cells[index] && value[0] === cells[index]) value = value[1];
    if (!value) {
      const next = cells.slice();
      next[index] = '';
      setChars(next);
      return;
    }
    place(index, value);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      boxEls.current[Math.max(0, index - 1)]?.focus();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      boxEls.current[Math.min(count - 1, index + 1)]?.focus();
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      if (locked) return;
      const next = cells.slice();
      if (next[index] || event.key === 'Delete' || index === 0) {
        next[index] = '';
      } else {
        next[index - 1] = '';
        boxEls.current[index - 1]?.focus();
      }
      setChars(next);
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>, index: number) => {
    event.preventDefault();
    if (locked) return;
    const value = clean(event.clipboardData.getData('text'), kind);
    if (!value) return;
    place(value.length >= count ? 0 : index, value.slice(0, count));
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
    boxEls.current[0]?.focus();
    const row = rowEl.current;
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
    const anims = cellEls.current.map((el, i) =>
      el?.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 900, delay: i * 90, iterations: Infinity, easing: 'ease-in-out' }),
    );
    return () => anims.forEach((anim) => anim?.cancel());
  }, [status, calm, count]);

  const waiting = left > 0;
  const boxes = cells.map((char, i) => {
    const active = focus === i && status === 'idle';
    return (
      <Fragment key={i}>
        {group > 0 && i > 0 && i % group === 0 ? <span aria-hidden="true" className={S.dash} /> : null}
        <div
          ref={(el) => {
            cellEls.current[i] = el;
          }}
          className={S.cell}
        >
          <input
            ref={(el) => {
              boxEls.current[i] = el;
            }}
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
            onChange={(event) => onChange(i, event.target.value)}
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
