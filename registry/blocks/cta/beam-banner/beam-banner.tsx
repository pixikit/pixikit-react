'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';

export type BeamBannerLink = {
  /** The text of the button. */
  label: string;
  /** Where the button goes. */
  href: string;
};

export type BeamBannerProps = {
  /** The heading of the banner. Its words rise in one by one. */
  heading?: string;
  /** One line under the heading. Leave empty for none. */
  text?: string;
  /** The main button. Null hides it. */
  primary?: BeamBannerLink | null;
  /** The second button. Null hides it. */
  secondary?: BeamBannerLink | null;
  /** Centred, or text on the left and buttons on the right in a wide container. */
  align?: 'center' | 'split';
  /** A light beam runs around the border of the card. */
  beam?: boolean;
  /** Seconds the beam takes for one lap. */
  beamSpeed?: number;
  /** A faint pattern behind the content that fades towards the edges. */
  pattern?: 'dots' | 'grid' | 'none';
  /** A card in the theme's card colour, or an inverted one. */
  tone?: 'card' | 'inverse';
  className?: string;
};

const S = {
  root: '@container w-full',
  inner: 'mx-auto box-border w-full max-w-6xl px-4 py-12 @xl:px-6 @3xl:py-16',
  card: 'group/card relative isolate overflow-hidden rounded-2xl border border-solid border-[var(--border)] bg-[var(--card)] text-[color:var(--foreground)] data-[tone=inverse]:border-[color-mix(in_oklab,var(--background)_20%,var(--foreground))] data-[tone=inverse]:bg-[var(--foreground)] data-[tone=inverse]:text-[color:var(--background)]',
  pattern: 'pointer-events-none absolute inset-0 z-0 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)] data-[pattern=dots]:[background-image:radial-gradient(color-mix(in_oklab,currentColor_22%,transparent)_1px,transparent_1px)] data-[pattern=dots]:[background-size:16px_16px] data-[pattern=grid]:[background-image:linear-gradient(color-mix(in_oklab,currentColor_12%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_oklab,currentColor_12%,transparent)_1px,transparent_1px)] data-[pattern=grid]:[background-size:32px_32px]',
  glow: 'pointer-events-none absolute inset-0 z-0 opacity-50 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [background:radial-gradient(60%_90%_at_50%_0%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent)] group-data-[hot=true]/card:opacity-100 motion-reduce:transition-none',
  spot: 'pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 [background:radial-gradient(18rem_circle_at_var(--x,50%)_var(--y,50%),color-mix(in_oklab,var(--primary)_14%,transparent),transparent_70%)] group-data-[on=true]/card:opacity-100 motion-reduce:hidden',
  beam: 'pointer-events-none absolute inset-0 z-[2] box-border overflow-hidden rounded-[inherit] p-[1.5px] [mask-image:linear-gradient(black,black),linear-gradient(black,black)] [mask-clip:content-box,border-box] [mask-origin:content-box,border-box] [mask-composite:exclude] [-webkit-mask-composite:xor]',
  sweepbox: 'absolute left-1/2 top-1/2 aspect-square w-[200cqw] [scale:1_var(--bb-ar,0.3)] [translate:-50%_-50%]',
  sweep: 'block size-full [background:conic-gradient(from_-24deg,transparent_0deg,color-mix(in_oklab,var(--primary)_55%,transparent)_16deg,var(--primary)_24deg,color-mix(in_oklab,var(--primary)_55%,transparent)_32deg,transparent_48deg,transparent_360deg)]',
  content: 'relative z-[1] flex flex-col items-center gap-6 px-6 py-12 text-center @3xl:px-12 @3xl:py-14 @3xl:data-[align=split]:flex-row @3xl:data-[align=split]:justify-between @3xl:data-[align=split]:gap-10 @3xl:data-[align=split]:text-left',
  copy: 'flex min-w-0 max-w-2xl flex-col items-center gap-3 @3xl:data-[align=split]:items-start',
  title: 'm-0 text-balance text-3xl font-semibold leading-tight tracking-tight @3xl:text-4xl',
  word: 'inline-block translate-y-[0.6em] opacity-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[seen=true]/card:translate-y-0 group-data-[seen=true]/card:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none',
  text: 'm-0 max-w-xl text-pretty text-base text-[color:var(--muted-foreground)] group-data-[tone=inverse]/card:text-[color:color-mix(in_oklab,var(--background)_72%,transparent)]',
  actions: 'flex translate-y-2 flex-wrap items-center justify-center gap-3 opacity-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[seen=true]/card:translate-y-0 group-data-[seen=true]/card:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none @3xl:data-[align=split]:shrink-0',
  primary: 'group/btn inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-solid border-transparent bg-[var(--primary)] px-5 text-sm font-medium text-[color:var(--primary-foreground)] no-underline transition-opacity duration-200 hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] motion-reduce:transition-none',
  arrow: 'size-4 transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] group-hover/btn:translate-x-[3px] group-focus-visible/btn:translate-x-[3px] motion-reduce:transition-none',
  secondary: 'inline-flex h-11 items-center justify-center rounded-lg border border-solid border-[var(--border)] bg-transparent px-5 text-sm font-medium text-inherit no-underline transition-colors duration-200 hover:bg-[var(--muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] group-data-[tone=inverse]/card:border-[color-mix(in_oklab,var(--background)_30%,transparent)] group-data-[tone=inverse]/card:hover:bg-[color-mix(in_oklab,var(--background)_12%,transparent)] motion-reduce:transition-none',
};

