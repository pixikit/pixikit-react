'use client';

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ScanlineProps = {
  /** The band's colour. */
  color?: string;
  /** Seconds for one sweep. */
  duration?: number;
  /** Seconds the band rests between two sweeps. */
  delay?: number;
  /** The band's size, in % of the wrapper's height (or width when it sweeps sideways). */
  bandSize?: number;
  /** How strong the band is, from 0 to 1. */
  opacity?: number;
  /** How soft the band's glow is, in pixels of blur. */
  blur?: number;
  /** Sweep all the time, or only while the pointer is over it or something inside has focus. */
  trigger?: 'always' | 'hover';
  /** The way the band sweeps. */
  direction?: 'down' | 'up' | 'left' | 'right';
  /** An even pace, or slow at both ends. */
  easing?: 'linear' | 'ease-in-out';
  /** The widest it grows, in pixels; it never overflows a narrower container. Left out, it sizes to its content. */
  width?: number;
  /** Its minimum height in pixels. Left out, it is as tall as its content. */
  height?: number;
  /** The terminal lines shown when there are no children: `$ ` starts a command, `✓ ` a check. */
  lines?: string[];
  className?: string;
  children?: ReactNode;
};

const KEYFRAMES =
  '@keyframes pk-scanline-sweep-y{from{transform:translateY(-100%)}to{transform:translateY(var(--pk-scanline-travel))}}@keyframes pk-scanline-sweep-x{from{transform:translateX(-100%)}to{transform:translateX(var(--pk-scanline-travel))}}';

const LINES = ['$ npm run build', '✓ compiled', '✓ pages ready', 'done in 1.2s'];

/** Where the band's bright leading edge sits for each direction, and which way its glow fades. */
const EDGES = {
  down: { edge: 'inset-x-0 bottom-0 h-0.5', fade: 'to bottom' },
  up: { edge: 'inset-x-0 top-0 h-0.5', fade: 'to top' },
  right: { edge: 'inset-y-0 right-0 w-0.5', fade: 'to right' },
  left: { edge: 'inset-y-0 left-0 w-0.5', fade: 'to left' },
} as const;

const SWEEP = {
  always: {
    y: 'animate-[pk-scanline-sweep-y_var(--pk-scanline-duration)_var(--pk-scanline-easing)_var(--pk-scanline-count)_both]',
    x: 'animate-[pk-scanline-sweep-x_var(--pk-scanline-duration)_var(--pk-scanline-easing)_var(--pk-scanline-count)_both]',
  },
  hover: {
    y: 'opacity-0 group-hover/scanline:opacity-100 group-focus-within/scanline:opacity-100 group-hover/scanline:animate-[pk-scanline-sweep-y_var(--pk-scanline-duration)_var(--pk-scanline-easing)_var(--pk-scanline-count)_both] group-focus-within/scanline:animate-[pk-scanline-sweep-y_var(--pk-scanline-duration)_var(--pk-scanline-easing)_var(--pk-scanline-count)_both]',
    x: 'opacity-0 group-hover/scanline:opacity-100 group-focus-within/scanline:opacity-100 group-hover/scanline:animate-[pk-scanline-sweep-x_var(--pk-scanline-duration)_var(--pk-scanline-easing)_var(--pk-scanline-count)_both] group-focus-within/scanline:animate-[pk-scanline-sweep-x_var(--pk-scanline-duration)_var(--pk-scanline-easing)_var(--pk-scanline-count)_both]',
  },
} as const;

/** The default content: a small terminal, one line per entry. */
function Terminal({ lines }: { lines: string[] }) {
  return (
    <div className="grid content-center bg-neutral-950 px-8 py-6 font-mono text-base leading-8 text-neutral-300">
      {lines.map((line, i) =>
        line.startsWith('$ ') ? (
          <div key={i}>
            <span className="text-neutral-400">$</span> {line.slice(2)}
          </div>
        ) : line.startsWith('✓ ') ? (
          <div key={i}>
            <span className="text-green-400">✓</span> {line.slice(2)}
          </div>
        ) : (
          <div key={i} className="text-neutral-400">
            {line}
          </div>
        ),
      )}
    </div>
  );
}

/** A wrapper that sweeps a glowing band of light across its children, like a scan. */
export function Scanline({
  color = '#7c3aed',
  duration = 1.8,
  delay = 0.8,
  bandSize = 40,
  opacity = 0.9,
  blur = 12,
  trigger = 'always',
  direction = 'down',
  easing = 'ease-in-out',
  width,
  height,
  lines = ['$ npm run build', '✓ compiled', '✓ pages ready', 'done in 1.2s'],
  className,
  children,
}: ScanlineProps) {
  const [sweep, setSweep] = useState(0);
  const [ended, setEnded] = useState(false);
  const example = children === undefined || children === null;
  const w = width ?? (example ? 520 : undefined);
  const h = height ?? (example ? 260 : undefined);
  const size = Math.min(100, Math.max(1, bandSize));
  const sideways = direction === 'left' || direction === 'right';
  const rest = Math.max(0, delay);
  const given = lines.filter((line) => line.trim());

  // Each sweep runs once, then the band starts again after the delay.
  useEffect(() => {
    if (!ended) return;
    const id = setTimeout(() => {
      setEnded(false);
      setSweep((n) => n + 1);
    }, rest * 1000);
    return () => clearTimeout(id);
  }, [ended, rest]);

  return (
    <div
      data-slot="scanline"
      className={cn(
        'group/scanline relative isolate overflow-hidden rounded-xl',
        w !== undefined && 'w-[min(100%,var(--pk-scanline-width))]',
        h !== undefined && 'grid min-h-[var(--pk-scanline-height)]',
        className,
      )}
      style={
        {
          '--pk-scanline-width': w !== undefined ? `${w}px` : undefined,
          '--pk-scanline-height': h !== undefined ? `${h}px` : undefined,
        } as CSSProperties
      }
    >
      <style>{KEYFRAMES}</style>
      {example ? <Terminal lines={given.length ? given : LINES} /> : children}
      <span
        key={sweep}
        aria-hidden
        onAnimationEnd={rest > 0 ? () => setEnded(true) : undefined}
        className={cn(
          'pointer-events-none absolute left-0 top-0 z-10 motion-reduce:hidden',
          sideways ? 'bottom-0' : 'right-0',
          SWEEP[trigger][sideways ? 'x' : 'y'],
        )}
        style={
          {
            [sideways ? 'width' : 'height']: `${size}%`,
            animationDirection: direction === 'up' || direction === 'left' ? 'reverse' : 'normal',
            '--pk-scanline-duration': `${Math.max(duration, 0.1)}s`,
            '--pk-scanline-easing': easing,
            '--pk-scanline-count': rest > 0 ? '1' : 'infinite',
            '--pk-scanline-travel': `${(100 / size) * 100}%`,
          } as CSSProperties
        }
      >
        <span
          className="absolute inset-0"
          style={{
            opacity,
            filter: blur > 0 ? `blur(${blur}px)` : undefined,
            background: `linear-gradient(${EDGES[direction].fade}, transparent, color-mix(in oklab, ${color} 60%, transparent))`,
          }}
        />
        <span
          className={cn('absolute', EDGES[direction].edge)}
          style={{ opacity, background: color, boxShadow: `0 0 ${Math.max(4, blur)}px ${color}` }}
        />
      </span>
    </div>
  );
}
