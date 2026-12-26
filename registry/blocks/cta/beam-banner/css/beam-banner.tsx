'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import './beam-banner.css';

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
  root: 'pk-cta-beam-banner',
  inner: 'pk-cta-beam-banner__inner',
  card: 'pk-cta-beam-banner__card',
  pattern: 'pk-cta-beam-banner__pattern',
  glow: 'pk-cta-beam-banner__glow',
  spot: 'pk-cta-beam-banner__spot',
  beam: 'pk-cta-beam-banner__beam',
  sweepbox: 'pk-cta-beam-banner__sweepbox',
  sweep: 'pk-cta-beam-banner__sweep',
  content: 'pk-cta-beam-banner__content',
  copy: 'pk-cta-beam-banner__copy',
  title: 'pk-cta-beam-banner__title',
  word: 'pk-cta-beam-banner__word',
  text: 'pk-cta-beam-banner__text',
  actions: 'pk-cta-beam-banner__actions',
  primary: 'pk-cta-beam-banner__primary',
  arrow: 'pk-cta-beam-banner__arrow',
  secondary: 'pk-cta-beam-banner__secondary',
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
