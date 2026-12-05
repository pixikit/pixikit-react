'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { RollingNumber } from '@/components/pixikit/rolling-number';

/** Which price the cards show. */
export type PlanSwitchPeriod = 'monthly' | 'yearly';

export type PlanSwitchPlan = {
  /** The plan name. */
  name: string;
  /** One line under the name. */
  text: string;
  /** Price per month when billed monthly. */
  monthly: number;
  /** Price per month when billed yearly. */
  yearly: number;
  /** What the plan includes, one row each. */
  features: string[];
  /** The button at the foot of the card. */
  action: { label: string; href: string };
  /** Raises the card and rings it with a slow sheen. */
  featured?: boolean;
  /** A small tag beside the name. */
  badge?: string;
};

export type PlanSwitchProps = {
  /** A small line above the heading. Leave empty for none. */
  eyebrow?: string;
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The plans, three read best; a featured one goes first when the cards stack. */
  plans?: PlanSwitchPlan[];
  /** The sign written before each price. */
  currency?: string;
  /** Label of the monthly option. */
  monthlyLabel?: string;
  /** Label of the yearly option. */
  yearlyLabel?: string;
  /** The chip beside the yearly option; {percent} is the saving on the featured plan. Hidden when there is none. */
  saveLabel?: string;
  /** Text after each price. */
  perLabel?: string;
  /** The note that fades in under the price in yearly mode. */
  billedLabel?: string;
  /** The option selected first. */
  defaultPeriod?: 'monthly' | 'yearly';
  /** Called with the new period when the switch changes. */
  onPeriodChange?: (period: 'monthly' | 'yearly') => void;
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)] [overflow-x:clip]',
  inner: 'mx-auto box-border flex w-full max-w-6xl flex-col gap-8 px-4 py-14 @xl:px-6 @3xl:gap-10 @3xl:py-20',
  head: 'mx-auto flex max-w-2xl flex-col items-center gap-3 text-center',
  eyebrow: 'm-0 text-sm font-medium text-[color:var(--primary)]',
  title: 'm-0 text-balance text-3xl font-semibold leading-tight tracking-tight @3xl:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  bar: 'flex justify-center',
  toggle: 'relative grid grid-cols-2 rounded-full border border-solid border-[var(--border)] bg-[var(--card)] p-1',
  thumb: 'pointer-events-none absolute bottom-1 left-1 top-1 w-[calc((100%-0.5rem)/2)] transition-transform duration-[380ms] ease-[cubic-bezier(0.34,1.4,0.5,1)] data-[period=yearly]:translate-x-full motion-reduce:transition-none',
  stretch: 'block h-full w-full rounded-full bg-[color-mix(in_oklab,var(--primary)_14%,var(--background))] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_35%,var(--border))]',
  option: 'relative z-[1] inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-transparent px-5 py-2 font-[inherit] text-sm font-medium text-[color:var(--muted-foreground)] outline-none transition-colors duration-200 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[on=true]:text-[color:var(--foreground)] motion-reduce:transition-none',
  chip: 'rounded-full bg-[var(--primary)] px-2 py-0.5 text-xs font-medium leading-4 text-[color:var(--primary-foreground)]',
  list: 'mx-auto my-0 grid w-full max-w-md list-none grid-cols-1 gap-5 p-0 @[56rem]:max-w-none @[56rem]:grid-cols-3',
  card: 'group relative flex min-w-0 flex-col gap-5 rounded-2xl border border-solid border-[var(--border)] bg-[var(--card)] p-6 shadow-[0_1px_2px_color-mix(in_oklab,var(--foreground)_6%,transparent)] transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] after:absolute after:inset-x-0 after:top-full after:h-0 after:content-[""] hover:-translate-y-[3px] hover:shadow-[0_14px_32px_-12px_color-mix(in_oklab,var(--foreground)_22%,transparent)] hover:after:h-[3px] data-[featured=true]:order-first data-[featured=true]:border-[color-mix(in_oklab,var(--primary)_40%,var(--border))] data-[featured=true]:shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_30%,transparent),0_18px_40px_-14px_color-mix(in_oklab,var(--primary)_35%,transparent)] @[56rem]:data-[featured=true]:order-none @[56rem]:data-[featured=true]:[translate:0_-0.75rem] motion-reduce:transition-none motion-reduce:hover:transform-none',
  sheen: 'pointer-events-none absolute -inset-px overflow-hidden rounded-2xl p-px [mask:linear-gradient(black_0_0)_content-box_exclude,linear-gradient(black_0_0)]',
  spin: 'absolute left-1/2 top-1/2 block aspect-square w-[250%] [translate:-50%_-50%] [background:conic-gradient(from_0deg,transparent_0deg,transparent_240deg,color-mix(in_oklab,var(--primary)_90%,transparent)_330deg,transparent_360deg)]',
  top: 'flex items-center justify-between gap-3',
  name: 'm-0 text-lg font-semibold tracking-tight',
  badge: 'rounded-full bg-[color-mix(in_oklab,var(--primary)_14%,transparent)] px-2.5 py-0.5 text-xs font-medium text-[color:var(--primary)]',
  text: 'm-0 text-sm text-[color:var(--muted-foreground)]',
  price: 'm-0 flex flex-wrap items-baseline gap-x-2 text-4xl font-semibold leading-[1.1] tracking-tight',
  amount: 'inline-flex items-baseline tabular-nums',
  per: 'text-sm font-medium text-[color:var(--muted-foreground)]',
  drawer: 'grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[on=true]:grid-rows-[1fr] motion-reduce:transition-none',
  clip: 'min-h-0 overflow-hidden',
  note: 'm-0 pt-2 text-sm text-[color:var(--muted-foreground)] opacity-0 transition-opacity duration-300 data-[on=true]:opacity-100 motion-reduce:transition-none',
  action: 'inline-flex items-center justify-center rounded-lg border border-solid border-[var(--border)] bg-transparent px-4 py-2.5 text-sm font-medium text-[color:var(--foreground)] no-underline outline-none transition-[background-color,color,border-color] duration-300 group-hover:border-[var(--primary)] group-hover:bg-[var(--primary)] group-hover:text-[color:var(--primary-foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[featured=true]:border-[var(--primary)] data-[featured=true]:bg-[var(--primary)] data-[featured=true]:text-[color:var(--primary-foreground)] motion-reduce:transition-none',
  features: 'm-0 flex list-none flex-col gap-3 border-0 border-t border-solid border-[var(--border)] p-0 pt-5',
  feature: 'flex items-start gap-3 text-sm',
  tick: 'mt-0.5 size-4 shrink-0 fill-none stroke-[var(--primary)] stroke-[2.5] [stroke-linecap:round] [stroke-linejoin:round]',
  draw: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[seen=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
};

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribeCalm(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const useCalm = () => useSyncExternalStore(subscribeCalm, () => window.matchMedia(QUERY).matches, () => false);

const DEFAULT_PLANS: PlanSwitchPlan[] = [
  {
    name: 'Starter',
    text: 'For one person trying things out.',
    monthly: 12,
    yearly: 9,
    features: ['1 workspace', '5 projects', 'Community support'],
    action: { label: 'Start free', href: '#' },
  },
  {
    name: 'Growth',
    text: 'For small teams shipping every week.',
    monthly: 36,
    yearly: 29,
    features: ['5 workspaces', 'Unlimited projects', 'Priority support', 'Usage reports'],
    action: { label: 'Choose Growth', href: '#' },
    featured: true,
    badge: 'Most popular',
  },
  {
    name: 'Scale',
    text: 'For larger teams with shared controls.',
    monthly: 89,
    yearly: 72,
    features: ['Unlimited workspaces', 'Role permissions', 'Audit log', 'Dedicated support'],
    action: { label: 'Talk to us', href: '#' },
  },
];

const PERIODS: PlanSwitchPeriod[] = ['monthly', 'yearly'];

/** The yearly saving, in percent, on the featured plan (or the first one). */
function savingOf(plans: PlanSwitchPlan[]) {
  const plan = plans.find((p) => p.featured) ?? plans[0];
  if (!plan || plan.monthly <= 0) return 0;
  return Math.round((1 - plan.yearly / plan.monthly) * 100);
}

type SheenProps = { calm: boolean };

function Sheen({ calm }: SheenProps) {
  const ring = useRef<HTMLSpanElement>(null);
  const spin = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ringEl = ring.current;
    const spinEl = spin.current;
    if (!ringEl || !spinEl || calm) return;
    const anim = spinEl.animate([{ transform: 'rotate(0turn)' }, { transform: 'rotate(1turn)' }], { duration: 7000, iterations: Infinity });
    let inView = false;
    const sync = () => (inView && !document.hidden ? anim.play() : anim.pause());
    anim.pause();
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(ringEl);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      anim.cancel();
    };
  }, [calm]);

  return (
    <span ref={ring} aria-hidden="true" className={S.sheen}>
      <span ref={spin} className={S.spin} />
    </span>
  );
}

