'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, MouseEvent, ReactNode } from 'react';
import { Field } from '@/components/pixikit/field';

export type ReachFormRoute = {
  /** Name of the route, such as Sales. A topic with the same name is preselected on click. */
  title: string;
  /** One short line about what the route is for. */
  text: string;
  /** The link on the card. */
  action: { label: string; href: string };
  /** A small icon in the tile. */
  icon?: ReactNode;
};

export type ReachFormValues = {
  /** The name typed in. */
  name: string;
  /** The email typed in. */
  email: string;
  /** The company typed in, empty when left out. */
  company: string;
  /** The chosen topic. */
  topic: string;
  /** The message typed in. */
  message: string;
};

export type ReachFormLabels = {
  /** Label of the name field. */
  name: string;
  /** Label of the email field. */
  email: string;
  /** Label of the company field. */
  company: string;
  /** Marker shown beside an optional field. */
  optional: string;
  /** Label of the message field. */
  message: string;
  /** Legend of the topic chips. */
  topic: string;
  /** Text of the submit button. */
  submit: string;
  /** Text of the submit button while sending. */
  busy: string;
  /** Heading of the panel shown after sending. */
  sentHeading: string;
  /** Text of the panel shown after sending. */
  sentText: string;
  /** Button that brings the form back. */
  again: string;
  /** Error when the name is empty. */
  nameError: string;
  /** Error when the email is empty. */
  emailError: string;
  /** Error when the email is not valid. */
  emailInvalid: string;
  /** Error when the message is empty. */
  messageError: string;
  /** Error shown when sending fails. */
  failed: string;
  /** Counter text; {n} is the characters left. */
  counter: string;
};

export type ReachFormProps = {
  /** Small label above the heading. Leave empty for none. */
  eyebrow?: string;
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The contact routes, one card each. */
  routes?: ReachFormRoute[];
  /** The topic chips; one can be chosen. */
  topics?: string[];
  /** Every other visible or announced text. */
  labels?: Partial<ReachFormLabels>;
  /** The most characters the message takes. */
  maxLength?: number;
  /** Which side of the pitch the form sits on, in a wide container. */
  side?: 'left' | 'right';
  /** Called with the values when the form is valid; a promise keeps the button busy until it settles. */
  onSubmit?: (values: ReachFormValues) => void | Promise<void>;
  className?: string;
};

type FieldKey = 'name' | 'email' | 'message';
type Errors = Partial<Record<FieldKey, string>>;
type Status = 'idle' | 'busy' | 'sent';

