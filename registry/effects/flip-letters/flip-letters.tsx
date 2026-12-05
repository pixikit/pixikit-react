'use client';

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type FlipLettersAnimation = { type?: 'spring' | 'tween'; damping?: number; stiffness?: number; duration?: number };

export type FlipLettersProps = {
  /** The text, when it is not passed as children. */
  text?: string;
  /** The text as children. Only plain text is split into letters. */
  children?: ReactNode;
  /** The element the text renders as. */
  as?: ElementType;
  className?: string;
  /** Classes for the face each letter shows at rest. */
  frontFaceClassName?: string;
  /** Classes for the face that turns in. */
  backFaceClassName?: string;
  /** The delay between one letter and the next, in seconds. */
  staggerInterval?: number;
  /** Where the flip starts: the first or last letter, the centre, a random order, or a letter index. */
  staggerOrigin?: 'first' | 'last' | 'center' | 'random' | number;
  /** How a letter turns: a spring with damping and stiffness, or a tween that takes duration seconds. */
  animation?: FlipLettersAnimation;
  /** The side the new face turns in toward. */
  flipDirection?: 'top' | 'bottom';
  /** Plays once when the text scrolls into view. */
  playOnScroll?: boolean;
  /** How much of the text must be in view before it plays, 0 to 1. */
  scrollThreshold?: number;
  /** Blurs each letter while it turns. */
  blur?: boolean;
  /** The strongest blur, in pixels. */
  blurAmount?: number;
  /** The length of a timed flip, in seconds. */
  duration?: number;
  /** Called when a flip starts. */
  onAnimationStart?: () => void;
  /** Called when every letter has landed. */
  onAnimationComplete?: () => void;
  /** Skips the motion for visitors who ask for reduced motion. */
  respectReducedMotion?: boolean;
  style?: CSSProperties;
};

