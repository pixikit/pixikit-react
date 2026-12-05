'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type FocusEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import './showcase-sign-in.css';

export type ShowcaseSignInMode = 'sign-in' | 'sign-up';

export type ShowcaseSignInProvider = {
  label: string;
  /** A small icon drawn in `currentColor`. */
  icon?: ReactNode;
  /** Called when the button is pressed. */
  onSelect?: () => void;
};

export type ShowcaseSignInSlide = {
  quote: string;
  name: string;
  role: string;
};

export type ShowcaseSignInValues = {
  mode: ShowcaseSignInMode;
  email: string;
  password: string;
  name?: string;
  remember: boolean;
};

export type ShowcaseSignInLabels = {
  email: string;
  name: string;
  password: string;
  signInSubmit: string;
  signUpSubmit: string;
  busy: string;
  toSignUpPrompt: string;
  toSignUpAction: string;
  toSignInPrompt: string;
  toSignInAction: string;
  showPassword: string;
  hidePassword: string;
  remember: string;
  forgot: string;
  divider: string;
  emailError: string;
  passwordError: string;
  strength: string;
  strengthWeak: string;
  strengthFair: string;
  strengthGood: string;
  strengthStrong: string;
  slides: string;
  /** Hidden label of a progress pill; `{n}` is the slide number. */
  goToSlide: string;
};

export type ShowcaseSignInProps = {
  /** The logo or name shown above the form. */
  brand?: ReactNode;
  /** The form that shows first; the switch under the form changes it. */
  mode?: ShowcaseSignInMode;
  /** Called with the mode the switch moves to. */
  onModeChange?: (mode: ShowcaseSignInMode) => void;
  /** The heading of each mode. */
  heading?: { signIn: string; signUp: string };
  /** The line under the heading of each mode. */
  lead?: { signIn: string; signUp: string };
  /** Every other visible or announced string. */
  labels?: Partial<ShowcaseSignInLabels>;
  /** Buttons under the form, one per sign-in method. */
  providers?: ShowcaseSignInProvider[];
  /** Where the forgot password link goes. */
  forgotHref?: string;
  /** The highlights the showcase side rotates through. */
  slides?: ShowcaseSignInSlide[];
  /** Seconds each slide stays. */
  interval?: number;
  /** Which side the showcase sits on. */
  side?: 'left' | 'right';
  /** Called with the values once they pass; a returned promise keeps the button busy until it settles. */
  onSubmit?: (values: ShowcaseSignInValues) => void | Promise<void>;
  className?: string;
};

const S = {
  root: 'pk-auth-showcase-sign-in',
  inner: 'pk-auth-showcase-sign-in__inner',
  card: 'pk-auth-showcase-sign-in__card',
  formside: 'pk-auth-showcase-sign-in__formside',
  brand: 'pk-auth-showcase-sign-in__brand',
  mark: 'pk-auth-showcase-sign-in__mark',
  morph: 'pk-auth-showcase-sign-in__morph',
  body: 'pk-auth-showcase-sign-in__body',
  head: 'pk-auth-showcase-sign-in__head',
  title: 'pk-auth-showcase-sign-in__title',
  lead: 'pk-auth-showcase-sign-in__lead',
  form: 'pk-auth-showcase-sign-in__form',
  field: 'pk-auth-showcase-sign-in__field',
  label: 'pk-auth-showcase-sign-in__label',
  control: 'pk-auth-showcase-sign-in__control',
  input: 'pk-auth-showcase-sign-in__input',
  reveal: 'pk-auth-showcase-sign-in__reveal',
  error: 'pk-auth-showcase-sign-in__error',
  row: 'pk-auth-showcase-sign-in__row',
  remember: 'pk-auth-showcase-sign-in__remember',
  check: 'pk-auth-showcase-sign-in__check',
  forgot: 'pk-auth-showcase-sign-in__forgot',
  strength: 'pk-auth-showcase-sign-in__strength',
  meter: 'pk-auth-showcase-sign-in__meter',
  seg: 'pk-auth-showcase-sign-in__seg',
  rating: 'pk-auth-showcase-sign-in__rating',
  submit: 'pk-auth-showcase-sign-in__submit',
  spinner: 'pk-auth-showcase-sign-in__spinner',
  divider: 'pk-auth-showcase-sign-in__divider',
  providers: 'pk-auth-showcase-sign-in__providers',
  provider: 'pk-auth-showcase-sign-in__provider',
  switch: 'pk-auth-showcase-sign-in__switch',
  toggle: 'pk-auth-showcase-sign-in__toggle',
  aside: 'pk-auth-showcase-sign-in__aside',
  backdrop: 'pk-auth-showcase-sign-in__backdrop',
  slides: 'pk-auth-showcase-sign-in__slides',
  slide: 'pk-auth-showcase-sign-in__slide',
  quote: 'pk-auth-showcase-sign-in__quote',
  word: 'pk-auth-showcase-sign-in__word',
  who: 'pk-auth-showcase-sign-in__who',
  name: 'pk-auth-showcase-sign-in__name',
  role: 'pk-auth-showcase-sign-in__role',
  pills: 'pk-auth-showcase-sign-in__pills',
  pill: 'pk-auth-showcase-sign-in__pill',
  track: 'pk-auth-showcase-sign-in__track',
  fill: 'pk-auth-showcase-sign-in__fill',
  hidden: 'pk-auth-showcase-sign-in__hidden',
};

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const icon = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

