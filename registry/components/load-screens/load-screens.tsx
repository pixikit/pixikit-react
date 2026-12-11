'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';

export type LoadScreensVariant = 'stairs' | 'percentage' | 'circle' | 'slide' | 'curtain';

export type LoadScreensProps = {
  /** Whether the loading screen is running. Turning it on starts a run from 0; turning it off during a run lets it out. */
  loading?: boolean;
  /** Visual variant of the loading screen. */
  variant?: LoadScreensVariant;
  /** Position type of the screen: 'fixed' covers the page, 'absolute' covers the nearest positioned parent. */
  position?: 'fixed' | 'absolute';
  /** Duration of the loading run in milliseconds. */
  duration?: number;
  /** Loading text (stairs, circle, slide and curtain). */
  loadingText?: string;
  /** Stacking order of the screen. */
  zIndex?: number;
  /** Background color; defaults to the theme's primary color. */
  bgColor?: string;
  /** Classes for the loading text. */
  textClassName?: string;
  /** Where the percentage counter sits (percentage variant). */
  percentagePosition?: 'center' | 'bottom-left' | 'top-left';
  /** Shows the percent sign (percentage variant). */
  showPercentageSign?: boolean;
  /** Classes for the percentage text (percentage variant). */
  percentageTextClassName?: string;
  /** Shows the progress bar (percentage variant). */
  showProgressBar?: boolean;
  /** Where the progress bar sits (percentage variant). */
  progressBarPosition?: 'top' | 'bottom';
  /** Number of stairs (stairs variant). */
  stairCount?: number;
  /** Side the stairs start leaving from (stairs variant). */
  stairsRevealFrom?: 'left' | 'right' | 'center';
  /** Direction the stairs move when they leave (stairs variant). */
  stairsRevealDirection?: 'up' | 'down';
  /** Called when the run reaches 100 and the screen starts to leave. */
  onComplete?: () => void;
  /** Called when a run starts. */
  onLoadingStart?: () => void;
  /** Called when the screen has left. */
  onLoadingComplete?: () => void;
  /** Follows prefers-reduced-motion: the screen only fades or just disappears. */
  respectReducedMotion?: boolean;
  /** What replaces the leaving motion for reduced motion: a fade or nothing. */
  reducedMotionFallback?: 'fade' | 'none';
  /** Label announced for the screen. */
  ariaLabel?: string;
  /** Politeness of the live region. */
  ariaLive?: 'polite' | 'assertive' | 'off';
  /** Progress, from 0 to 100, at which the loading text starts to fade out. */
  textFadeThreshold?: number;
  /** Backdrop blur of the screen in pixels. */
  backdropBlur?: number;
  /** Renders your own content in place of the text or counter; it receives the progress from 0 to 100. */
  customContent?: (progress: number) => ReactNode;
  className?: string;
  /** Content shown once loading completes; it sits under the screen. */
  children?: ReactNode;
};

type Phase = 'idle' | 'loading' | 'exit';

const EXIT_MS = 1000;
const EASE = [0.76, 0, 0.24, 1];