/** Text whose letters roll over in 3D on hover, one after another, to show a fresh copy of themselves. */
export function FlipLetters({
  text,
  children,
  as = 'p',
  className,
  frontFaceClassName = '',
  backFaceClassName = '',
  staggerInterval = 0.05,
  staggerOrigin = 'first',
  animation = { type: 'spring', damping: 30, stiffness: 300 },
  flipDirection = 'top',
  playOnScroll = false,
  scrollThreshold = 0.1,
  blur = false,
  blurAmount = 4,
  duration = 0.6,
  onAnimationStart,
  onAnimationComplete,
  respectReducedMotion = true,
  style,
}: FlipLettersProps) {
  const Tag = as as 'p';
  const label = text ?? (typeof children === 'string' || typeof children === 'number' ? String(children) : '');
  const root = useRef<HTMLParagraphElement>(null);
  const live = useRef({ staggerInterval, staggerOrigin, animation, flipDirection, blur, blurAmount, duration, onAnimationStart, onAnimationComplete, respectReducedMotion });
  useEffect(() => {
    live.current = { staggerInterval, staggerOrigin, animation, flipDirection, blur, blurAmount, duration, onAnimationStart, onAnimationComplete, respectReducedMotion };
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const letters = Array.from(el.querySelectorAll<HTMLElement>('[data-letter]'));
    const n = letters.length;
    if (!n) return;
    let frame = 0;
    let playing = false;

    // Faces sit on a box as deep as the line is tall.
    const setup = () => {
      const sign = live.current.flipDirection === 'top' ? 1 : -1;
      for (const letter of letters) {
        const half = letter.offsetHeight / 2;
        const cube = letter.firstElementChild as HTMLElement;
        const [front, back] = Array.from(cube.children) as HTMLElement[];
        front.style.transform = `translateZ(${half}px)`;
        back.style.transform = `rotateX(${-sign * 90}deg) translateZ(${half}px)`;
        cube.style.transform = `translateZ(${-half}px)`;
        letter.style.filter = '';
      }
    };
    setup();

    const play = () => {
      const o = live.current;
      if (playing) return;
      if (o.respectReducedMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      playing = true;
      o.onAnimationStart?.();
      const origin = o.staggerOrigin;
      const rank = letters.map((_, i) => {
        if (origin === 'last') return n - 1 - i;
        if (origin === 'center') return Math.abs(i - (n - 1) / 2);
        if (origin === 'random') return Math.random() * n;
        if (typeof origin === 'number') return Math.abs(i - origin);
        return i;
      });
      const pos = new Float32Array(n);
      const vel = new Float32Array(n);
      const sign = o.flipDirection === 'top' ? 1 : -1;
      const start = performance.now();
      let last = start;
      const tick = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.034);
        last = now;
        let done = true;
        for (let i = 0; i < n; i++) {
          const since = (now - start) / 1000 - rank[i] * o.staggerInterval;
          if (since < 0) {
            done = false;
            continue;
          }
          if (o.animation.type === 'tween') {
            const t = Math.min(1, since / Math.max(o.animation.duration ?? o.duration, 0.01));
            pos[i] = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
          } else {
            // Two half steps keep a stiff spring stable.
            for (let s = 0; s < 2; s++) {
              vel[i] += ((o.animation.stiffness ?? 300) * (1 - pos[i]) - (o.animation.damping ?? 30) * vel[i]) * (dt / 2);
              pos[i] += vel[i] * (dt / 2);
            }
            if (Math.abs(1 - pos[i]) < 0.002 && Math.abs(vel[i]) < 0.02) pos[i] = 1;
          }
          if (pos[i] !== 1) done = false;
          const cube = letters[i].firstElementChild as HTMLElement;
          const half = letters[i].offsetHeight / 2;
          cube.style.transform = `translateZ(${-half}px) rotateX(${(sign * pos[i] * 90).toFixed(2)}deg)`;
          const haze = o.blur ? Math.sin(Math.min(1, Math.max(0, pos[i])) * Math.PI) * o.blurAmount : 0;
          // A filter on the box itself would flatten its faces.
          letters[i].style.filter = haze > 0.05 ? `blur(${haze.toFixed(2)}px)` : '';
        }
        if (done) {
          setup();
          playing = false;
          o.onAnimationComplete?.();
          return;
        }
        frame = requestAnimationFrame(tick);
      };
      setup();
      frame = requestAnimationFrame(tick);
    };

    el.addEventListener('pointerenter', play);
    el.addEventListener('focus', play);
    let io: IntersectionObserver | null = null;
    if (playOnScroll) {
      io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) play();
        },
        { threshold: Math.min(1, Math.max(0, scrollThreshold)) },
      );
      io.observe(el);
    }
    return () => {
      el.removeEventListener('pointerenter', play);
      el.removeEventListener('focus', play);
      io?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [label, playOnScroll, scrollThreshold]);

  return (
    <Tag data-slot="flip-letters" ref={root} aria-label={label} className={cn('inline-block cursor-default select-none whitespace-pre-wrap text-6xl font-bold leading-tight tracking-tight', className)} style={style}>
      {label.split(/(\s+)/).map((word, w) =>
        /^\s+$/.test(word) ? (
          word
        ) : (
          <span key={w} aria-hidden="true" className="inline-block whitespace-nowrap">
            {Array.from(word).map((char, i) => (
              <span key={i} data-letter="" className="relative inline-block [perspective:600px]">
                <span className="relative inline-block [transform-style:preserve-3d] will-change-transform">
                  <span className={['inline-block [backface-visibility:hidden]', frontFaceClassName].filter(Boolean).join(' ')}>{char}</span>
                  <span className={['absolute inset-0 inline-block [backface-visibility:hidden]', backFaceClassName].filter(Boolean).join(' ')}>{char}</span>
                </span>
              </span>
            ))}
          </span>
        ),
      )}
    </Tag>
  );
}
