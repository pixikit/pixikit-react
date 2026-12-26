'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

export type ProductTourTone = 'danger' | 'warning' | 'success' | 'neutral';

export type ProductTourScreen =
  | { type: 'terminal'; lines: string[] }
  | { type: 'list'; rows: { text: string; badge?: string; tone?: ProductTourTone }[] }
  | { type: 'bars'; rows: { label: string; value: number }[]; footer?: string }
  | { type: 'custom'; content: ReactNode };

export type ProductTourStep = {
  label: string;
  description?: string;
  /** How long the step stays while the tour plays, in ms. */
  duration?: number;
  screen: ProductTourScreen;
};

export type ProductTourProps = {
  /** The steps: a tab each. A string is `Label: description`, its screen taken from `screens`. */
  steps?: (string | ProductTourStep)[];
  /** One screen per string step, lines split by `;`. Lines ending `NN%` make bars, lines ending `[Badge]` a list, else terminal lines. */
  screens?: string[];
  /** How long each step stays while the tour plays, in ms; a step's own duration wins. */
  stepDuration?: number;
  /** The least height of the window's screen, in px. */
  screenHeight?: number;
  /** Play the steps one after another once the section is on screen. */
  autoPlay?: boolean;
  /** Start again from the first step after the last one. */
  loop?: boolean;
  /** The words in the window's title bar. */
  windowTitle?: string;
  /** The progress bar, the active tab and the bars. */
  accentColor?: string;
  title?: string;
  description?: string;
  className?: string;
};

const TONE_CYCLE: ProductTourTone[] = ['danger', 'warning', 'neutral', 'success'];

/** Reads a screen written as text: `;` splits lines. */
function parseScreen(text = ''): ProductTourScreen {
  const lines = text.split(';').map((line) => line.trim()).filter(Boolean);
  const bars = lines.map((line) => /^(.*\S)\s+(\d{1,3})%$/.exec(line));
  if (bars.some(Boolean)) {
    const footer = lines.filter((_, i) => !bars[i]).join(' ');
    return {
      type: 'bars',
      rows: bars.flatMap((m) => (m ? [{ label: m[1], value: Number(m[2]) }] : [])),
      ...(footer ? { footer } : {}),
    };
  }
  const badges = lines.map((line) => /^(.*?)\s*\[([^\]]+)\]$/.exec(line));
  if (badges.some(Boolean)) {
    return {
      type: 'list',
      rows: lines.map((line, i) => {
        const m = badges[i];
        return m ? { text: m[1], badge: m[2], tone: TONE_CYCLE[i % TONE_CYCLE.length] } : { text: line };
      }),
    };
  }
  return { type: 'terminal', lines };
}

function toStep(step: string | ProductTourStep, i: number, screens: string[]): ProductTourStep {
  if (typeof step !== 'string') return step;
  const cut = step.indexOf(':');
  const label = (cut > 0 ? step.slice(0, cut) : step).trim();
  const description = cut > 0 ? step.slice(cut + 1).trim() : '';
  return { label, ...(description ? { description } : {}), screen: parseScreen(screens[i]) };
}


const KEYFRAMES = `@keyframes pk-demos-product-tour-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes pk-demos-product-tour-line{from{opacity:0;transform:translateY(6px)}}
@keyframes pk-demos-product-tour-pop{from{opacity:0;transform:scale(.6)}}
@keyframes pk-demos-product-tour-grow{from{transform:scaleX(0)}}`;

const TONES: Record<ProductTourTone, string> = {
  danger: 'bg-[#dc2626] text-white',
  warning: 'bg-[#f59e0b] text-[#0a0a0a]',
  success: 'bg-[color-mix(in_oklab,#16a34a_22%,#0a0a0a)] text-[#4ade80]',
  neutral: 'bg-[#262626] text-[#d4d4d4]',
};

const REDUCED = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(REDUCED);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const delay = (i: number, base = 0): CSSProperties => ({ animationDelay: `${base + i * 0.3}s` });

