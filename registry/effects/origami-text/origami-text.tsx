'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type OrigamiTextProps = {
  /** The text to split and fold into place. Line breaks are kept. */
  text?: string;
  /** How each panel folds: paper swings open from its hinge edge, blinds turns two slats open one after the other, flip turns it over like a card. */
  foldStyle?: 'paper' | 'blinds' | 'flip';
  /** Whether each character, word or line folds as its own panel. */
  splitBy?: 'char' | 'word' | 'line';
  /** The edge each panel folds around. For blinds and flip it picks the axis and the turning direction. */
  hinge?: 'top' | 'bottom' | 'left' | 'right';
  /** How far the panels start folded away, in degrees. Past 90 they come over from behind. */
  foldAngle?: number;
  /** How long each panel takes to unfold, in seconds. */
  duration?: number;
  /** The delay between panels, in seconds. */
  stagger?: number;
  /** Where the cascade starts. */
  staggerFrom?: 'start' | 'center' | 'end' | 'edges' | 'random';
  /** The easing of the unfold: 'power1' to 'power4', 'sine', 'expo', 'circ', 'back' or 'elastic' with '.in', '.out' or '.inOut', or 'none'. */
  ease?: string;
  /** The camera distance for the fold, in pixels. Lower looks deeper. */
  perspective?: number;
  /** How much a panel fades while it is folded, 0 to 1. */
  creaseShading?: number;
  /** When the text unfolds. Scroll replays each time it enters the view; loop holds the text, folds it back and plays again. */
  trigger?: 'mount' | 'hover' | 'scroll' | 'loop';
  /** How long the open text holds before folding back, in seconds. Only for the loop trigger. */
  loopDelay?: number;
  /** Panels near the pointer fold partly away and ease back open once it passes. */
  hoverRefold?: boolean;
  /** How far from the pointer panels react, in pixels. */
  refoldRadius?: number;
  /** How far a panel right under the pointer folds away, in degrees. */
  refoldAngle?: number;
  /** The font size. Numbers are pixels. */
  fontSize?: string | number;
  /** The font weight. */
  fontWeight?: string | number;
  /** The text colour. Follows the surrounding text by default. */
  color?: string;
  className?: string;
  style?: CSSProperties;
};

