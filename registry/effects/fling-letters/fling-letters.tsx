'use client';

import { useEffect, useRef, type CSSProperties, type ElementType } from 'react';
import { cn } from '@/lib/utils';

export type FlingLettersProps = {
  /** The text to render. Each letter can be flung on its own. */
  text: string;
  className?: string;
  /** The element the text renders as. */
  as?: ElementType;
  /** How far a hovered letter is thrown, in pixels. */
  velocity?: number;
  /** The largest turn a thrown letter makes, in degrees. */
  rotation?: number;
  /** The size of a letter while it is thrown, relative to its own size. */
  scale?: number;
  /** How long a thrown letter rests at the end of its throw before it comes back, in seconds. */
  returnAfter?: number;
  /** How long the throw and the return each take, in seconds. */
  duration?: number;
  style?: CSSProperties;
};

/** A line of text whose letters fly off when the pointer touches them, then drop back into place. */
export function FlingLetters({
  text,
  className,
  as = 'h1',
  velocity = 200,
  rotation = 90,
  scale = 1,
  returnAfter = 1,
  duration = 2,
  style,
}: FlingLettersProps) {
  const Tag = as as 'h1';
  const root = useRef<HTMLHeadingElement>(null);
  const live = useRef({ velocity, rotation, scale, returnAfter, duration });
  useEffect(() => {
    live.current = { velocity, rotation, scale, returnAfter, duration };
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timers = new Map<HTMLElement, number>();
    const fling = (event: PointerEvent) => {
      const letter = (event.target as HTMLElement).closest<HTMLElement>('[data-letter]');
      if (!letter || timers.has(letter)) return;
      const o = live.current;
      // Thrown upward, fanned out to either side.
      const spread = (Math.random() - 0.5) * 1.9;
      const far = o.velocity * (0.45 + Math.random() * 0.55);
      const x = Math.sin(spread) * far;
      const y = -Math.cos(spread) * far;
      const turn = (Math.random() * 2 - 1) * o.rotation;
      const out = Math.max(0.05, o.duration);
      letter.style.transition = `transform ${out}s cubic-bezier(0.16, 1, 0.3, 1)`;
      letter.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${o.scale})`;
      const back = window.setTimeout(() => {
        letter.style.transition = `transform ${out}s cubic-bezier(0.65, 0, 0.35, 1)`;
        letter.style.transform = '';
        const done = window.setTimeout(() => timers.delete(letter), out * 1000);
        timers.set(letter, done);
      }, (out + Math.max(0, o.returnAfter)) * 1000);
      timers.set(letter, back);
    };
    el.addEventListener('pointerover', fling);
    return () => {
      el.removeEventListener('pointerover', fling);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [text]);

  return (
    <Tag data-slot="fling-letters" ref={root} aria-label={text} className={cn('inline-block cursor-default select-none whitespace-pre-wrap text-5xl font-semibold leading-tight tracking-tight', className)} style={style}>
      {text.split(/(\s+)/).map((word, w) =>
        /^\s+$/.test(word) ? (
          word
        ) : (
          <span key={w} aria-hidden="true" className="inline-block whitespace-nowrap">
            {Array.from(word).map((char, i) => (
              <span key={i} data-letter="" className="inline-block will-change-transform">
                {char}
              </span>
            ))}
          </span>
        ),
      )}
    </Tag>
  );
}