const S = {
  root: 'relative',
  screen: 'inset-0 flex items-center justify-center overflow-hidden text-[var(--primary-foreground)] data-[position=fixed]:fixed data-[position=absolute]:absolute',
  stairs: 'absolute inset-0 grid',
  stair: 'h-full w-[calc(100%+1px)] transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)] data-[phase=exit]:data-[dir=up]:-translate-y-full data-[phase=exit]:data-[dir=down]:translate-y-full data-[reduced=true]:transition-none',
  slab: 'absolute inset-0 transition-[transform,clip-path,border-radius,opacity] duration-1000 ease-[cubic-bezier(.76,0,.24,1)] data-[reduced=true]:transition-none data-[reduced=true]:duration-300',
  curtain: 'absolute inset-y-0 w-1/2 transition-transform duration-1000 ease-[cubic-bezier(.76,0,.24,1)] data-[side=left]:left-0 data-[side=right]:right-0 data-[reduced=true]:transition-none',
  text: 'relative z-[1] max-w-[90%] px-6 text-center text-[clamp(1.75rem,6vw,4rem)] font-semibold lowercase leading-tight tracking-tight transition-opacity duration-500 data-[hidden=true]:opacity-0 data-[where=left]:mr-auto data-[where=left]:self-end data-[where=left]:pb-8 data-[where=left]:text-left',
  word: 'inline-block whitespace-pre opacity-0 blur-[10px] translate-y-3 transition-[opacity,filter,transform] duration-700 ease-out data-[on=true]:translate-y-0 data-[on=true]:opacity-100 data-[on=true]:blur-none',
  counter: 'absolute z-[1] flex items-baseline gap-2 font-bold leading-none tabular-nums tracking-tight text-[clamp(5rem,18vw,12rem)] transition-opacity duration-500 data-[hidden=true]:opacity-0 data-[place=center]:left-1/2 data-[place=center]:top-1/2 data-[place=center]:-translate-x-1/2 data-[place=center]:-translate-y-1/2 data-[place=bottom-left]:bottom-6 data-[place=bottom-left]:left-8 data-[place=top-left]:left-8 data-[place=top-left]:top-6',
  sign: 'text-[0.4em] opacity-50',
  bar: 'absolute inset-x-0 z-[1] h-1 origin-left bg-[var(--primary-foreground)] data-[at=top]:top-0 data-[at=bottom]:bottom-0',
  custom: 'relative z-[1]',
};

const query = '(prefers-reduced-motion: reduce)';
const subscribe = (notify: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
};
const reducedNow = () => window.matchMedia(query).matches;

function bezier(t: number) {
  const [x1, y1, x2, y2] = EASE;
  let lo = 0;
  let hi = 1;
  let s = t;
  for (let i = 0; i < 18; i++) {
    const x = 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s;
    if (x < t) lo = s;
    else hi = s;
    s = (lo + hi) / 2;
  }
  return 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s;
}

