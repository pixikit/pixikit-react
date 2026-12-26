'use client';

import { useId, useMemo, useState, type CSSProperties } from 'react';
import { BandSlider } from '@/components/pixikit/band-slider';
import { NumberStepper } from '@/components/pixikit/number-stepper';
import { RollingNumber } from '@/components/pixikit/rolling-number';
import { cn } from '@/lib/utils';

/** One price band: every unit up to `upTo` (null for no limit) costs `unitPrice`. */
export type UsageCalculatorTier = {
  upTo: number | null;
  unitPrice: number;
  /** The words under the band, in place of its price. */
  label?: string;
  /** The base fee pays for this band: its chip shows the fee and the meter's subtotal includes it. */
  included?: boolean;
};

/** One thing the buyer sets with a slider, priced in graduated bands. */
export type UsageCalculatorMeter = {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
  /** The unit when the value is 1. */
  unitOne?: string;
  /** Shows the minus and plus buttons in the detailed variant. Default true. */
  stepper?: boolean;
  /** Words after this meter's average price per unit, shown under the total. */
  averageLabel?: string;
  tiers: UsageCalculatorTier[];
};

/** The words the block shows besides the meters. */
export type UsageCalculatorLabels = {
  total: string;
  base: string;
  free: string;
  each: string;
  /** After the amount the base fee pays for. */
  included?: string;
  subtotal?: string;
  decrease?: string;
  increase?: string;
};

export type UsageCalculatorProps = {
  /** The heading above the calculator. Leave empty for none. */
  title?: string;
  /** The line under the heading. Leave empty for none. */
  description?: string;
  /** The sliders, each with its own graduated price bands. */
  meters?: UsageCalculatorMeter[];
  /** An ISO currency code, e.g. `USD` or `EUR`. */
  currency?: string;
  /** How numbers and prices are written, e.g. `en-US` or `de-DE`. */
  locale?: string;
  /** The period the total is for, shown after it. */
  period?: string;
  /** A flat amount added to every total. */
  baseFee?: number;
  /** A line under the total. */
  note?: string;
  /** The button under the total. */
  cta?: { label: string; href: string };
  /** The words for the total, the base fee, a free band and a unit price. */
  labels?: UsageCalculatorLabels;
  /** `compact` is a slider per meter; `detailed` adds a stepper, a large number, equal bands and price chips. */
  variant?: 'compact' | 'detailed';
  /** The active band on each slider and the thumbs. */
  accentColor?: string;
  className?: string;
};

const DEFAULT_METERS: UsageCalculatorMeter[] = [
  {
    id: 'seats',
    label: 'Team members',
    min: 1,
    max: 50,
    step: 1,
    defaultValue: 8,
    tiers: [
      { upTo: 3, unitPrice: 0 },
      { upTo: 20, unitPrice: 8 },
      { upTo: null, unitPrice: 6 },
    ],
  },
  {
    id: 'storage',
    label: 'Storage',
    min: 0,
    max: 500,
    step: 10,
    defaultValue: 60,
    unit: 'GB',
    tiers: [
      { upTo: 20, unitPrice: 0 },
      { upTo: null, unitPrice: 0.1 },
    ],
  },
  {
    id: 'runs',
    label: 'Automation runs',
    min: 0,
    max: 50000,
    step: 1000,
    defaultValue: 12000,
    tiers: [
      { upTo: 5000, unitPrice: 0 },
      { upTo: 25000, unitPrice: 0.002 },
      { upTo: null, unitPrice: 0.001 },
    ],
  },
];

const DEFAULT_LABELS: UsageCalculatorLabels = { total: 'Estimated total', base: 'Base fee', free: 'Free', each: 'each' };