function Screen({ screen }: { screen: ProductTourScreen }) {
  const line =
    'animate-[pk-demos-product-tour-line_0.4s_ease-out_backwards] motion-reduce:animate-none';
  if (screen.type === 'custom') return <div className={line}>{screen.content}</div>;
  if (screen.type === 'terminal') {
    return (
      <div className="grid gap-1">
        {screen.lines.map((text, i) => (
          <p key={i} className={cn('m-0 whitespace-pre-wrap break-words', line)} style={delay(i)}>
            {text.startsWith('$ ') ? (
              <>
                <span className="text-[var(--pk-accent-light)]">$</span>
                {text.slice(1)}
              </>
            ) : text.startsWith('✓') ? (
              <span className="text-[#4ade80]">{text}</span>
            ) : (
              <span className="text-[#a3a3a3]">{text}</span>
            )}
          </p>
        ))}
      </div>
    );
  }
  if (screen.type === 'list') {
    return (
      <div className="grid">
        {screen.rows.map((row, i) => (
          <div
            key={i}
            className={cn(
              'flex items-center justify-between gap-3 border-b border-white/10 py-2.5 last:border-b-0',
              line,
            )}
            style={delay(i)}
          >
            <span className="min-w-0 truncate">{row.text}</span>
            {row.badge && (
              <span
                className={cn(
                  'shrink-0 rounded-[5px] px-2 text-[12px] font-semibold uppercase leading-[20px] tracking-[0.05em] animate-[pk-demos-product-tour-pop_0.35s_cubic-bezier(0.2,1.4,0.4,1)_backwards] motion-reduce:animate-none',
                  TONES[row.tone ?? 'neutral'],
                )}
                style={delay(i, 0.6)}
              >
                {row.badge}
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="grid gap-3.5">
      {screen.rows.map((row, i) => {
        const value = Math.max(0, Math.min(100, row.value));
        return (
          <div key={i} className={cn('grid gap-1.5', line)} style={delay(i)}>
            <div className="flex justify-between gap-3">
              <span className="min-w-0 truncate">{row.label}</span>
              <span className="text-[#a3a3a3]">{value}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <span
                className="block h-full origin-left rounded-full bg-[var(--pk-accent)] animate-[pk-demos-product-tour-grow_0.9s_cubic-bezier(0.3,0.8,0.2,1)_backwards] motion-reduce:animate-none"
                style={{ width: `${value}%`, ...delay(i, 0.25) }}
              />
            </div>
          </div>
        );
      })}
      {screen.footer && (
        <p
          className={cn('m-0 mt-1 text-[#4ade80]', line)}
          style={delay(screen.rows.length, 0.3)}
        >
          {screen.footer}
        </p>
      )}
    </div>
  );
}

export function ProductTour({
  steps: stepsInput = [
    'Connect: Point it at your project.',
    'Review: See what needs you first.',
    'Ship: Roll it out and watch it land.',
  ],
  screens = [
    '$ connect ./my-app; reading the project; found 3 services and 2 workers; ✓ ready',
    'checkout-service [Now]; image-worker [Soon]; search-api [Plan]; docs-site [Fine]',
    'checkout 100%; images 72%; search 46%; ✓ every check passing',
  ],
  stepDuration = 4500,
  screenHeight = 260,
  autoPlay = true,
  loop = true,
  windowTitle = 'my-app',
  accentColor = '#7c3aed',
  title = 'See it work, step by step',
  description = 'Each step plays its own screen. Pick one to take over the tour.',
  className,
}: ProductTourProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [run, setRun] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [finished, setFinished] = useState(false);
  const [inView, setInView] = useState(false);
  const [paused, setPaused] = useState(false);
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED).matches, () => false);
  const left = useRef(0);
  const leftFor = useRef(-1);
  const seen = useRef(false);

  const steps = stepsInput
    .filter((step) => typeof step !== 'string' || step.trim())
    .map((step, i) => toStep(step, i, screens));
  const count = steps.length;
  const index = Math.min(active, Math.max(0, count - 1));
  const step = steps[index];
  const duration = step?.duration ?? stepDuration;
  const touring = autoPlay && !stopped && !finished && !reduced && count > 1;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        // Replay the first screen the first time it is seen.
        if (entry.isIntersecting && !seen.current) {
          seen.current = true;
          setRun((r) => r + 1);
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!touring || !inView || paused) return;
    if (leftFor.current !== run) {
      leftFor.current = run;
      left.current = duration;
    }
    const started = Date.now();
    const timer = window.setTimeout(() => {
      if (index === count - 1 && !loop) {
        setFinished(true);
        return;
      }
      setActive((index + 1) % count);
      setRun((r) => r + 1);
    }, left.current);
    return () => {
      window.clearTimeout(timer);
      left.current = Math.max(0, left.current - (Date.now() - started));
    };
  }, [touring, inView, paused, index, run, duration, count, loop]);

  const show = (next: number) => {
    setActive(next);
    setRun((r) => r + 1);
  };

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowRight: index + 1,
      ArrowUp: index - 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: count - 1,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = (moves[event.key] + count) % count;
    show(next);
    tabs.current[next]?.focus();
  };

  const hold = (event: PointerEvent) => event.pointerType === 'mouse' && setPaused(true);
  const release = (event: PointerEvent) => event.pointerType === 'mouse' && setPaused(false);
  const blur = (event: FocusEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
  };

  const accent = { '--pk-accent': accentColor, '--pk-accent-light': `color-mix(in oklab, ${accentColor} 55%, white)` } as CSSProperties;

  return (
    <section className={cn('w-full px-4 py-16 text-foreground sm:px-6 sm:py-24', className)}>
      <style href="pk-demos-product-tour" precedence="default">
        {KEYFRAMES}
      </style>
      <div className="mx-auto w-full max-w-6xl" style={accent}>
        {(title || description) && (
          <div className="mx-auto max-w-2xl text-center">
            {title && <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>}
            {description && (
              <p className="mt-4 text-pretty text-base text-muted-foreground sm:text-lg">{description}</p>
            )}
          </div>
        )}
        <div
          ref={root}
          className="mt-10 grid items-start gap-6 sm:mt-14 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-12"
          onPointerDown={() => setStopped(true)}
          onKeyDown={() => setStopped(true)}
          onPointerEnter={hold}
          onPointerLeave={release}
          onFocus={() => setPaused(true)}
          onBlur={blur}
        >
          <div role="tablist" aria-orientation="vertical" className="flex flex-col border-t border-border">
            {steps.map((item, i) => {
              const selected = i === index;
              return (
                <button
                  key={i}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${id}-tab-${i}`}
                  aria-selected={selected}
                  aria-controls={`${id}-panel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => show(i)}
                  onKeyDown={onTabKey}
                  className={cn(
                    'relative grid cursor-pointer gap-0.5 border-b border-border bg-transparent px-1 py-3.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--pk-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:py-4',
                    selected ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span className={cn('text-[15px] font-medium', selected && 'text-[var(--pk-accent)]')}>
                    {item.label}
                  </span>
                  {item.description && <span className="text-sm">{item.description}</span>}
                  <span
                    key={selected && touring ? `bar-${run}` : 'bar'}
                    aria-hidden
                    className={cn(
                      'absolute inset-x-0 -bottom-px h-0.5 origin-left bg-[var(--pk-accent)]',
                      selected ? 'scale-x-100' : 'scale-x-0',
                    )}
                    style={
                      selected && touring
                        ? {
                            animation: `pk-demos-product-tour-bar ${duration}ms linear forwards`,
                            animationPlayState: paused || !inView ? 'paused' : 'running',
                          }
                        : undefined
                    }
                  />
                </button>
              );
            })}
          </div>
          <div
            id={`${id}-panel`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${index}`}
            className="min-w-0 rounded-2xl border border-border bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))] p-3 sm:p-6"
          >
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0a] text-left text-[#d4d4d4]">
              <div className="flex items-center gap-1.5 border-b border-white/10 px-3.5 py-2.5" aria-hidden>
                <i className="size-[9px] rounded-full bg-white/15" />
                <i className="size-[9px] rounded-full bg-white/15" />
                <i className="size-[9px] rounded-full bg-white/15" />
                <span className="ml-2 min-w-0 truncate font-mono text-[12px] text-[#737373]">{windowTitle}</span>
              </div>
              <div
                key={`${index}-${run}`}
                className="p-4 font-mono text-[12.5px] leading-[1.75] sm:p-5"
                style={{ minHeight: screenHeight }}
              >
                {step && <Screen screen={step.screen} />}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