type CardProps = {
  plan: PlanSwitchPlan;
  index: number;
  period: PlanSwitchPeriod;
  currency: string;
  perLabel: string;
  billedLabel: string;
  seen: boolean;
  calm: boolean;
};

function Card({ plan, index, period, currency, perLabel, billedLabel, seen, calm }: CardProps) {
  const yearly = period === 'yearly';
  const featured = Boolean(plan.featured);
  return (
    <li data-featured={featured} className={S.card}>
      {featured && <Sheen calm={calm} />}
      <div className={S.top}>
        <h3 className={S.name}>{plan.name}</h3>
        {plan.badge && <span className={S.badge}>{plan.badge}</span>}
      </div>
      <p className={S.text}>{plan.text}</p>
      <div>
        <p className={S.price}>
          <span className={S.amount}>
            <span>{currency}</span>
            <RollingNumber value={yearly ? plan.yearly : plan.monthly} fontSize={0} duration={500} formatOptions={{ minimumFractionDigits: 0, maximumFractionDigits: 2 }} />
          </span>
          <span className={S.per}>{perLabel}</span>
        </p>
        <div data-on={yearly} className={S.drawer}>
          <div className={S.clip}>
            <p data-on={yearly} aria-hidden={!yearly} className={S.note}>
              {billedLabel}
            </p>
          </div>
        </div>
      </div>
      <a href={plan.action.href} data-featured={featured} className={S.action}>
        {plan.action.label}
      </a>
      <ul className={S.features}>
        {plan.features.map((feature, i) => (
          <li key={i} className={S.feature}>
            <svg viewBox="0 0 16 16" aria-hidden="true" className={S.tick}>
              <path
                d="M3 8.5l3.2 3.2L13 4.8"
                pathLength={1}
                data-seen={seen}
                className={S.draw}
                style={{ transitionDelay: calm ? undefined : `${index * 120 + i * 70}ms` }}
              />
            </svg>
            {feature}
          </li>
        ))}
      </ul>
    </li>
  );
}