const S = {
  root: '@container relative block w-full min-w-0 [overflow-x:clip] text-[color:var(--foreground)]',
  inner: 'mx-auto w-full max-w-6xl px-4 py-14 @[860px]:px-8 @[860px]:py-20',
  grid: 'grid items-start gap-10 @[860px]:grid-cols-2 @[860px]:gap-14',
  pitch: 'relative flex min-w-0 flex-col gap-8',
  dots: 'pointer-events-none absolute -inset-6 [background-image:radial-gradient(color-mix(in_oklab,var(--foreground)_22%,transparent)_1px,transparent_1.5px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_80%_70%_at_0%_0%,black,transparent)]',
  copy: 'relative z-[1] flex flex-col items-start gap-4',
  eyebrow:
    'inline-flex items-center rounded-full border border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--primary)_8%,transparent)] px-3 py-1 text-xs font-medium text-[color:var(--primary)]',
  title: 'm-0 text-balance text-3xl font-semibold tracking-tight @[860px]:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  routes: 'relative z-[1] m-0 flex list-none flex-col gap-3 p-0',
  route:
    'group relative flex cursor-pointer gap-4 rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] [--field:var(--background)] p-4 transition-[background-color,border-color] duration-200 hover:border-[color-mix(in_oklab,var(--primary)_40%,var(--border))] hover:bg-[color-mix(in_oklab,var(--primary)_6%,var(--card))] has-[:focus-visible]:border-[color-mix(in_oklab,var(--primary)_40%,var(--border))] has-[:focus-visible]:bg-[color-mix(in_oklab,var(--primary)_6%,var(--card))] motion-reduce:transition-none',
  ico: 'grid size-10 shrink-0 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--primary)_10%,transparent)] text-[color:var(--primary)] [&>svg]:size-5',
  body: 'flex min-w-0 flex-1 flex-col gap-1',
  rtitle: 'm-0 text-sm font-semibold',
  rtext: 'm-0 text-sm text-[color:var(--muted-foreground)]',
  link: 'mt-1 inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-[color:var(--primary)] no-underline outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2',
  arrow:
    'size-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 group-has-[:focus-visible]:translate-x-1 motion-reduce:transition-none [fill:none] [stroke:currentColor] [stroke-width:1.75] [stroke-linecap:round] [stroke-linejoin:round]',
  panel:
    'relative min-w-0 rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] [--field:var(--background)] p-5 shadow-[0_1px_2px_color-mix(in_oklab,var(--foreground)_6%,transparent),0_14px_32px_-14px_color-mix(in_oklab,var(--foreground)_16%,transparent)] @[860px]:p-7 data-[side=left]:@[860px]:order-first',
  fold: 'grid grid-rows-[0fr] transition-[grid-template-rows] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:grid-rows-[1fr] motion-reduce:transition-none',
  clip: '-m-1 min-h-0 overflow-hidden p-1',
  form: 'flex flex-col gap-5',
  legend: 'text-sm font-medium leading-5',
  group: 'flex flex-col gap-2',
  chips: 'relative flex flex-wrap gap-2',
  marker:
    'pointer-events-none absolute left-0 top-0 rounded-full bg-[var(--primary)] opacity-0 data-[ready=true]:opacity-100 data-[ready=true]:transition-[transform,width,height] data-[ready=true]:duration-300 data-[ready=true]:ease-[cubic-bezier(0.34,1.4,0.5,1)] motion-reduce:!transition-none',
  chip: 'relative z-[1] inline-flex cursor-pointer items-center rounded-full border border-solid border-[var(--border)] bg-transparent px-3.5 py-1.5 text-sm font-medium text-[color:var(--muted-foreground)] transition-colors duration-200 data-[checked=false]:hover:text-[color:var(--foreground)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ring)] has-[:focus-visible]:ring-offset-2 data-[checked=true]:border-transparent data-[checked=true]:text-[color:var(--primary-foreground)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  radio: 'absolute inset-0 m-0 size-full cursor-pointer appearance-none rounded-full opacity-0',
  area: 'flex flex-col',
  label: 'mb-1.5 text-sm font-medium leading-5',
  text: 'm-0 block min-h-28 w-full resize-none overflow-hidden rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] px-3 py-2.5 text-sm leading-5 text-[color:var(--foreground)] outline-none transition-[border-color,box-shadow] duration-200 data-[invalid=false]:focus:border-[var(--ring)] data-[invalid=false]:focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[invalid=true]:border-[var(--destructive,oklch(0.58_0.2_27))] data-[invalid=true]:focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_30%,transparent)] motion-reduce:transition-none [@media(pointer:coarse)]:text-[16px]',
  foot: 'mt-1.5 flex items-start justify-between gap-3',
  message: 'm-0 min-w-0 flex-1 text-sm leading-5 text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))]',
  count: 'ml-auto shrink-0 text-xs leading-5 tabular-nums text-[color:var(--muted-foreground)] transition-colors duration-200 data-[low=true]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] motion-reduce:transition-none',
  fail: 'm-0 rounded-lg border border-solid border-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_40%,var(--border))] bg-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_8%,transparent)] px-3 py-2 text-sm text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] empty:hidden',
  submit:
    'inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-0 bg-[var(--primary)] px-5 font-[inherit] text-sm font-medium text-[color:var(--primary-foreground)] outline-none transition-[opacity,transform] duration-200 data-[busy=false]:hover:opacity-90 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 data-[busy=true]:cursor-progress data-[busy=true]:opacity-80 motion-reduce:transition-none',
  spin: 'size-4 animate-spin [fill:none] [stroke:currentColor] [stroke-width:2] [stroke-linecap:round]',
  sent: 'flex flex-col items-center gap-3 px-2 py-8 text-center outline-none',
  badge: 'size-14 text-[color:var(--primary)] [fill:none] [stroke:currentColor] [stroke-width:1.5] [stroke-linecap:round] [stroke-linejoin:round]',
  draw: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[on=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  tick: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[on=true]:[stroke-dashoffset:0] data-[on=true]:delay-300 motion-reduce:transition-none',
  done: 'm-0 text-lg font-semibold',
  note: 'm-0 max-w-sm text-sm text-[color:var(--muted-foreground)]',
  again:
    'mt-2 inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-solid border-[var(--border)] bg-transparent px-5 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-200 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  hidden: 'sr-only',
};

const glyph = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

const DEFAULT_ROUTES: ReachFormRoute[] = [
  {
    title: 'Sales',
    text: 'Plans, pricing and demos.',
    action: { label: 'Write to sales', href: '#' },
    icon: (
      <svg {...glyph}>
        <path d="M3 20h18" />
        <path d="M6 20v-9M12 20V5M18 20v-6" />
      </svg>
    ),
  },
  {
    title: 'Support',
    text: 'Help with setup and everyday use.',
    action: { label: 'Write to support', href: '#' },
    icon: (
      <svg {...glyph}>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="3.5" />
        <path d="M6 6l3.5 3.5M18 6l-3.5 3.5M6 18l3.5-3.5M18 18l-3.5-3.5" />
      </svg>
    ),
  },
  {
    title: 'Press',
    text: 'Questions from reporters and writers.',
    action: { label: 'Write to press', href: '#' },
    icon: (
      <svg {...glyph}>
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8 9h8M8 12.5h8M8 16h4" />
      </svg>
    ),
  },
];

const DEFAULT_TOPICS = ['General', 'Sales', 'Support', 'Press'];

const DEFAULT_LABELS: ReachFormLabels = {
  name: 'Name',
  email: 'Email',
  company: 'Company',
  optional: 'Optional',
  message: 'Message',
  topic: 'What is it about?',
  submit: 'Send message',
  busy: 'Sending',
  sentHeading: 'Message sent',
  sentText: 'Thanks for writing. Someone will get back to you soon.',
  again: 'Send another',
  nameError: 'Enter your name.',
  emailError: 'Enter your email.',
  emailInvalid: 'Enter a valid email.',
  messageError: 'Write a short message.',
  failed: 'The message could not be sent. Try again.',
  counter: 'Characters left: {n}',
};

const KEYS: FieldKey[] = ['name', 'email', 'message'];
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOW = 40;

function problem(key: FieldKey, values: ReachFormValues, text: ReachFormLabels): string | undefined {
  if (key === 'name') return values.name.trim() ? undefined : text.nameError;
  if (key === 'message') return values.message.trim() ? undefined : text.messageError;
  const email = values.email.trim();
  if (!email) return text.emailError;
  return MAIL.test(email) ? undefined : text.emailInvalid;
}

function problems(values: ReachFormValues, text: ReachFormLabels): Errors {
  const found: Errors = {};
  for (const key of KEYS) found[key] = problem(key, values, text);
  return found;
}

/** A contact section: a short pitch with contact routes beside a form with topic chips, validation, a busy button and a sent panel. */
export function ReachForm({
  eyebrow = '',
  heading = 'Tell us what you need',
  lead = 'Choose a route that fits, or send a note using the form.',
  routes = DEFAULT_ROUTES,
  topics = DEFAULT_TOPICS,
  labels,
  maxLength = 600,
  side = 'right',
  onSubmit,
  className,
}: ReachFormProps) {
  const uid = useId();
  const text: ReachFormLabels = { ...DEFAULT_LABELS, ...labels };
  const empty: ReachFormValues = { name: '', email: '', company: '', topic: topics[0] ?? '', message: '' };
  const [values, setValues] = useState<ReachFormValues>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [failed, setFailed] = useState(false);

  const nameEl = useRef<HTMLInputElement>(null);
  const emailEl = useRef<HTMLInputElement>(null);
  const areaEl = useRef<HTMLTextAreaElement>(null);
  const sentEl = useRef<HTMLDivElement>(null);
  const chipsEl = useRef<HTMLDivElement>(null);
  const markerEl = useRef<HTMLSpanElement>(null);
  const chipEls = useRef<(HTMLLabelElement | null)[]>([]);
  const refocus = useRef(false);

  const left = maxLength - values.message.length;
  const topicAt = topics.indexOf(values.topic);
  const sent = status === 'sent';
  const busy = status === 'busy';

  const setField = (key: keyof ReachFormValues, value: string) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (key === 'name' || key === 'email' || key === 'message') {
      if (errors[key]) setErrors({ ...errors, [key]: problem(key, next, text) });
    }
  };

  const onBlurField = (key: FieldKey) => {
    if (tried) setErrors({ ...errors, [key]: problem(key, values, text) });
  };

  const focusField = (key: FieldKey) => {
    const target = key === 'name' ? nameEl.current : key === 'email' ? emailEl.current : areaEl.current;
    target?.focus();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status !== 'idle') return;
    const found = problems(values, text);
    setTried(true);
    setErrors(found);
    const first = KEYS.find((key) => found[key]);
    if (first) {
      focusField(first);
      return;
    }
    setFailed(false);
    setStatus('busy');
    try {
      await onSubmit?.(values);
      setStatus('sent');
    } catch {
      setFailed(true);
      setStatus('idle');
    }
  };

  const again = () => {
    refocus.current = true;
    setValues(empty);
    setErrors({});
    setTried(false);
    setFailed(false);
    setStatus('idle');
  };

  const pick = (event: MouseEvent<HTMLLIElement>, route: ReachFormRoute) => {
    const link = (event.target as Element).closest('a');
    if (link && link.getAttribute('href') === '#') event.preventDefault();
    const match = topics.find((topic) => topic.toLowerCase() === route.title.toLowerCase());
    if (match) setValues((now) => ({ ...now, topic: match }));
  };

  useEffect(() => {
    if (status === 'sent') sentEl.current?.focus({ preventScroll: true });
    else if (status === 'idle' && refocus.current) {
      refocus.current = false;
      nameEl.current?.focus({ preventScroll: true });
    }
  }, [status]);

  useLayoutEffect(() => {
    const el = areaEl.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [values.message, status]);

  useLayoutEffect(() => {
    const el = markerEl.current;
    const chip = chipEls.current[topicAt];
    if (!el || !chip) return;
    const place = () => {
      el.style.width = `${chip.offsetWidth}px`;
      el.style.height = `${chip.offsetHeight}px`;
      el.style.transform = `translate(${chip.offsetLeft}px, ${chip.offsetTop}px)`;
    };
    place();
    const frame = requestAnimationFrame(() => el.setAttribute('data-ready', 'true'));
    const observer = new ResizeObserver(place);
    if (chipsEl.current) observer.observe(chipsEl.current);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [topicAt, topics]);

  return (
    <div data-slot="contact-reach-form" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        <div className={S.grid}>
          <div className={S.pitch}>
            <span aria-hidden="true" className={S.dots} />
            {eyebrow || heading || lead ? (
              <div className={S.copy}>
                {eyebrow ? <span className={S.eyebrow}>{eyebrow}</span> : null}
                {heading ? (
                  <h2 id={`${uid}-title`} className={S.title}>
                    {heading}
                  </h2>
                ) : null}
                {lead ? <p className={S.lead}>{lead}</p> : null}
              </div>
            ) : null}
            {routes.length ? (
              <ul className={S.routes}>
                {routes.map((route) => (
                  <li key={route.title} className={S.route} onClick={(event) => pick(event, route)}>
                    {route.icon ? <span aria-hidden="true" className={S.ico}>{route.icon}</span> : null}
                    <div className={S.body}>
                      <h3 className={S.rtitle}>{route.title}</h3>
                      <p className={S.rtext}>{route.text}</p>
                      <a href={route.action.href} className={S.link}>
                        {route.action.label}
                        <svg viewBox="0 0 24 24" aria-hidden="true" className={S.arrow}>
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div data-side={side} className={S.panel}>
            <div data-open={!sent} className={S.fold}>
              <div inert={sent} className={S.clip}>
                <form noValidate aria-labelledby={heading ? `${uid}-title` : undefined} className={S.form} onSubmit={submit}>
                  {topics.length ? (
                    <div className={S.group}>
                      <span id={`${uid}-topic`} className={S.legend}>
                        {text.topic}
                      </span>
                      <div ref={chipsEl} role="radiogroup" aria-labelledby={`${uid}-topic`} className={S.chips}>
                        <span ref={markerEl} aria-hidden="true" className={S.marker} />
                        {topics.map((topic, i) => (
                          <label
                            key={topic}
                            ref={(el) => {
                              chipEls.current[i] = el;
                            }}
                            data-checked={i === topicAt}
                            className={S.chip}
                          >
                            <input
                              type="radio"
                              name={`${uid}-topic`}
                              value={topic}
                              checked={i === topicAt}
                              className={S.radio}
                              onChange={() => setField('topic', topic)}
                            />
                            {topic}
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <Field
                    ref={nameEl}
                    label={text.name}
                    name="name"
                    autoComplete="name"
                    value={values.name}
                    error={errors.name}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => setField('name', event.target.value)}
                    onBlur={() => onBlurField('name')}
                  />
                  <Field
                    ref={emailEl}
                    label={text.email}
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    error={errors.email}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => setField('email', event.target.value)}
                    onBlur={() => onBlurField('email')}
                  />
                  <Field
                    label={text.company}
                    cornerHint={text.optional}
                    name="company"
                    autoComplete="organization"
                    value={values.company}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => setField('company', event.target.value)}
                  />
                  <div className={S.area}>
                    <label htmlFor={`${uid}-message`} className={S.label}>
                      {text.message}
                    </label>
                    <textarea
                      ref={areaEl}
                      id={`${uid}-message`}
                      name="message"
                      rows={4}
                      maxLength={maxLength}
                      value={values.message}
                      data-invalid={!!errors.message}
                      aria-invalid={errors.message ? true : undefined}
                      aria-describedby={errors.message ? `${uid}-message-error` : undefined}
                      className={S.text}
                      onChange={(event) => setField('message', event.target.value)}
                      onBlur={() => onBlurField('message')}
                    />
                    <div className={S.foot}>
                      <p id={`${uid}-message-error`} className={S.message}>
                        {errors.message}
                      </p>
                      <span data-low={left < LOW} className={S.count}>
                        {text.counter.replace('{n}', String(left))}
                      </span>
                    </div>
                  </div>
                  <p role="alert" className={S.fail}>
                    {failed ? text.failed : null}
                  </p>
                  <button type="submit" data-busy={busy} aria-disabled={busy} className={S.submit}>
                    {busy ? (
                      <svg viewBox="0 0 24 24" aria-hidden="true" className={S.spin}>
                        <path d="M12 3a9 9 0 1 0 9 9" />
                      </svg>
                    ) : null}
                    {busy ? text.busy : text.submit}
                  </button>
                  <span aria-live="polite" className={S.hidden}>
                    {busy ? text.busy : ''}
                  </span>
                </form>
              </div>
            </div>
            <div data-open={sent} className={S.fold}>
              <div inert={!sent} className={S.clip}>
                <div ref={sentEl} tabIndex={-1} className={S.sent}>
                  <svg viewBox="0 0 48 48" aria-hidden="true" className={S.badge}>
                    <circle cx="24" cy="24" r="21" pathLength={1} data-on={sent} className={S.draw} />
                    <path d="M15 24.5l6.5 6.5L33 18" pathLength={1} data-on={sent} className={S.tick} />
                  </svg>
                  <h3 className={S.done}>{text.sentHeading}</h3>
                  <p className={S.note}>{text.sentText}</p>
                  <button type="button" className={S.again} onClick={again}>
                    {text.again}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
