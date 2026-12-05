'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type LiveCursorsProps = {
  /** Who is on the page: one pointer per name. */
  names?: string[];
  /** The pointers' colours, used in turn. */
  colors?: string[];
  /** How fast the pointers drift; 2 is twice as fast. */
  speed?: number;
  /** How far each pointer wanders from its spot, in pixels. */
  range?: number;
  /** The pointers' size in pixels. */
  cursorSize?: number;
  /** Show each name in a tag beside its pointer. */
  showNames?: boolean;
  /** The headline of the built-in scene. */
  heading?: string;
  /** The line under the built-in scene's headline. */
  description?: string;
  /** The built-in scene's largest width in pixels; it shrinks with a narrower container. */
  width?: number;
  /** The built-in scene's height in pixels; it grows when its content needs more. */
  height?: number;
  className?: string;
  /** The content the pointers move over. Replaces the built-in scene. */
  children?: ReactNode;
};

// Where each pointer rests, as fractions of the area: near the edges, clear of the middle.
const SPOTS = [
  [0.8, 0.22],
  [0.14, 0.68],
  [0.74, 0.82],
  [0.2, 0.16],
  [0.94, 0.56],
  [0.04, 0.4],
  [0.52, 0.06],
  [0.44, 0.94],
];

function spot(i: number) {
  const [x, y] = SPOTS[i % SPOTS.length];
  const lap = Math.floor(i / SPOTS.length);
  return [(x + lap * 0.37) % 1, (y + lap * 0.23) % 1];
}

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), Math.max(max, 0));

/** Named pointers of other people drifting over a section, as in a shared canvas. */
export function LiveCursors({
  names = ['Maya Chen', 'Leo Park', 'Ines Duarte'],
  colors = ['#f97066', '#2e90fa', '#12b76a', '#9e77ed'],
  speed = 1,
  range = 90,
  cursorSize = 22,
  showNames = true,
  heading = 'Design together, in one file',
  description = 'Everyone on the team works on the same canvas at the same time.',
  width = 720,
  height = 320,
  className,
  children,
}: LiveCursorsProps) {
  const root = useRef<HTMLDivElement>(null);
  const people = names.map((name) => name.trim()).filter(Boolean);
  const key = people.join('|');

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pointers = Array.from(el.querySelectorAll<HTMLElement>('[data-live-cursor]'));
    const timers = pointers.map(() => 0);
    const at = pointers.map(() => ({ x: 0, y: 0 }));
    const pace = Math.max(speed, 0.1);

    const wander = (i: number) => {
      const pointer = pointers[i];
      const [fx, fy] = spot(i);
      const maxX = el.clientWidth - pointer.offsetWidth;
      const maxY = el.clientHeight - pointer.offsetHeight;
      const angle = Math.random() * Math.PI * 2;
      const reach = range * (0.35 + Math.random() * 0.65);
      const x = clamp(fx * maxX + Math.cos(angle) * reach, maxX) - fx * maxX;
      const y = clamp(fy * maxY + Math.sin(angle) * reach, maxY) - fy * maxY;
      const ms = Math.max(700, Math.hypot(x - at[i].x, y - at[i].y) * 11) / pace;
      at[i] = { x, y };
      pointer.style.transitionDuration = `${ms}ms`;
      pointer.style.translate = `${x}px ${y}px`;
      timers[i] = window.setTimeout(() => wander(i), ms + (200 + Math.random() * 1400) / pace);
    };
    const stop = () => timers.forEach((id) => window.clearTimeout(id));

    // Drifts only while on screen.
    const io = new IntersectionObserver(([entry]) => {
      stop();
      if (entry.isIntersecting) pointers.forEach((_, i) => (timers[i] = window.setTimeout(() => wander(i), i * 280)));
    });
    io.observe(el);
    return () => {
      io.disconnect();
      stop();
    };
  }, [key, speed, range, cursorSize, showNames]);

  return (
    <div ref={root} data-slot="live-cursors" className={cn('relative w-full', className)}>
      {children ?? (
        <div
          className="mx-auto flex min-h-[var(--lc-height)] w-[var(--lc-width)] max-w-full flex-col items-center justify-center gap-3 px-6 py-12 text-center"
          style={{ '--lc-width': `${width}px`, '--lc-height': `${height}px` } as CSSProperties}
        >
          {heading.trim() && <p className="max-w-xl text-3xl font-semibold tracking-tight text-balance text-foreground">{heading}</p>}
          {description.trim() && <p className="max-w-md text-muted-foreground">{description}</p>}
        </div>
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-10">
        {people.map((name, i) => {
          const [fx, fy] = spot(i);
          const color = colors[i % colors.length] ?? 'currentColor';
          return (
            <div
              key={i}
              data-live-cursor
              className="absolute flex flex-col items-start transition-[translate] ease-[cubic-bezier(.45,0,.25,1)] will-change-[translate]"
              style={{ left: `${fx * 100}%`, top: `${fy * 100}%`, transform: `translate(${-fx * 100}%, ${-fy * 100}%)` }}
            >
              <svg viewBox="0 0 24 24" width={cursorSize} height={cursorSize} className="block">
                <path d="M4 3l16 7.5-7 2.2L10.5 20z" fill={color} stroke="var(--background)" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
              {showNames && (
                <span
                  className="rounded-md px-[0.6em] py-[0.4em] leading-none font-medium whitespace-nowrap text-white"
                  style={{
                    backgroundColor: color,
                    marginLeft: cursorSize * 0.7,
                    marginTop: -cursorSize * 0.15,
                    fontSize: Math.max(11, cursorSize * 0.55),
                  }}
                >
                  {name}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