/** Reads ease names such as 'power3.out', 'back.inOut(2)', 'elastic.out(1, 0.45)' or 'none'. */
function parseEase(name: string): (t: number) => number {
  const match = /^([a-z]+)(\d)?(?:\.(inOut|in|out))?(?:\(([^)]*)\))?$/i.exec(name.trim());
  if (!match) return (t) => 1 - (1 - t) ** 3;
  const [, family, digit, mode = 'out', args = ''] = match;
  const nums = args.split(',').map(Number).filter((v) => Number.isFinite(v));
  let rise: (t: number) => number;
  switch (family.toLowerCase()) {
    case 'none':
    case 'linear':
      return (t) => t;
    case 'power': {
      const power = Number(digit ?? 1) + 1;
      rise = (t) => t ** power;
      break;
    }
    case 'sine':
      rise = (t) => 1 - Math.cos((t * Math.PI) / 2);
      break;
    case 'expo':
      rise = (t) => (t === 0 ? 0 : 2 ** (10 * (t - 1)));
      break;
    case 'circ':
      rise = (t) => 1 - Math.sqrt(1 - t * t);
      break;
    case 'back': {
      const swing = nums[0] ?? 1.70158;
      rise = (t) => t * t * ((swing + 1) * t - swing);
      break;
    }
    case 'elastic': {
      const amp = Math.max(1, nums[0] ?? 1);
      const period = nums[1] ?? 0.3;
      const shift = (period / (2 * Math.PI)) * Math.asin(1 / amp);
      rise = (t) => (t === 0 || t === 1 ? t : -amp * 2 ** (10 * (t - 1)) * Math.sin(((t - 1 - shift) * 2 * Math.PI) / period));
      break;
    }
    default:
      rise = (t) => t ** 3;
  }
  if (mode === 'in') return rise;
  if (mode === 'out') return (t) => 1 - rise(1 - t);
  return (t) => (t < 0.5 ? rise(t * 2) / 2 : 1 - rise((1 - t) * 2) / 2);
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Text that unfolds into place like creased paper: each character, word or line swings open in 3D with crease shading. */
export function OrigamiText({
  text = 'Design unfolds',
  foldStyle = 'paper',
  splitBy = 'char',
  hinge = 'top',
  foldAngle = 92,
  duration = 0.65,
  stagger = 0.045,
  staggerFrom = 'start',
  ease = 'power3.out',
  perspective = 700,
  creaseShading = 0.55,
  trigger = 'mount',
  loopDelay = 1.4,
  hoverRefold = false,
  refoldRadius = 140,
  refoldAngle = 45,
  fontSize = 80,
  fontWeight = 800,
  color = 'currentColor',
  className,
  style,
}: OrigamiTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const live = useRef({ foldAngle, duration, stagger, staggerFrom, ease, perspective, creaseShading, loopDelay, hoverRefold, refoldRadius, refoldAngle });
  useEffect(() => {
    live.current = { foldAngle, duration, stagger, staggerFrom, ease, perspective, creaseShading, loopDelay, hoverRefold, refoldRadius, refoldAngle };
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const pieces = Array.from(el.querySelectorAll<HTMLElement>('[data-piece]'));
    const halves = pieces.map((p) => Array.from(p.querySelectorAll<HTMLElement>('[data-half]')));
    const n = pieces.length;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vertical = hinge === 'top' || hinge === 'bottom';
    const sign = hinge === 'top' || hinge === 'right' ? -1 : 1;
    const refold = new Float32Array(n);
    let group = pieces.map((_, i) => i);
    let count = n;
    let rank = new Float32Array(n);
    let frame = 0;
    let phase: 'idle' | 'in' | 'hold' | 'out' = 'idle';
    let started = 0;
    let visible = false;
    let played = false;
    let pointer: [number, number] | null = null;

    const order = () => {
      if (splitBy === 'line') {
        let line = -1;
        let top = NaN;
        group = pieces.map((p) => {
          if (p.offsetTop !== top) {
            top = p.offsetTop;
            line++;
          }
          return line;
        });
        count = line + 1;
      }
      const mid = (count - 1) / 2;
      const from = live.current.staggerFrom;
      rank = Float32Array.from(group, (g) => {
        if (from === 'end') return count - 1 - g;
        if (from === 'center') return Math.abs(g - mid);
        if (from === 'edges') return mid - Math.abs(g - mid);
        if (from === 'random') return ((Math.sin(g * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1 * (count - 1);
        return g;
      });
    };

    const paint = (i: number, open: number) => {
      const o = live.current;
      const extra = refold[i] * o.refoldAngle;
      const axis = vertical ? 'X' : 'Y';
      const lens = `perspective(${o.perspective}px)`;
      const shade = (angle: number) => (angle >= 90 ? 0 : 1 - o.creaseShading * (angle / 90));
      if (foldStyle === 'blinds') {
        halves[i].forEach((half, h) => {
          const local = clamp01(h === 0 ? open / 0.6 : (open - 0.4) / 0.6);
          const angle = Math.min(90, (1 - local) * 90 + extra);
          half.style.transform = `${lens} rotate${axis}(${sign * angle}deg)`;
          half.style.opacity = String(shade(angle));
        });
        return;
      }
      const half = halves[i][0];
      if (foldStyle === 'flip') {
        const angle = (1 - open) * 180 + extra;
        const lift = Math.sin(Math.PI * clamp01(open)) * 0.35;
        half.style.transform = `${lens} translateZ(${lift}em) rotate${axis}(${sign * angle}deg)`;
        half.style.opacity = String(shade(Math.abs(angle)));
        return;
      }
      const angle = (1 - open) * o.foldAngle + extra;
      half.style.transform = `${lens} rotate${axis}(${sign * angle}deg)`;
      half.style.opacity = String(shade(Math.abs(angle)));
    };

    const span = () => {
      let max = 0;
      for (let i = 0; i < n; i++) max = Math.max(max, rank[i]);
      return max * live.current.stagger + live.current.duration;
    };

    const tick = (now: number) => {
      const o = live.current;
      const t = (now - started) / 1000;
      let busy = false;
      if (phase === 'hold' && t >= o.loopDelay) {
        phase = 'out';
        started = now;
      } else if (phase === 'in' && t >= span()) {
        phase = trigger === 'loop' ? 'hold' : 'idle';
        started = now;
      } else if (phase === 'out' && t >= span() * 0.6 + 0.25) {
        phase = 'in';
        started = now;
      }
      const at = (now - started) / 1000;
      const easing = parseEase(o.ease);
      let px = 0;
      let py = 0;
      let scale = 1;
      if (pointer && o.hoverRefold) {
        const rect = el.getBoundingClientRect();
        scale = el.offsetWidth / Math.max(rect.width, 1);
        px = (pointer[0] - rect.left) * scale;
        py = (pointer[1] - rect.top) * scale;
      }
      for (let i = 0; i < n; i++) {
        let open = 1;
        if (phase === 'in') open = easing(clamp01((at - rank[i] * o.stagger) / Math.max(o.duration, 0.01)));
        else if (phase === 'out') open = 1 - easeInOut(clamp01((at - rank[i] * o.stagger * 0.6) / Math.max(o.duration * 0.6, 0.01)));
        else if (!played) open = 0;
        let target = 0;
        if (pointer && o.hoverRefold && phase !== 'out') {
          const p = pieces[i];
          const d = Math.hypot(p.offsetLeft + p.offsetWidth / 2 - px, p.offsetTop + p.offsetHeight / 2 - py);
          const fall = clamp01(1 - d / Math.max(o.refoldRadius, 1));
          target = fall * fall * (3 - 2 * fall);
        }
        refold[i] += (target - refold[i]) * 0.16;
        if (refold[i] < 0.002 && target === 0) refold[i] = 0;
        else busy = true;
        paint(i, open);
      }
      if (phase !== 'idle' || busy) frame = requestAnimationFrame(tick);
      else frame = 0;
    };

    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const play = () => {
      if (still) return;
      order();
      played = true;
      phase = 'in';
      started = performance.now();
      wake();
    };

    order();
    if (still) {
      played = true;
      for (let i = 0; i < n; i++) paint(i, 1);
    } else {
      for (let i = 0; i < n; i++) paint(i, trigger === 'hover' ? 1 : 0);
      if (trigger === 'hover') played = true;
    }

    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
      if (!visible) {
        if (trigger === 'loop') {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        return;
      }
      if (was) return;
      if (trigger === 'scroll' || trigger === 'loop' || (trigger === 'mount' && !played)) play();
    }, { threshold: 0.2 });
    io.observe(el);

    const onEnter = () => {
      if (trigger === 'hover') play();
    };
    const onMove = (event: PointerEvent) => {
      if (!live.current.hoverRefold || still) return;
      pointer = [event.clientX, event.clientY];
      wake();
    };
    const onLeave = () => {
      pointer = null;
      wake();
    };
    el.addEventListener('pointerenter', onEnter);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    const ro = new ResizeObserver(order);
    ro.observe(el);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener('pointerenter', onEnter);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [text, foldStyle, splitBy, hinge, trigger]);

  const vertical = hinge === 'top' || hinge === 'bottom';
  const blinds = foldStyle === 'blinds';
  const origin = foldStyle === 'paper' ? hinge : 'center';
  const clips = vertical ? ['inset(0 0 50% 0)', 'inset(50% 0 0 0)'] : ['inset(0 50% 0 0)', 'inset(0 0 0 50%)'];
  const origins = vertical ? ['50% 25%', '50% 75%'] : ['25% 50%', '75% 50%'];

  const panel = (content: string, key: string) => (
    <span key={key} data-piece="" className="relative inline-block whitespace-pre">
      <span data-half="" className="inline-block will-change-transform" style={blinds ? { clipPath: clips[0], transformOrigin: origins[0] } : { transformOrigin: origin }}>
        {content}
      </span>
      {blinds ? (
        <span data-half="" className="absolute inset-0 inline-block will-change-transform" style={{ clipPath: clips[1], transformOrigin: origins[1] }}>
          {content}
        </span>
      ) : null}
    </span>
  );

  return (
    <span
      ref={root}
      data-slot="origami-text"
      className={cn('relative inline-block text-center leading-[1.1] tracking-tight', className)}
      style={{ fontSize: typeof fontSize === 'number' ? `${fontSize}px` : fontSize, fontWeight, color, ...style }}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split('\n').map((line, l) => (
          <span key={l} className="block">
            {line.split(' ').map((word, w) => (
              <span key={w}>
                {w > 0 ? ' ' : null}
                {splitBy === 'char' ? (
                  <span className="inline-block whitespace-nowrap">{Array.from(word).map((ch, c) => panel(ch, `${c}`))}</span>
                ) : (
                  panel(word, 'w')
                )}
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
