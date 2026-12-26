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
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)] [overflow-x:clip]',
  inner: 'mx-auto w-full max-w-6xl px-4 py-6 @[860px]:px-8 @[860px]:py-10',
  card: 'grid min-h-[560px] w-full grid-cols-1 overflow-hidden rounded-2xl border border-solid border-[var(--border)] bg-[var(--card)] [--field:var(--background)] @[860px]:grid-cols-2',
  formside: 'flex min-w-0 flex-col gap-10 p-6 @[860px]:p-12',
  brand: 'flex items-center gap-2 text-base font-semibold leading-6',
  mark: 'inline-flex size-7 items-center justify-center rounded-lg bg-[var(--primary)] text-[color:var(--primary-foreground)] [&_svg]:size-4',
  morph: 'my-auto min-w-0',
  body: 'mx-auto grid w-full max-w-sm gap-6',
  head: 'grid gap-1.5',
  title: 'm-0 text-2xl font-semibold leading-8 tracking-tight',
  lead: 'm-0 text-sm leading-5 text-[color:var(--muted-foreground)]',
  form: 'grid gap-4',
  field: 'grid gap-1.5',
  label: 'text-sm font-medium leading-5',
  control: 'relative flex items-center',
  input:
    'h-10 w-full min-w-0 rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] px-3 font-[inherit] text-sm text-[color:var(--foreground)] outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-[color:var(--muted-foreground)] data-[pad=true]:pr-10 data-[invalid=false]:focus-visible:border-[var(--ring)] data-[invalid=false]:focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[invalid=true]:border-[var(--destructive,oklch(0.58_0.2_27))] data-[invalid=true]:focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_30%,transparent)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  reveal:
    'absolute right-1 inline-flex size-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-[color:var(--muted-foreground)] outline-none transition-colors duration-150 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [&_svg]:size-4 [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:content-[""] [@media(pointer:coarse)]:after:-inset-1.5',
  error: 'm-0 text-sm leading-5 text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))]',
  row: 'flex items-center justify-between gap-3',
  remember: 'inline-flex cursor-pointer items-center gap-2 text-sm leading-5',
  check: 'm-0 size-4 cursor-pointer accent-[var(--primary)]',
  forgot:
    'rounded-sm text-sm leading-5 text-[color:var(--muted-foreground)] underline-offset-2 outline-none hover:text-[color:var(--foreground)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  strength: 'grid gap-1.5',
  meter: 'grid grid-cols-4 gap-1.5',
  seg: 'h-1 rounded-full bg-[var(--muted)] transition-colors duration-300 data-[on=true]:data-[level=1]:bg-[var(--destructive,oklch(0.58_0.2_27))] data-[on=true]:data-[level=2]:bg-[var(--warning,oklch(0.72_0.16_70))] data-[on=true]:data-[level=3]:bg-[var(--info,oklch(0.6_0.15_250))] data-[on=true]:data-[level=4]:bg-[var(--success,oklch(0.6_0.15_155))] motion-reduce:transition-none',
  rating: 'm-0 text-xs leading-4 text-[color:var(--muted-foreground)]',
  submit:
    'inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-solid border-[var(--primary)] bg-[var(--primary)] px-4 font-[inherit] text-sm font-medium text-[color:var(--primary-foreground)] outline-none transition-[opacity,transform] duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  spinner: 'size-4 animate-spin motion-reduce:animate-none',
  divider:
    'flex items-center gap-3 text-xs leading-4 text-[color:var(--muted-foreground)] before:h-px before:flex-1 before:bg-[var(--border)] after:h-px after:flex-1 after:bg-[var(--border)]',
  providers: 'grid gap-2',
  provider:
    'inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-4 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [&_svg]:size-4 [@media(pointer:coarse)]:min-h-11',
  switch: 'm-0 text-center text-sm leading-5 text-[color:var(--muted-foreground)]',
  toggle:
    'cursor-pointer rounded-sm border-0 bg-transparent p-0 font-[inherit] text-sm font-medium text-[color:var(--foreground)] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  aside: 'relative hidden min-w-0 flex-col justify-end overflow-hidden bg-[var(--muted)] p-10 @[860px]:flex @[860px]:data-[side=left]:-order-1',
  backdrop:
    'pointer-events-none absolute -inset-1/4 [background-image:radial-gradient(40%_40%_at_25%_30%,color-mix(in_oklab,var(--primary)_32%,transparent),transparent),radial-gradient(35%_35%_at_75%_72%,color-mix(in_oklab,var(--primary)_20%,transparent),transparent),radial-gradient(30%_30%_at_72%_22%,color-mix(in_oklab,var(--foreground)_9%,transparent),transparent)]',
  slides: 'relative z-[1] grid min-h-[13rem]',
  slide:
    'col-start-1 row-start-1 m-0 grid content-end gap-6 transition-[opacity,visibility] duration-500 data-[active=false]:pointer-events-none data-[active=false]:invisible data-[active=false]:opacity-0 motion-reduce:transition-none',
  quote: 'm-0 text-balance text-2xl font-medium leading-snug tracking-tight @[1100px]:text-3xl',
  word: 'inline-block opacity-0 [transform:translateY(0.6em)] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[active=true]:opacity-100 data-[active=true]:[transform:none] motion-reduce:!transition-none',
  who: 'grid gap-0.5 opacity-0 [transform:translateY(0.6em)] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[active=true]:opacity-100 data-[active=true]:[transform:none] motion-reduce:!transition-none',
  name: 'text-sm font-medium leading-5',
  role: 'text-sm leading-5 text-[color:var(--muted-foreground)]',
  pills: 'relative z-[1] mt-8 flex gap-2',
  pill: 'relative h-6 w-14 cursor-pointer rounded-full border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:content-[""] [@media(pointer:coarse)]:after:inset-x-0 [@media(pointer:coarse)]:after:-inset-y-2.5',
  track:
    'absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_16%,transparent)]',
  fill: 'block size-full origin-left rounded-full bg-[var(--primary)] [transform:scaleX(0)] data-[full=true]:[transform:scaleX(1)]',
  hidden: 'sr-only',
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