const DEFAULT_BRAND = (
  <>
    <span aria-hidden="true" className={S.mark}>
      <svg {...icon} strokeWidth={2.25}>
        <path d="M4 19L12 5l8 14z" />
      </svg>
    </span>
    Acme
  </>
);

const DEFAULT_HEADING = { signIn: 'Welcome back', signUp: 'Create your account' };
const DEFAULT_LEAD = { signIn: 'Sign in to pick up where you left off.', signUp: 'It takes about a minute to get started.' };

const DEFAULT_LABELS: ShowcaseSignInLabels = {
  email: 'Email',
  name: 'Full name',
  password: 'Password',
  signInSubmit: 'Sign in',
  signUpSubmit: 'Create account',
  busy: 'Please wait',
  toSignUpPrompt: 'New here?',
  toSignUpAction: 'Create an account',
  toSignInPrompt: 'Already have an account?',
  toSignInAction: 'Sign in',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  remember: 'Remember me',
  forgot: 'Forgot password?',
  divider: 'or',
  emailError: 'Enter your email',
  passwordError: 'Enter a password of 8 characters or more',
  strength: 'Password strength:',
  strengthWeak: 'Weak',
  strengthFair: 'Fair',
  strengthGood: 'Good',
  strengthStrong: 'Strong',
  slides: 'Highlights',
  goToSlide: 'Show highlight {n}',
};

const DEFAULT_PROVIDERS: ShowcaseSignInProvider[] = [
  {
    label: 'Continue with single sign-on',
    icon: (
      <svg {...icon}>
        <circle cx="6" cy="12" r="2.5" />
        <circle cx="18" cy="6" r="2.5" />
        <circle cx="18" cy="18" r="2.5" />
        <path d="M8.3 11l7.4-3.8M8.3 13l7.4 3.8" />
      </svg>
    ),
  },
  {
    label: 'Continue with a passkey',
    icon: (
      <svg {...icon}>
        <circle cx="9" cy="9" r="4" />
        <path d="M12 12l7.5 7.5M16.5 16.5l2-2M19 19l1.5-1.5" />
      </svg>
    ),
  },
];

const DEFAULT_SLIDES: ShowcaseSignInSlide[] = [
  { quote: 'Our planning meetings got shorter and the plans got better.', name: 'Tessa Wren', role: 'Product lead' },
  { quote: 'Everything I need for the week now sits on one screen.', name: 'Corin Abel', role: 'Studio manager' },
  { quote: 'Setting it up felt like tidying a desk, not running a project.', name: 'Maya Lindqvist', role: 'Operations lead' },
];

type Errors = { email?: string; password?: string };

const checkEmail = (value: string, text: string) => (/\S+@\S+/.test(value.trim()) ? undefined : text);
const checkPassword = (value: string, text: string) => (value.length >= 8 ? undefined : text);

const scoreOf = (value: string) =>
  Number(value.length >= 8) +
  Number(/[a-z]/.test(value) && /[A-Z]/.test(value)) +
  Number(/\d/.test(value)) +
  Number(/[^A-Za-z0-9]/.test(value));