export function LoadScreens({
  loading = false,
  variant = 'stairs',
  position = 'absolute',
  duration = 2500,
  loadingText = 'Loading your next level experience',
  zIndex = 50,
  bgColor,
  textClassName = '',
  percentagePosition = 'center',
  showPercentageSign = true,
  percentageTextClassName = '',
  showProgressBar = true,
  progressBarPosition = 'bottom',
  stairCount = 10,
  stairsRevealFrom = 'left',
  stairsRevealDirection = 'up',
  onComplete,
  onLoadingStart,
  onLoadingComplete,
  respectReducedMotion = false,
  reducedMotionFallback = 'fade',
  ariaLabel = 'Loading content',
  ariaLive = 'polite',
  textFadeThreshold = 99,
  backdropBlur = 0,
  customContent,
  className = '',
  children,
}: LoadScreensProps) {
  const [phase, setPhase] = useState<Phase>(loading ? 'loading' : 'idle');
  const [seen, setSeen] = useState(loading);
  const [progress, setProgress] = useState(0);
  const prefersReduced = useSyncExternalStore(subscribe, reducedNow, () => false);
  const reduced = respectReducedMotion && prefersReduced;
  const calls = useRef({ onComplete, onLoadingStart, onLoadingComplete, duration });
  useEffect(() => {
    calls.current = { onComplete, onLoadingStart, onLoadingComplete, duration };
  });

  if (seen !== loading) {
    setSeen(loading);
    if (loading) {
      setPhase('loading');
      setProgress(0);
    } else if (phase === 'loading') {
      setPhase('exit');
    }
  }

  useEffect(() => {
    if (phase !== 'loading') return;
    calls.current.onLoadingStart?.();
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / Math.max(1, calls.current.duration));
      setProgress(bezier(t) * 100);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setPhase('exit');
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'exit') return;
    calls.current.onComplete?.();
    const wait = reduced ? (reducedMotionFallback === 'fade' ? 300 : 0) : EXIT_MS;
    const timer = window.setTimeout(() => {
      setPhase('idle');
      calls.current.onLoadingComplete?.();
    }, wait);
    return () => window.clearTimeout(timer);
  }, [phase, reduced, reducedMotionFallback]);

  const shown = phase !== 'idle' && !(reduced && phase === 'exit' && reducedMotionFallback === 'none');
  const exiting = phase === 'exit';
  const value = exiting ? 100 : progress;
  const textHidden = exiting || value >= textFadeThreshold;
  const fill = bgColor ?? 'var(--primary)';
  const count = Math.max(1, Math.round(stairCount));
  const words = loadingText.split(' ');
  const rank = (i: number) => {
    if (stairsRevealFrom === 'right') return count - 1 - i;
    if (stairsRevealFrom === 'center') return Math.abs(i - (count - 1) / 2) * 2;
    return i;
  };
  const maxRank = Math.max(1, count - 1);
  const data = { 'data-phase': phase, 'data-reduced': reduced };
  const textNode = (where?: 'left') => (
    <div data-slot="load-screens-text" data-hidden={textHidden} data-where={where} className={[S.text, textClassName].filter(Boolean).join(' ')}>
      {words.map((word, i) => (
        <span key={i} data-on={value > 0 && !textHidden} className={S.word} style={{ transitionDelay: `${i * 90}ms` }}>
          {word + (i < words.length - 1 ? ' ' : '')}
        </span>
      ))}
    </div>
  );
  const middle = customContent ? <div className={S.custom}>{customContent(Math.round(value))}</div> : null;

  const screenStyle: CSSProperties = {
    zIndex,
    ...(backdropBlur > 0 ? { backdropFilter: `blur(${backdropBlur}px)`, WebkitBackdropFilter: `blur(${backdropBlur}px)` } : null),
    ...(reduced && exiting ? { opacity: 0, transition: 'opacity 300ms ease' } : null),
    pointerEvents: exiting ? 'none' : 'auto',
  };

  return (
    <div data-slot="load-screens" className={[S.root, className].filter(Boolean).join(' ')}>
      {children}
      {shown ? (
        <div role="status" aria-live={ariaLive} aria-label={ariaLabel} aria-busy={!exiting} data-slot="load-screens-screen" data-variant={variant} data-position={position} {...data} className={S.screen} style={screenStyle}>
          {variant === 'stairs' ? (
            <div className={S.stairs} style={{ gridTemplateColumns: `repeat(${count}, 1fr)` }}>
              {Array.from({ length: count }, (_, i) => (
                <div key={i} {...data} data-dir={stairsRevealDirection} className={S.stair} style={{ backgroundColor: fill, transitionDelay: exiting && !reduced ? `${(rank(i) / maxRank) * 450}ms` : undefined }} />
              ))}
            </div>
          ) : null}
          {variant === 'percentage' ? <div {...data} className={S.slab} style={{ backgroundColor: fill, transform: exiting && !reduced ? 'translateY(-100%)' : undefined }} /> : null}
          {variant === 'circle' ? <div {...data} className={S.slab} style={{ backgroundColor: fill, clipPath: exiting && !reduced ? 'circle(0% at 50% 50%)' : 'circle(150% at 50% 50%)' }} /> : null}
          {variant === 'slide' ? <div {...data} className={S.slab} style={{ backgroundColor: fill, transform: exiting && !reduced ? 'translateY(-100%)' : undefined, borderRadius: exiting && !reduced ? '0 0 50% 50% / 0 0 12vw 12vw' : undefined }} /> : null}
          {variant === 'curtain'
            ? (['left', 'right'] as const).map((side) => (
                <div key={side} {...data} data-side={side} className={S.curtain} style={{ backgroundColor: fill, transform: exiting && !reduced ? `translateX(${side === 'left' ? '-100%' : '100%'})` : undefined }} />
              ))
            : null}
          {variant === 'percentage' ? (
            <>
              {middle ?? (
                <div data-slot="load-screens-counter" data-place={percentagePosition} data-hidden={textHidden} className={[S.counter, percentageTextClassName].filter(Boolean).join(' ')}>
                  <span>{Math.round(value)}</span>
                  {showPercentageSign ? <span className={S.sign}>%</span> : null}
                </div>
              )}
              {showProgressBar ? <div data-slot="load-screens-bar" data-at={progressBarPosition} className={S.bar} style={{ transform: `scaleX(${value / 100})`, opacity: textHidden ? 0 : 1 }} /> : null}
            </>
          ) : (
            middle ?? textNode(variant === 'slide' ? 'left' : undefined)
          )}
        </div>
      ) : null}
    </div>
  );
}
