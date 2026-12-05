'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type CursorTextTrailProps = {
  /** The text or emoji the trail is made of. */
  text?: string;
  /** Stamp leaves copies along the path, chain makes copies follow each other like a snake, ribbon lays the letters along the path. */
  mode?: 'stamp' | 'chain' | 'ribbon';
  /** The distance between copies, in pixels. In ribbon mode, extra space between letters. */
  spacing?: number;
  /** The most copies shown at once in stamp and chain modes. */
  maxPoints?: number;
  /** The colour of the text. */
  color?: string;
  /** The font size, in pixels. */
  fontSize?: number;
  /** The font weight. */
  fontWeight?: number | string;
  /** The font family. */
  fontFamily?: string;
  /** How much smaller the trail gets toward its end, 0 to 1. */
  shrink?: number;
  /** How much the trail fades toward its end, 0 to 1. */
  fade?: number;
  /** Softens the path the trail follows, 0 to 1. Higher values lag a little behind the pointer. */
  smoothing?: number;
  /** Turns the text to face the direction the pointer moves. */
  followMouseDirection?: boolean;
  /** Lets stamped copies sway gently, and makes chains and ribbons ripple. */
  randomFloat?: boolean;
  /** Makes new copies pop in with a little overshoot. */
  popIn?: boolean;
  /** Keeps copies from turning upside down when the pointer moves left. */
  keepUpright?: boolean;
  /** How long a stamped copy takes to shrink away, in seconds. */
  exitDuration?: number;
  /** How quickly the trail pulls back once the pointer stops, in milliseconds per copy. */
  removalInterval?: number;
  /** Hides the system cursor over the element. */
  hideCursor?: boolean;
  /** Content shown inside the area, under the trail. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

type Stamp = { x: number; y: number; angle: number; born: number; died: number; phase: number };

/** A trail of text that follows the pointer: stamped copies along the path, a chain that snakes behind it, or letters laid out as a ribbon. */
export function CursorTextTrail({
  text = 'Hello',
  mode = 'stamp',
  spacing = 88,
  maxPoints = 7,
  color = 'currentColor',
  fontSize = 28,
  fontWeight = 600,
  fontFamily = 'inherit',
  shrink = 0.5,
  fade = 0.6,
  smoothing = 0.3,
  followMouseDirection = true,
  randomFloat = true,
  popIn = true,
  keepUpright = true,
  exitDuration = 0.5,
  removalInterval = 30,
  hideCursor = false,
  children,
  className,
  style,
}: CursorTextTrailProps) {
  const root = useRef<HTMLDivElement>(null);
  const letters = Array.from(text);
  const count = mode === 'ribbon' ? letters.length : Math.max(1, Math.min(40, Math.round(maxPoints)));
  const pool = mode === 'stamp' ? count + 8 : count;
  const live = useRef({ spacing, shrink, fade, smoothing, followMouseDirection, randomFloat, popIn, keepUpright, exitDuration, removalInterval });
  useEffect(() => {
    live.current = { spacing, shrink, fade, smoothing, followMouseDirection, randomFloat, popIn, keepUpright, exitDuration, removalInterval };
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const copies = Array.from(el.querySelectorAll<HTMLElement>('[data-copy]'));
    const n = copies.length;
    const cap = mode === 'stamp' ? Math.max(1, n - 8) : n;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stamps: Stamp[] = [];
    const chain = new Float32Array(n * 2);
    const path: number[] = [];
    const widths = copies.map((c) => c.offsetWidth);
    const target = [0, 0];
    const head = [0, 0];
    let heading = 0;
    let inside = false;
    let placed = false;
    let frame = 0;
    let last = 0;
    let clock = 0;
    let moved = -10;
    let removed = 0;
    let presence = 0;

    const hide = () => {
      for (const copy of copies) copy.style.opacity = '0';
    };
    const place = (copy: HTMLElement, x: number, y: number, angle: number, scale: number, opacity: number) => {
      copy.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${angle}rad) scale(${scale})`;
      copy.style.opacity = String(opacity);
    };

    const tick = (now: number) => {
      const o = live.current;
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      clock += dt;
      const follow = 1 - Math.pow(Math.min(0.97, Math.max(0, o.smoothing)) * 0.9, dt * 60);
      const px = head[0];
      const py = head[1];
      head[0] += (target[0] - head[0]) * follow;
      head[1] += (target[1] - head[1]) * follow;
      const step = Math.hypot(head[0] - px, head[1] - py);
      if (step > 0.3) heading = Math.atan2(head[1] - py, head[0] - px);
      const idle = clock - moved > 0.12 || !inside;
      presence += ((idle ? 0 : 1) - presence) * (1 - Math.pow(idle ? 0.02 : 0.0001, dt));
      const tilt = (angle: number) => {
        if (!o.followMouseDirection) return 0;
        if (o.keepUpright && Math.abs(angle) > Math.PI / 2) return angle + Math.PI;
        return angle;
      };

      if (mode === 'stamp') {
        const every = Math.max(8, o.spacing);
        for (let k = 0; k < 40 && inside && !idle; k++) {
          const newest = stamps[stamps.length - 1];
          const far = newest ? Math.hypot(head[0] - newest.x, head[1] - newest.y) : 0;
          if (newest && far < every) break;
          const t = newest ? every / far : 1;
          const x = newest ? newest.x + (head[0] - newest.x) * t : head[0];
          const y = newest ? newest.y + (head[1] - newest.y) * t : head[1];
          stamps.push({ x, y, angle: tilt(heading), born: clock, died: -1, phase: Math.random() * 6.283 });
        }
        const alive = stamps.filter((s) => s.died < 0);
        for (let i = 0; i < alive.length - cap; i++) alive[i].died = clock;
        if (idle && clock - removed > o.removalInterval / 1000) {
          const oldest = stamps.find((s) => s.died < 0);
          if (oldest) oldest.died = clock;
          removed = clock;
        }
        while (stamps.length && stamps[0].died >= 0 && clock - stamps[0].died > o.exitDuration) stamps.shift();
        while (stamps.length > n) stamps.shift();
        for (let i = 0; i < n; i++) {
          const s = stamps[stamps.length - 1 - i];
          if (!s) {
            copies[i].style.opacity = '0';
            continue;
          }
          const k = cap > 1 ? Math.min(1, i / (cap - 1)) : 0;
          const age = clock - s.born;
          let scale = 1 - o.shrink * k;
          let opacity = 1 - o.fade * k;
          if (o.popIn && age < 0.28) {
            const p = age / 0.28;
            scale *= 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
            opacity *= Math.min(1, p * 3);
          } else if (!o.popIn) opacity *= Math.min(1, age / 0.15);
          if (s.died >= 0) {
            const out = Math.min(1, (clock - s.died) / Math.max(o.exitDuration, 0.01));
            scale *= 1 - out;
            opacity *= 1 - out;
          }
          const sway = o.randomFloat ? Math.sin(clock * 2.2 + s.phase) : 0;
          place(copies[i], s.x + sway * 3, s.y + Math.cos(clock * 1.7 + s.phase) * (o.randomFloat ? 4 : 0), s.angle + sway * 0.05, Math.max(0, scale), Math.max(0, opacity));
        }
      } else if (mode === 'chain') {
        let fx = head[0];
        let fy = head[1];
        const gap = Math.max(4, o.spacing) * presence;
        for (let i = 0; i < n; i++) {
          let x = chain[i * 2];
          let y = chain[i * 2 + 1];
          const dx = x - fx;
          const dy = y - fy;
          const d = Math.hypot(dx, dy) || 1;
          const reach = i === 0 ? 0 : gap;
          if (d > reach) {
            x = fx + (dx / d) * reach;
            y = fy + (dy / d) * reach;
          }
          chain[i * 2] = x;
          chain[i * 2 + 1] = y;
          const k = n > 1 ? i / (n - 1) : 0;
          const wave = o.randomFloat ? Math.sin(clock * 4 - i * 0.8) * 4 * presence : 0;
          const angle = i === 0 ? heading : Math.atan2(fy - y, fx - x);
          place(copies[i], x - Math.sin(angle) * wave, y + Math.cos(angle) * wave, tilt(angle), (1 - o.shrink * k) * (o.popIn ? 0.6 + 0.4 * presence : 1), (1 - o.fade * k) * Math.min(1, presence * 1.4));
          fx = x;
          fy = y;
        }
      } else {
        if (!path.length || Math.hypot(head[0] - path[0], head[1] - path[1]) > 3) path.unshift(head[0], head[1]);
        if (path.length > 1200) path.length = 1200;
        let walked = 0;
        let seg = 0;
        let along = 0;
        for (let i = 0; i < n; i++) {
          const want = along + widths[i] / 2;
          while (seg + 3 < path.length) {
            const len = Math.hypot(path[seg + 2] - path[seg], path[seg + 3] - path[seg + 1]);
            if (walked + len >= want) break;
            walked += len;
            seg += 2;
          }
          const ax = path[seg] ?? head[0];
          const ay = path[seg + 1] ?? head[1];
          const bx = path[seg + 2] ?? ax;
          const by = path[seg + 3] ?? ay;
          const len = Math.hypot(bx - ax, by - ay) || 1;
          const f = Math.min(1, Math.max(0, (want - walked) / len));
          const angle = Math.atan2(ay - by, ax - bx);
          const k = n > 1 ? i / (n - 1) : 0;
          const wave = o.randomFloat ? Math.sin(clock * 5 - i * 0.7) * 3 * presence : 0;
          place(copies[i], ax + (bx - ax) * f - Math.sin(angle) * wave, ay + (by - ay) * f + Math.cos(angle) * wave, o.followMouseDirection ? angle : 0, 1 - o.shrink * k, (1 - o.fade * k) * Math.min(1, presence * 1.4));
          along += widths[i] + (o.spacing - 88) * 0.25 + 1;
        }
      }
      const busy = presence > 0.004 || stamps.length > 0 || Math.hypot(target[0] - head[0], target[1] - head[1]) > 0.5;
      if (busy) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        hide();
      }
    };

    const wake = () => {
      if (frame || still) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const scale = el.offsetWidth / Math.max(rect.width, 1);
      const x = (event.clientX - rect.left) * scale;
      const y = (event.clientY - rect.top) * scale;
      inside = x >= 0 && y >= 0 && x <= el.offsetWidth && y <= el.offsetHeight;
      if (!inside) return;
      target[0] = x;
      target[1] = y;
      if (!placed) {
        placed = true;
        head[0] = x;
        head[1] = y;
        for (let i = 0; i < n; i++) {
          chain[i * 2] = x;
          chain[i * 2 + 1] = y;
        }
        path.length = 0;
      }
      moved = clock;
      wake();
    };
    const onLeave = () => {
      inside = false;
      placed = false;
    };
    hide();
    window.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [mode, pool, text, fontSize, fontWeight, fontFamily]);

  return (
    <div data-slot="cursor-text-trail" ref={root} className={cn('relative block min-h-60 w-full overflow-hidden', className)} style={{ cursor: hideCursor ? 'none' : undefined, ...style }}>
      {children}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none" style={{ color, fontSize: `${fontSize}px`, fontWeight, fontFamily }}>
        {Array.from({ length: pool }, (_, i) => (
          <span key={i} data-copy="" className="absolute left-0 top-0 whitespace-nowrap opacity-0 will-change-transform">
            {mode === 'ribbon' ? (letters[i] === ' ' ? ' ' : letters[i]) : text}
          </span>
        ))}
      </div>
    </div>
  );
}