function useInView(ref: RefObject<HTMLElement | null>) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let seen = false;
    let shown = !document.hidden;
    const sync = () => setLive(seen && shown);
    const observer = new IntersectionObserver(
      ([entry]) => {
        seen = entry.isIntersecting;
        sync();
      },
      { threshold: 0.2 },
    );
    const onVisible = () => {
      shown = !document.hidden;
      sync();
    };
    observer.observe(el);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [ref]);
  return live;
}

/** A split sign-in screen: a form that flips between sign in and sign up, beside a showcase that rotates through short quotes. */
export function ShowcaseSignIn({
  brand = DEFAULT_BRAND,
  mode: modeProp = 'sign-in',
  onModeChange,
  heading = DEFAULT_HEADING,
  lead = DEFAULT_LEAD,
  labels,
  providers = DEFAULT_PROVIDERS,
  forgotHref = '#',
  slides = DEFAULT_SLIDES,
  interval = 6,
  side = 'right',
  onSubmit,
  className,
}: ShowcaseSignInProps) {
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const uid = useId();
  const t = { ...DEFAULT_LABELS, ...labels };

  const [mode, setMode] = useState<ShowcaseSignInMode>(modeProp);
  const [seenProp, setSeenProp] = useState(modeProp);
  if (seenProp !== modeProp) {
    setSeenProp(modeProp);
    setMode(modeProp);
  }
  const signUp = mode === 'sign-up';

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [shown, setShown] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const emailEl = useRef<HTMLInputElement>(null);
  const passEl = useRef<HTMLInputElement>(null);
  const morphEl = useRef<HTMLDivElement>(null);
  const bodyEl = useRef<HTMLDivElement>(null);
  const lastHeight = useRef(0);
  const lastMode = useRef(mode);

  const switchMode = () => {
    const next: ShowcaseSignInMode = signUp ? 'sign-in' : 'sign-up';
    setMode(next);
    setErrors({});
    setSubmitted(false);
    onModeChange?.(next);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const next: Errors = { email: checkEmail(email, t.emailError), password: checkPassword(password, t.passwordError) };
    setSubmitted(true);
    setErrors(next);
    if (next.email) {
      emailEl.current?.focus();
      return;
    }
    if (next.password) {
      passEl.current?.focus();
      return;
    }
    const result = onSubmit?.({ mode, email, password, name: signUp ? name : undefined, remember });
    if (result instanceof Promise) {
      setBusy(true);
      const done = () => setBusy(false);
      result.then(done, done);
    }
  };

  useLayoutEffect(() => {
    const body = bodyEl.current;
    const morph = morphEl.current;
    if (!body || !morph) return;
    const to = body.offsetHeight;
    const from = lastHeight.current;
    lastHeight.current = to;
    if (lastMode.current === mode) return;
    lastMode.current = mode;
    if (calm) return;
    body.animate(
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 320, easing: EASE },
    );
    if (from === to) return;
    morph.style.overflow = 'hidden';
    const grow = morph.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 380, easing: EASE });
    grow.onfinish = () => {
      morph.style.overflow = '';
    };
  }, [mode, calm]);

  useEffect(() => {
    const body = bodyEl.current;
    if (!body) return;
    const observer = new ResizeObserver(() => {
      lastHeight.current = body.offsetHeight;
    });
    observer.observe(body);
    return () => observer.disconnect();
  }, []);

  const asideEl = useRef<HTMLElement>(null);
  const backEl = useRef<HTMLDivElement>(null);
  const barEls = useRef<(HTMLSpanElement | null)[]>([]);
  const timer = useRef<Animation | null>(null);
  const drift = useRef<Animation | null>(null);
  const live = useInView(asideEl);
  const [over, setOver] = useState(false);
  const [focused, setFocused] = useState(false);
  const [slide, setSlide] = useState(0);
  const count = slides.length;
  const current = Math.min(slide, Math.max(0, count - 1));
  const running = live && !over && !focused;

  useEffect(() => {
    const bar = barEls.current[current];
    if (!bar || calm || count < 2) return;
    const anim = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: Math.max(1000, interval * 1000),
      easing: 'linear',
      fill: 'both',
    });
    anim.pause();
    anim.onfinish = () => setSlide((prev) => (prev + 1) % count);
    timer.current = anim;
    return () => {
      anim.cancel();
      timer.current = null;
    };
  }, [current, interval, calm, count]);

  useEffect(() => {
    if (running) timer.current?.play();
    else timer.current?.pause();
  }, [running, current, interval, calm, count]);

  useEffect(() => {
    const el = backEl.current;
    if (!el || calm) return;
    const anim = el.animate(
      [
        { transform: 'translate3d(-4%, -3%, 0) rotate(0deg) scale(1)' },
        { transform: 'translate3d(5%, 4%, 0) rotate(8deg) scale(1.12)' },
      ],
      { duration: 22000, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' },
    );
    anim.pause();
    drift.current = anim;
    return () => {
      anim.cancel();
      drift.current = null;
    };
  }, [calm]);

  useEffect(() => {
    if (live && !calm) drift.current?.play();
    else drift.current?.pause();
  }, [live, calm]);

  const onAsideFocus = (event: FocusEvent<HTMLElement>) => setFocused(event.target.matches(':focus-visible'));
  const onAsideBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  };

  const score = scoreOf(password);
  const rating = [t.strengthWeak, t.strengthFair, t.strengthGood, t.strengthStrong][Math.max(0, score - 1)];
  const emailId = `${uid}-email`;
  const passId = `${uid}-password`;

  return (
    <div data-slot="auth-showcase-sign-in" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        <div className={S.card}>
          <div data-side={side} className={S.formside}>
            <div className={S.brand}>{brand}</div>
            <div ref={morphEl} className={S.morph}>
              <div ref={bodyEl} className={S.body}>
                <div className={S.head}>
                  <h2 id={`${uid}-title`} className={S.title}>
                    {signUp ? heading.signUp : heading.signIn}
                  </h2>
                  <p className={S.lead}>{signUp ? lead.signUp : lead.signIn}</p>
                </div>
                <form noValidate aria-labelledby={`${uid}-title`} className={S.form} onSubmit={submit}>
                  {signUp ? (
                    <div className={S.field}>
                      <label htmlFor={`${uid}-name`} className={S.label}>
                        {t.name}
                      </label>
                      <input
                        id={`${uid}-name`}
                        type="text"
                        autoComplete="name"
                        value={name}
                        data-invalid="false"
                        className={S.input}
                        onChange={(event) => setName(event.target.value)}
                      />
                    </div>
                  ) : null}
                  <div className={S.field}>
                    <label htmlFor={emailId} className={S.label}>
                      {t.email}
                    </label>
                    <input
                      ref={emailEl}
                      id={emailId}
                      type="email"
                      autoComplete="email"
                      value={email}
                      aria-invalid={errors.email ? true : undefined}
                      aria-describedby={errors.email ? `${emailId}-error` : undefined}
                      data-invalid={errors.email ? 'true' : 'false'}
                      className={S.input}
                      onChange={(event) => setEmail(event.target.value)}
                      onBlur={() => submitted && setErrors((prev) => ({ ...prev, email: checkEmail(email, t.emailError) }))}
                    />
                    {errors.email ? (
                      <p id={`${emailId}-error`} role="alert" className={S.error}>
                        {errors.email}
                      </p>
                    ) : null}
                  </div>
                  <div className={S.field}>
                    <label htmlFor={passId} className={S.label}>
                      {t.password}
                    </label>
                    <div className={S.control}>
                      <input
                        ref={passEl}
                        id={passId}
                        type={shown ? 'text' : 'password'}
                        autoComplete={signUp ? 'new-password' : 'current-password'}
                        value={password}
                        data-pad="true"
                        aria-invalid={errors.password ? true : undefined}
                        aria-describedby={errors.password ? `${passId}-error` : undefined}
                        data-invalid={errors.password ? 'true' : 'false'}
                        className={S.input}
                        onChange={(event) => setPassword(event.target.value)}
                        onBlur={() => submitted && setErrors((prev) => ({ ...prev, password: checkPassword(password, t.passwordError) }))}
                      />
                      <button type="button" aria-pressed={shown} className={S.reveal} onClick={() => setShown((prev) => !prev)}>
                        <svg {...icon}>
                          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
                          <circle cx="12" cy="12" r="2.75" />
                          {shown ? <path d="M4 4l16 16" /> : null}
                        </svg>
                        <span className={S.hidden}>{shown ? t.hidePassword : t.showPassword}</span>
                      </button>
                    </div>
                    {errors.password ? (
                      <p id={`${passId}-error`} role="alert" className={S.error}>
                        {errors.password}
                      </p>
                    ) : null}
                    {signUp ? (
                      <div className={S.strength}>
                        <div aria-hidden="true" className={S.meter}>
                          {[1, 2, 3, 4].map((n) => (
                            <span key={n} data-on={score >= n} data-level={score} className={S.seg} />
                          ))}
                        </div>
                        <p aria-live="polite" className={S.rating}>
                          {password ? `${t.strength} ${rating}` : t.strength}
                        </p>
                      </div>
                    ) : null}
                  </div>
                  {signUp ? null : (
                    <div className={S.row}>
                      <label className={S.remember}>
                        <input type="checkbox" checked={remember} className={S.check} onChange={(event) => setRemember(event.target.checked)} />
                        {t.remember}
                      </label>
                      <a href={forgotHref} className={S.forgot}>
                        {t.forgot}
                      </a>
                    </div>
                  )}
                  <button type="submit" disabled={busy} aria-busy={busy || undefined} className={S.submit}>
                    {busy ? (
                      <>
                        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={S.spinner}>
                          <path d="M8 2a6 6 0 016 6" />
                        </svg>
                        {t.busy}
                      </>
                    ) : signUp ? (
                      t.signUpSubmit
                    ) : (
                      t.signInSubmit
                    )}
                  </button>
                </form>
                {providers.length > 0 ? (
                  <>
                    <div aria-hidden="true" className={S.divider}>
                      {t.divider}
                    </div>
                    <div className={S.providers}>
                      {providers.map((provider) => (
                        <button key={provider.label} type="button" className={S.provider} onClick={provider.onSelect}>
                          {provider.icon}
                          {provider.label}
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}
                <p className={S.switch}>
                  {signUp ? t.toSignInPrompt : t.toSignUpPrompt}{' '}
                  <button type="button" className={S.toggle} onClick={switchMode}>
                    {signUp ? t.toSignInAction : t.toSignUpAction}
                  </button>
                </p>
              </div>
            </div>
          </div>
          {count > 0 ? (
            <aside
              ref={asideEl}
              data-side={side}
              aria-roledescription="carousel"
              aria-label={t.slides}
              className={S.aside}
              onPointerEnter={() => setOver(true)}
              onPointerLeave={() => setOver(false)}
              onFocus={onAsideFocus}
              onBlur={onAsideBlur}
            >
              <div ref={backEl} aria-hidden="true" className={S.backdrop} />
              <div aria-live={over || focused ? 'polite' : 'off'} className={S.slides}>
                {slides.map((item, index) => {
                  const on = index === current;
                  return (
                    <figure key={index} data-active={on} aria-roledescription="slide" className={S.slide}>
                      <blockquote className={S.quote}>
                        {item.quote.split(/\s+/).map((word, i) => (
                          <span key={i}>
                            {i > 0 ? ' ' : null}
                            <span data-active={on} className={S.word} style={{ transitionDelay: on ? `${120 + i * 28}ms` : '0ms' }}>
                              {word}
                            </span>
                          </span>
                        ))}
                      </blockquote>
                      <figcaption data-active={on} className={S.who} style={{ transitionDelay: on ? '420ms' : '0ms' }}>
                        <span className={S.name}>{item.name}</span>
                        <span className={S.role}>{item.role}</span>
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
              {count > 1 ? (
                <div className={S.pills}>
                  {slides.map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      aria-current={index === current ? 'true' : undefined}
                      className={S.pill}
                      onClick={() => setSlide(index)}
                    >
                      <span aria-hidden="true" className={S.track}>
                        <span
                          ref={(el) => {
                            barEls.current[index] = el;
                          }}
                          data-full={calm && index === current}
                          className={S.fill}
                        />
                      </span>
                      <span className={S.hidden}>{t.goToSlide.replace('{n}', String(index + 1))}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </aside>
          ) : null}
        </div>
      </div>
    </div>
  );
}
