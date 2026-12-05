'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, MouseEvent, ReactNode } from 'react';
import { Field } from '@/components/pixikit/field';
import './reach-form.css';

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
  root: 'pk-contact-reach-form',
  inner: 'pk-contact-reach-form__inner',
  grid: 'pk-contact-reach-form__grid',
  pitch: 'pk-contact-reach-form__pitch',
  dots: 'pk-contact-reach-form__dots',
  copy: 'pk-contact-reach-form__copy',
  eyebrow: 'pk-contact-reach-form__eyebrow',
  title: 'pk-contact-reach-form__title',
  lead: 'pk-contact-reach-form__lead',
  routes: 'pk-contact-reach-form__routes',
  route: 'pk-contact-reach-form__route',
  ico: 'pk-contact-reach-form__ico',
  body: 'pk-contact-reach-form__body',
  rtitle: 'pk-contact-reach-form__rtitle',
  rtext: 'pk-contact-reach-form__rtext',
  link: 'pk-contact-reach-form__link',
  arrow: 'pk-contact-reach-form__arrow',
  panel: 'pk-contact-reach-form__panel',
  fold: 'pk-contact-reach-form__fold',
  clip: 'pk-contact-reach-form__clip',
  form: 'pk-contact-reach-form__form',
  legend: 'pk-contact-reach-form__legend',
  group: 'pk-contact-reach-form__group',
  chips: 'pk-contact-reach-form__chips',
  marker: 'pk-contact-reach-form__marker',
  chip: 'pk-contact-reach-form__chip',
  radio: 'pk-contact-reach-form__radio',
  area: 'pk-contact-reach-form__area',
  label: 'pk-contact-reach-form__label',
  text: 'pk-contact-reach-form__text',
  foot: 'pk-contact-reach-form__foot',
  message: 'pk-contact-reach-form__message',
  count: 'pk-contact-reach-form__count',
  fail: 'pk-contact-reach-form__fail',
  submit: 'pk-contact-reach-form__submit',
  spin: 'pk-contact-reach-form__spin',
  sent: 'pk-contact-reach-form__sent',
  badge: 'pk-contact-reach-form__badge',
  draw: 'pk-contact-reach-form__draw',
  tick: 'pk-contact-reach-form__tick',
  done: 'pk-contact-reach-form__done',
  note: 'pk-contact-reach-form__note',
  again: 'pk-contact-reach-form__again',
  hidden: 'pk-contact-reach-form__hidden',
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
  eyebrow = 'Contact',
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
