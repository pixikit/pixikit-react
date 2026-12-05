'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { RollingNumber } from '@/components/pixikit/rolling-number';

/** Which price the cards show. */
export type PlanSwitchPeriod = 'monthly' | 'yearly';
import './plan-switch.css';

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
  root: 'pk-pricing-plan-switch',
  inner: 'pk-pricing-plan-switch__inner',
  head: 'pk-pricing-plan-switch__head',
  eyebrow: 'pk-pricing-plan-switch__eyebrow',
  title: 'pk-pricing-plan-switch__title',
  lead: 'pk-pricing-plan-switch__lead',
  bar: 'pk-pricing-plan-switch__bar',
  toggle: 'pk-pricing-plan-switch__toggle',
  thumb: 'pk-pricing-plan-switch__thumb',
  stretch: 'pk-pricing-plan-switch__stretch',
  option: 'pk-pricing-plan-switch__option',
  chip: 'pk-pricing-plan-switch__chip',
  list: 'pk-pricing-plan-switch__list',
  card: 'pk-pricing-plan-switch__card',
  sheen: 'pk-pricing-plan-switch__sheen',
  spin: 'pk-pricing-plan-switch__spin',
  top: 'pk-pricing-plan-switch__top',
  name: 'pk-pricing-plan-switch__name',
  badge: 'pk-pricing-plan-switch__badge',
  text: 'pk-pricing-plan-switch__text',
  price: 'pk-pricing-plan-switch__price',
  amount: 'pk-pricing-plan-switch__amount',
  per: 'pk-pricing-plan-switch__per',
  drawer: 'pk-pricing-plan-switch__drawer',
  clip: 'pk-pricing-plan-switch__clip',
  note: 'pk-pricing-plan-switch__note',
  action: 'pk-pricing-plan-switch__action',
  features: 'pk-pricing-plan-switch__features',
  feature: 'pk-pricing-plan-switch__feature',
  tick: 'pk-pricing-plan-switch__tick',
  draw: 'pk-pricing-plan-switch__draw',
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