const BOOST = 3;

/** A closing call-to-action card with a light beam that runs around its border, a pointer spotlight and words that rise in. */
export function BeamBanner({
  heading = 'Ready to ship your next release?',
  text = 'Start free today and bring the whole team along in minutes.',
  primary = { label: 'Create your workspace', href: '#' },
  secondary = { label: 'Talk to us', href: '#' },
  align = 'center',
  beam = true,
  beamSpeed = 8,
  pattern = 'dots',
  tone = 'card',
  className,
}: BeamBannerProps) {
  const card = useRef<HTMLDivElement>(null);
  const sweep = useRef<HTMLDivElement>(null);
  const lap = useRef<Animation | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const box = card.current;
    if (!box) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const spin = sweep.current;
    const run = beam && !still && spin ? spin.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: Math.max(1, beamSpeed) * 1000, iterations: Infinity }) : null;
    run?.pause();
    lap.current = run;
    let visible = false;
    const sync = () => {
      if (!run) return;
      if (visible && !document.hidden) run.play();
      else run.pause();
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) setSeen(true);
        sync();
      },
      { threshold: 0.1 },
    );
    observer.observe(box);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      run?.cancel();
      lap.current = null;
    };
  }, [beam, beamSpeed]);

  useEffect(() => {
    const box = card.current;
    if (!box) return;
    const measure = () => box.style.setProperty('--bb-ar', String(box.clientHeight / Math.max(1, box.clientWidth)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--x', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--y', `${event.clientY - rect.top}px`);
    event.currentTarget.dataset.on = 'true';
  };
  const onLeave = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.dataset.on = 'false';
  };
  const heat = (hot: boolean) => {
    if (card.current) card.current.dataset.hot = String(hot);
    if (lap.current) lap.current.playbackRate = hot ? BOOST : 1;
  };

  const words = heading.split(/\s+/).filter(Boolean);
  const actionDelay = `${words.length * 60 + 120}ms`;

  return (
    <section data-slot="cta-beam-banner" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        <div ref={card} data-seen={seen} data-tone={tone} data-hot="false" data-on="false" onPointerMove={onMove} onPointerLeave={onLeave} className={S.card}>
          {pattern !== 'none' && <span aria-hidden="true" data-pattern={pattern} className={S.pattern} />}
          <span aria-hidden="true" className={S.glow} />
          <span aria-hidden="true" className={S.spot} />
          {beam && (
            <span aria-hidden="true" className={S.beam}>
              <span className={S.sweepbox}>
                <span ref={sweep} className={S.sweep} />
              </span>
            </span>
          )}
          <div data-align={align} className={S.content}>
            <div data-align={align} className={S.copy}>
              {heading && (
                <h2 className={S.title}>
                  {words.map((word, i) => (
                    <span key={i}>
                      <span className={S.word} style={{ transitionDelay: seen ? `${i * 60}ms` : '0ms' }}>
                        {word}
                      </span>
                      {i < words.length - 1 ? ' ' : ''}
                    </span>
                  ))}
                </h2>
              )}
              {text && <p className={S.text}>{text}</p>}
            </div>
            {(primary || secondary) && (
              <div data-align={align} className={S.actions} style={{ transitionDelay: seen ? actionDelay : '0ms' }}>
                {primary && (
                  <a href={primary.href} onPointerEnter={() => heat(true)} onPointerLeave={() => heat(false)} onFocus={() => heat(true)} onBlur={() => heat(false)} className={S.primary}>
                    {primary.label}
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={S.arrow}>
                      <path d="M3.5 8h9M8.5 4l4 4-4 4" />
                    </svg>
                  </a>
                )}
                {secondary && (
                  <a href={secondary.href} className={S.secondary}>
                    {secondary.label}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