/** Pricing cards with a monthly or yearly switch: a gliding thumb, rolling prices and a featured card with a slow sheen. */
export function PlanSwitch({
  eyebrow = 'Pricing',
  heading = 'Simple plans that grow with you',
  lead = 'Pay monthly, or switch to yearly and pay less each month.',
  plans = DEFAULT_PLANS,
  currency = '$',
  monthlyLabel = 'Monthly',
  yearlyLabel = 'Yearly',
  saveLabel = 'Save {percent}%',
  perLabel = 'per month',
  billedLabel = 'billed yearly',
  defaultPeriod = 'monthly',
  onPeriodChange,
  className,
}: PlanSwitchProps) {
  const calm = useCalm();
  const [period, setPeriod] = useState<PlanSwitchPeriod>(defaultPeriod);
  const [seen, setSeen] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const stretch = useRef<HTMLSpanElement>(null);
  const options = useRef<(HTMLButtonElement | null)[]>([]);
  const percent = savingOf(plans);
  const labels = [monthlyLabel, yearlyLabel];

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const choose = (next: PlanSwitchPeriod) => {
    if (next === period) return;
    setPeriod(next);
    onPeriodChange?.(next);
    if (!calm) {
      stretch.current?.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(1.22)', offset: 0.45 }, { transform: 'scaleX(1)' }], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = PERIODS.indexOf(period);
    let to = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') to = (at + 1) % PERIODS.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') to = (at + PERIODS.length - 1) % PERIODS.length;
    else if (event.key === 'Home') to = 0;
    else if (event.key === 'End') to = PERIODS.length - 1;
    if (to < 0) return;
    event.preventDefault();
    choose(PERIODS[to]);
    options.current[to]?.focus();
  };

  return (
    <section data-slot="pricing-plan-switch" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        {(eyebrow || heading || lead) && (
          <div className={S.head}>
            {eyebrow && <p className={S.eyebrow}>{eyebrow}</p>}
            {heading && <h2 className={S.title}>{heading}</h2>}
            {lead && <p className={S.lead}>{lead}</p>}
          </div>
        )}
        <div className={S.bar}>
          <div role="radiogroup" aria-label={`${monthlyLabel} / ${yearlyLabel}`} className={S.toggle} onKeyDown={onKeyDown}>
            <span data-period={period} aria-hidden="true" className={S.thumb}>
              <span ref={stretch} className={S.stretch} />
            </span>
            {PERIODS.map((value, i) => (
              <button
                key={value}
                ref={(el) => {
                  options.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={period === value}
                tabIndex={period === value ? 0 : -1}
                data-on={period === value}
                className={S.option}
                onClick={() => choose(value)}
              >
                {labels[i]}
                {value === 'yearly' && percent > 0 && saveLabel && <span className={S.chip}>{saveLabel.replace('{percent}', String(percent))}</span>}
              </button>
            ))}
          </div>
        </div>
        <ul ref={list} className={S.list}>
          {plans.map((plan, i) => (
            <Card key={i} plan={plan} index={i} period={period} currency={currency} perLabel={perLabel} billedLabel={billedLabel} seen={seen || calm} calm={calm} />
          ))}
        </ul>
      </div>
    </section>
  );
}