/** What `value` units cost when each band has its own price. */
function graduated(value: number, tiers: UsageCalculatorTier[]) {
  let cost = 0;
  let from = 0;
  for (const tier of tiers) {
    const to = tier.upTo ?? Number.POSITIVE_INFINITY;
    if (value > from) cost += (Math.min(value, to) - from) * tier.unitPrice;
    if (value <= to) break;
    from = to;
  }
  return cost;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

type Band = { tier: UsageCalculatorTier; from: number; to: number; start: number };

/** The tiers inside the meter's range, each with its own stretch of values. */
function bandsOf(meter: UsageCalculatorMeter): Band[] {
  const out: Band[] = [];
  let from = meter.min;
  let start = 0;
  for (const tier of meter.tiers) {
    const to = Math.min(tier.upTo ?? meter.max, meter.max);
    if (to > from) out.push({ tier, from, to, start });
    if (tier.upTo !== null) start = tier.upTo;
    from = Math.max(from, to);
    if (from >= meter.max) break;
  }
  return out;
}

const priceOf = (tier: UsageCalculatorTier, labels: UsageCalculatorLabels, money: (v: number) => string) =>
  tier.label ?? (tier.unitPrice === 0 ? labels.free : `${money(tier.unitPrice)} ${labels.each}`);

type Chip = { from: number; to: number; unitPrice: number; included: boolean };

/** One chip per price: neighbouring tiers at the same price share one. */
function chipsOf(tiers: UsageCalculatorTier[]): Chip[] {
  const out: Chip[] = [];
  let from = 0;
  for (const tier of tiers) {
    const to = tier.upTo ?? Number.POSITIVE_INFINITY;
    const included = Boolean(tier.included);
    const last = out[out.length - 1];
    if (last && last.unitPrice === tier.unitPrice && last.included === included) last.to = to;
    else out.push({ from, to, unitPrice: tier.unitPrice, included });
    from = to;
  }
  return out;
}

const cent = (v: number) => Math.round(v * 100) / 100;

type AmountProps = { value: number; currency: string; locale: string; decimals?: number };

/** A price whose digits roll; cents show only when there are some, unless `decimals` is set. */
function Amount({ value, currency, locale, decimals }: AmountProps) {
  const digits = decimals ?? (cent(value) % 1 ? 2 : 0);
  return (
    <RollingNumber
      value={cent(value)}
      locale={locale}
      fontSize={0}
      formatOptions={{ style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }}
    />
  );
}

type DetailedMeterProps = {
  meter: UsageCalculatorMeter;
  value: number;
  subtotal: number;
  baseFee: number;
  onChange: (value: number) => void;
  money: (v: number) => string;
  number: (v: number) => string;
  currency: string;
  locale: string;
  labels: UsageCalculatorLabels;
  accentColor: string;
};

/** A stepper, a large number, equal price bands and a chip for each price in use. */
function DetailedMeter({ meter, value, subtotal, baseFee, onChange, money, number, currency, locale, labels, accentColor }: DetailedMeterProps) {
  const id = useId();
  const bands = bandsOf(meter);
  const active = bands.findIndex((b) => value <= b.to);
  const chips = chipsOf(meter.tiers);
  const unitFor = (n: number) => (n === 1 ? (meter.unitOne ?? meter.unit) : meter.unit) ?? '';
  const count = (n: number) => [number(n), unitFor(n)].filter(Boolean).join(' ');
  const rangeOf = (band: Band, i: number) => `${number(i === 0 ? meter.min : band.start + meter.step)}–${number(band.to)}`;
  const chipLabel = (chip: Chip, n: number) => {
    if (chip.included) return `${count(n)} ${labels.included ?? 'in base fee'}`;
    if (chip.unitPrice === 0) return `${count(n)} ${labels.free.toLocaleLowerCase(locale)}`;
    return `${count(n)} × ${money(chip.unitPrice)}`;
  };

  return (
    <div className="@container p-5 sm:p-8">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {meter.stepper === false ? (
          <span className="text-base font-semibold">{meter.label}</span>
        ) : (
          <>
            <label htmlFor={id} className="text-base font-semibold">
              {meter.label}
            </label>
            <NumberStepper
              id={id}
              size="sm"
              value={value}
              onValueChange={onChange}
              min={meter.min}
              max={meter.max}
              step={meter.step}
              ariaLabel={meter.label}
              decreaseLabel={`${labels.decrease ?? 'Decrease'}: ${meter.label}`}
              increaseLabel={`${labels.increase ?? 'Increase'}: ${meter.label}`}
            />
          </>
        )}
      </div>
      <div aria-hidden="true" className="flex flex-col items-center py-4">
        <span className="text-[4rem] font-semibold leading-none tracking-tight">
          <RollingNumber value={value} locale={locale} fontSize={0} />
        </span>
        {meter.unit && <span className="mt-2 text-sm text-muted-foreground">{unitFor(value)}</span>}
      </div>
      <BandSlider
        value={value}
        onValueChange={onChange}
        min={meter.min}
        max={meter.max}
        step={meter.step}
        bands={bands.map((band, i) => ({ upTo: band.to, label: `${rangeOf(band, i)}, ${priceOf(band.tier, labels, money)}` }))}
        showLabels={false}
        accentColor={accentColor}
        ariaLabel={meter.label}
        width={4000}
        trackHeight={6}
      />
      <ol
        className="m-0 mt-2 grid list-none gap-[5px] p-0 text-xs text-muted-foreground"
        style={{ gridTemplateColumns: `repeat(${bands.length}, minmax(0, 1fr))` }}
      >
        {bands.map((band, i) => (
          <li key={band.from} className={cn('min-w-0', i === active && 'text-[color:color-mix(in_oklab,var(--uc-accent)_80%,var(--foreground))]')}>
            <span className={cn('block font-semibold', i !== active && 'text-foreground')}>{rangeOf(band, i)}</span>
            {priceOf(band.tier, labels, money)}
          </li>
        ))}
      </ol>
      <ul
        className="m-0 mt-6 grid h-[var(--uc-chips)] list-none auto-rows-[3.5rem] grid-cols-2 content-start gap-2 p-0 @[38rem]:flex @[38rem]:h-14"
        style={{ '--uc-chips': `${Math.ceil(chips.length / 2) * 4 - 0.5}rem` } as CSSProperties}
      >
        {chips.map((chip, i) => {
          if (i > 0 && value <= chip.from) return null;
          const n = Math.max(0, Math.min(value, chip.to) - chip.from);
          return (
            <li key={chip.from} className="flex min-w-0 flex-col justify-center rounded-lg border border-border bg-background px-2 text-xs leading-5 @[38rem]:px-2.5 @[38rem]:text-[13px]">
              <span className="min-w-0 text-muted-foreground">{chipLabel(chip, n)}</span>
              <span className="font-semibold">
                <Amount value={chip.included ? baseFee : n * chip.unitPrice} currency={currency} locale={locale} />
              </span>
            </li>
          );
        })}
      </ul>
      <p className="m-0 mt-6 flex items-baseline justify-between gap-4 border-t border-border pt-4 text-sm">
        <span className="text-muted-foreground">{labels.subtotal ?? 'Subtotal'}</span>
        <span className="text-base font-semibold">
          <Amount value={subtotal} currency={currency} locale={locale} />
        </span>
      </p>
    </div>
  );
}

/** A range input over a track split into the meter's price bands. */
function CompactMeter({
  meter,
  value,
  onChange,
  money,
  number,
  labels,
}: {
  meter: UsageCalculatorMeter;
  value: number;
  onChange: (value: number) => void;
  money: (v: number) => string;
  number: (v: number) => string;
  labels: UsageCalculatorLabels;
}) {
  const id = useId();
  const span = Math.max(meter.max - meter.min, 1e-9);
  const pct = ((value - meter.min) / span) * 100;
  const bands = useMemo(() => bandsOf(meter), [meter]);
  const active = bands.findIndex((b) => value <= b.to);
  const unit = meter.unit ? ` ${meter.unit}` : '';

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium">
          {meter.label}
        </label>
        <output htmlFor={id} className="font-mono text-sm tabular-nums">
          {number(value)}
          {unit}
        </output>
      </div>
      <div className="relative mt-3 h-6">
        <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 gap-1">
          {bands.map((band, i) => {
            const filled = clamp(((value - band.from) / Math.max(band.to - band.from, 1e-9)) * 100, 0, 100);
            return (
              <div
                key={`${band.from}-${band.to}`}
                className="relative h-1.5 overflow-hidden rounded-full bg-muted"
                style={{ flexGrow: band.to - band.from, flexBasis: 0 }}
              >
                <div
                  className={cn('absolute inset-y-0 left-0 rounded-full', i !== active && 'bg-foreground')}
                  style={{ width: `${filled}%`, background: i === active ? 'var(--uc-accent)' : undefined }}
                />
              </div>
            );
          })}
        </div>
        <input
          id={id}
          type="range"
          min={meter.min}
          max={meter.max}
          step={meter.step}
          value={value}
          aria-valuetext={`${number(value)}${unit}`}
          onChange={(event) => onChange(Number(event.target.value))}
          className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
          style={{ left: `${pct}%`, borderColor: 'var(--uc-accent)' }}
        />
      </div>
      <ol className="m-0 mt-2 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 font-mono text-[12px] text-muted-foreground">
        {bands.map((band, i) => {
          const range =
            i === 0 && band.tier.upTo !== null
              ? `≤ ${number(band.tier.upTo)}`
              : band.tier.upTo === null
                ? `${number(band.start)}+`
                : `${number(band.start)}–${number(band.tier.upTo)}`;
          const price = priceOf(band.tier, labels, money);
          return (
            <li key={`${band.from}-${band.to}`} className={cn('whitespace-nowrap', i === active && 'text-foreground')}>
              {range} · {price}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Sliders on one side, a live total on the other, for anything priced by usage. */
export function UsageCalculator({
  title = 'Pay for what you use',
  description = 'Move the sliders to match your team. The total updates as you go.',
  meters = DEFAULT_METERS,
  currency = 'USD',
  locale = 'en-US',
  period = 'month',
  baseFee = 9,
  note = 'Prices before tax.',
  cta = { label: 'Choose this plan', href: '#' },
  labels = DEFAULT_LABELS,
  variant = 'compact',
  accentColor = '#7c3aed',
  className,
}: UsageCalculatorProps) {
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(meters.map((m) => [m.id, clamp(m.defaultValue, m.min, m.max)])),
  );
  const cents = baseFee % 1 !== 0 || meters.some((m) => m.tiers.some((t) => (t.unitPrice * m.step) % 1 !== 0));
  const format = useMemo(() => {
    const whole = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: cents ? 2 : 0,
    });
    const unitPrice = new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 4 });
    const round = new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 });
    const plain = new Intl.NumberFormat(locale);
    return { total: (v: number) => whole.format(v), price: (v: number) => unitPrice.format(v), short: (v: number) => (v % 1 ? unitPrice : round).format(v), number: (v: number) => plain.format(v) };
  }, [locale, currency, cents]);

  const lines = meters.map((m) => {
    const value = clamp(values[m.id] ?? m.defaultValue, m.min, m.max);
    return { meter: m, value, cost: graduated(value, m.tiers) };
  });
  const total = baseFee + lines.reduce((sum, l) => sum + l.cost, 0);
  const detailed = variant === 'detailed';
  // The meter whose first band the base fee pays for carries the fee in its own line.
  const covered = meters.find((m) => m.tiers.some((t) => t.included))?.id;
  const subtotalOf = (id: string, cost: number) => (id === covered ? cost + baseFee : cost);

  return (
    <section
      data-slot="usage-calculator"
      className={cn('w-full py-16 text-foreground sm:py-24', className)}
      style={{ '--uc-accent': accentColor } as CSSProperties}
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {(title || description) && (
          <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
            {title && <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>}
            {description && (
              <p className="mt-4 text-pretty text-base leading-relaxed text-muted-foreground">{description}</p>
            )}
          </div>
        )}
        <div className="@container">
          <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_22rem]">
            {detailed ? (
              <div className="divide-y divide-border rounded-2xl border border-border bg-card [--field:var(--background)] @3xl:self-start">
                {lines.map(({ meter, value, cost }) => (
                  <DetailedMeter
                    key={meter.id}
                    meter={meter}
                    value={value}
                    subtotal={subtotalOf(meter.id, cost)}
                    baseFee={baseFee}
                    onChange={(v) => setValues((prev) => ({ ...prev, [meter.id]: v }))}
                    money={format.short}
                    number={format.number}
                    currency={currency}
                    locale={locale}
                    labels={labels}
                    accentColor={accentColor}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-8 rounded-2xl border border-border bg-card p-5 [--field:var(--background)] sm:p-7">
                {lines.map(({ meter, value }) => (
                  <CompactMeter
                    key={meter.id}
                    meter={meter}
                    value={value}
                    onChange={(v) => setValues((prev) => ({ ...prev, [meter.id]: v }))}
                    money={format.price}
                    number={format.number}
                    labels={labels}
                  />
                ))}
              </div>
            )}
            <div
              className={cn(
                'flex flex-col rounded-2xl border border-border bg-card p-5 [--field:var(--background)] sm:p-7',
                detailed && '@3xl:sticky @3xl:top-24 @3xl:self-start',
              )}
            >
              <p className="m-0 text-sm text-muted-foreground">{labels.total}</p>
              <p className="m-0 mt-2 flex items-baseline gap-1">
                <span className="text-5xl font-semibold tracking-tight tabular-nums" aria-live="polite">
                  <Amount value={total} currency={currency} locale={locale} decimals={detailed ? undefined : cents ? 2 : 0} />
                </span>
                {period && <span className="text-sm text-muted-foreground">/{period}</span>}
              </p>
              <dl className="m-0 mt-6 flex flex-col gap-2 border-t border-border pt-4 text-sm">
                {baseFee > 0 && covered === undefined && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{labels.base}</dt>
                    <dd className="m-0 font-mono tabular-nums">{format.total(baseFee)}</dd>
                  </div>
                )}
                {lines.map(({ meter, cost }) => (
                  <div key={meter.id} className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{meter.label}</dt>
                    <dd className="m-0 font-mono tabular-nums">
                      {detailed ? (
                        <Amount value={subtotalOf(meter.id, cost)} currency={currency} locale={locale} />
                      ) : (
                        format.total(subtotalOf(meter.id, cost))
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              {detailed &&
                lines.map(
                  ({ meter, value, cost }) =>
                    meter.averageLabel &&
                    value > 0 && (
                      <p key={meter.id} className="m-0 mt-4 text-[13px] leading-5 text-muted-foreground">
                        <Amount value={subtotalOf(meter.id, cost) / value} currency={currency} locale={locale} /> {meter.averageLabel}
                      </p>
                    ),
                )}
              {note && <p className="m-0 mt-6 text-xs leading-relaxed text-muted-foreground">{note}</p>}
              {cta && (
                <a
                  href={cta.href}
                  className={cn(
                    'mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background no-underline outline-none transition-opacity hover:opacity-90 motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    !detailed && '@3xl:mt-auto',
                  )}
                >
                  {cta.label}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
