'use client';

import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type OutlineDrawProps = {
  /** The heading. */
  text?: string;
  /** The colour of the drawn outline. */
  strokeColor?: string;
  /** The colour that floods the letters after the outline. Follows the surrounding text by default. */
  fillColor?: string;
  /** The width of the outline, in pixels. */
  strokeWidth?: number;
  /** How long each letter takes to draw, in seconds. */
  drawDuration?: number;
  /** The wait before a letter starts to fill, in seconds. */
  fillDelay?: number;
  /** The delay between letters, in seconds. */
  stagger?: number;
  /** The easing of the outline draw: 'power1' to 'power4', 'sine', 'expo', 'circ', 'back' or 'elastic' with '.in', '.out' or '.inOut', or 'none'. */
  ease?: string;
  /** When the drawing starts. Loop draws on, plays back out and draws again. */
  trigger?: 'mount' | 'hover' | 'scroll' | 'loop';
  /** Whether the fill fades in, wipes in from one side, or stays off. */
  fillMode?: 'fade' | 'wipe' | 'none';
  /** The side the wipe comes from. Bottom fills the letters like rising liquid. */
  wipeFrom?: 'left' | 'right' | 'top' | 'bottom';
  /** The largest font size, in pixels. The heading shrinks to fit narrower containers. */
  fontSize?: number;
  /** The font weight. */
  fontWeight?: number | string;
  /** The font family. Inherits the surrounding font by default. */
  fontFamily?: string;
  /** The tracking, in pixels at the largest size. */
  letterSpacing?: number;
  /** Draws from the last letter back to the first. */
  reverse?: boolean;
  /** The line style of the outline. Dashed and dotted outlines still draw on. */
  strokeStyle?: 'solid' | 'dashed' | 'dotted';
  /** The length of each dash, or the distance between dots, in pixels. */
  dashLength?: number;
  /** Keeps the dashes or dots moving around the letters once they are drawn. */
  marching?: boolean;
  /** Draws the outline again whenever the pointer enters, after the first draw. */
  hoverRedraw?: boolean;
  /** Adds a soft offset shadow under the letters that lifts into place as the fill lands. */
  shadow?: boolean;
  /** The colour of the shadow. Uses the stroke colour when unset. */
  shadowColor?: string;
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

const easeOut = (t: number) => 1 - (1 - t) ** 2;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type Layout = { x: number[]; w: number[]; base: number; width: number; height: number };

/** A heading whose letters are drawn as outlines, one after another, and then flood with colour. */
export function OutlineDraw({
  text = 'Draw Attention',
  strokeColor = '#A78BFA',
  fillColor = 'currentColor',
  strokeWidth = 1.4,
  drawDuration = 1.6,
  fillDelay = 0.2,
  stagger = 0.05,
  ease = 'power2.out',
  trigger = 'mount',
  fillMode = 'wipe',
  wipeFrom = 'left',
  fontSize = 128,
  fontWeight = 800,
  fontFamily = 'inherit',
  letterSpacing = -4,
  reverse = false,
  strokeStyle = 'solid',
  dashLength = 10,
  marching = false,
  hoverRedraw = false,
  shadow = false,
  shadowColor,
  className,
  style,
}: OutlineDrawProps) {
  const root = useRef<HTMLSpanElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [size, setSize] = useState(fontSize);
  const [layout, setLayout] = useState<Layout | null>(null);
  const chars = Array.from(text);
  const live = useRef({ drawDuration, fillDelay, stagger, ease, fillMode, wipeFrom, reverse, marching, hoverRedraw, strokeStyle, dashLength, size });
  useEffect(() => {
    live.current = { drawDuration, fillDelay, stagger, ease, fillMode, wipeFrom, reverse, marching, hoverRedraw, strokeStyle, dashLength, size };
  });

  // Shrinks the type until the line fits its container.
  useEffect(() => {
    const el = root.current;
    const line = ghost.current;
    const parent = el?.parentElement;
    if (!el || !line || !parent) return;
    const fit = () => {
      line.style.fontSize = `${fontSize}px`;
      const natural = line.offsetWidth;
      line.style.fontSize = '';
      const style = getComputedStyle(parent);
      const room = parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      setSize(Math.max(12, Math.round(fontSize * Math.min(1, room / Math.max(natural, 1)) * 100) / 100));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(parent);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [text, fontSize, fontWeight, fontFamily, letterSpacing]);

  useEffect(() => {
    const line = ghost.current;
    if (!line) return;
    const read = () => {
      const spans = Array.from(line.querySelectorAll<HTMLElement>('[data-char]'));
      const probe = line.querySelector<HTMLElement>('[data-base]');
      setLayout({
        x: spans.map((s) => s.offsetLeft),
        w: spans.map((s) => s.offsetWidth),
        base: probe ? probe.offsetTop : line.offsetHeight * 0.8,
        width: line.offsetWidth,
        height: line.offsetHeight,
      });
    };
    read();
    document.fonts?.ready.then(read).catch(() => {});
  }, [text, size, fontWeight, fontFamily, letterSpacing]);

  useEffect(() => {
    const el = root.current;
    const art = svg.current;
    if (!el || !art || !layout) return;
    const pick = (name: string) => Array.from(art.querySelectorAll<SVGElement>(`[data-${name}]`));
    const draws = pick('draw');
    const strokes = pick('stroke');
    const fills = pick('fill');
    const wipes = pick('wipe');
    const shadows = pick('shadow');
    const n = draws.length;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let visible = false;
    let played = false;
    let mode: 'idle' | 'in' | 'hold' | 'out' | 'redraw' = 'idle';
    let started = 0;
    let head = 0;

    const total = () => (n - 1) * live.current.stagger + Math.max(live.current.drawDuration, live.current.drawDuration * 0.5 + live.current.fillDelay + 0.45);

    const paint = (t: number, redraw = -1) => {
      const o = live.current;
      const length = o.size * 9;
      const easing = parseEase(o.ease);
      for (let i = 0; i < n; i++) {
        const at = t - (o.reverse ? n - 1 - i : i) * o.stagger;
        const drawn = redraw >= 0 ? easing(clamp01((redraw - (o.reverse ? n - 1 - i : i) * o.stagger) / Math.max(o.drawDuration, 0.01))) : easing(clamp01(at / Math.max(o.drawDuration, 0.01)));
        const filled = o.fillMode === 'none' ? 0 : easeOut(clamp01((at - o.drawDuration * 0.5 - o.fillDelay) / 0.45));
        draws[i].style.strokeDasharray = `${length} ${length}`;
        draws[i].style.strokeDashoffset = String(length * (1 - drawn));
        const keep = o.marching || o.fillMode === 'none' || redraw >= 0;
        strokes[i].style.opacity = String(drawn <= 0 ? 0 : keep ? 1 : 1 - filled);
        const x = layout.x[i];
        const w = layout.w[i];
        const h = layout.height;
        const wipe = wipes[i];
        const cut = o.fillMode === 'wipe' ? filled : 1;
        const horizontal = o.wipeFrom === 'left' || o.wipeFrom === 'right';
        wipe.setAttribute('x', String(o.wipeFrom === 'right' ? x + w * (1 - cut) : x));
        wipe.setAttribute('y', String(o.wipeFrom === 'bottom' ? h * (1 - cut) : 0));
        wipe.setAttribute('width', String(horizontal ? w * cut : w));
        wipe.setAttribute('height', String(horizontal ? h : h * cut));
        fills[i].style.opacity = String(o.fillMode === 'fade' ? filled : o.fillMode === 'none' ? 0 : filled > 0 ? 1 : 0);
        if (shadows[i]) {
          shadows[i].style.opacity = String(filled * 0.55);
          shadows[i].style.transform = `translate(${0.045 * filled}em, ${0.06 * filled}em)`;
        }
      }
    };

    const tick = (now: number) => {
      const o = live.current;
      const t = (now - started) / 1000;
      let next = true;
      if (mode === 'in') {
        head = Math.min(t, total());
        paint(head);
        if (t >= total()) {
          mode = trigger === 'loop' ? 'hold' : 'idle';
          started = now;
        }
      } else if (mode === 'hold') {
        if (t >= 1.4) {
          mode = 'out';
          started = now;
        }
      } else if (mode === 'out') {
        head = Math.max(0, total() - t * 2.2);
        paint(head);
        if (head <= 0 && t > 0.3 + total() / 2.2) {
          mode = 'in';
          started = now;
        }
      } else if (mode === 'redraw') {
        paint(total(), t);
        if (t >= (n - 1) * o.stagger + o.drawDuration) {
          mode = 'idle';
          paint(total());
        }
      }
      if (mode === 'idle' && o.marching && o.strokeStyle !== 'solid' && visible) {
        const shift = -(now / 1000) * 28;
        for (const stroke of strokes) stroke.style.strokeDashoffset = String(shift);
      } else if (mode === 'idle') {
        next = false;
      }
      frame = next ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const play = () => {
      if (still) return;
      played = true;
      mode = 'in';
      started = performance.now();
      wake();
    };

    if (still || trigger === 'hover') {
      played = true;
      paint(1e3);
    } else {
      paint(0);
    }

    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
      if (!visible) {
        if (trigger === 'loop' || mode === 'idle') {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        return;
      }
      if (was) return;
      if (trigger === 'scroll' || trigger === 'loop' || (trigger === 'mount' && !played)) play();
      else wake();
    }, { threshold: 0.2 });
    io.observe(el);

    const onEnter = () => {
      if (still) return;
      if (trigger === 'hover') play();
      else if (live.current.hoverRedraw && mode === 'idle' && played) {
        mode = 'redraw';
        started = performance.now();
        wake();
      }
    };
    el.addEventListener('pointerenter', onEnter);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      el.removeEventListener('pointerenter', onEnter);
    };
  }, [layout, trigger, shadow]);

  const dash = strokeStyle === 'dashed' ? `${dashLength} ${dashLength * 0.6}` : strokeStyle === 'dotted' ? `0.1 ${dashLength}` : undefined;

  return (
    <span
      ref={root}
      data-slot="outline-draw"
      className={cn('relative inline-block max-w-full whitespace-nowrap leading-[1.15]', className)}
      style={{ fontSize: `${size}px`, fontWeight, fontFamily, letterSpacing: `${(letterSpacing * size) / Math.max(fontSize, 1)}px`, ...style }}
    >
      <span className="sr-only">{text}</span>
      <span ref={ghost} aria-hidden="true" className="invisible inline-block whitespace-pre">
        <span data-base="" className="inline-block size-0" />
        {chars.map((ch, i) => (
          <span key={i} data-char="" className="inline-block">
            {ch}
          </span>
        ))}
      </span>
      {layout ? (
        <svg ref={svg} aria-hidden="true" className="absolute left-0 top-0 overflow-visible" width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`}>
          {chars.map((ch, i) =>
            ch.trim() ? (
              <g key={i}>
                <clipPath id={`${id}c${i}`}>
                  <rect data-wipe="" x={layout.x[i]} y={0} width={0} height={layout.height} />
                </clipPath>
                <mask id={`${id}m${i}`} maskUnits="userSpaceOnUse" x={layout.x[i] - size} y={-size} width={layout.w[i] + size * 2} height={layout.height + size * 2}>
                  <text data-draw="" x={layout.x[i]} y={layout.base} fill="none" stroke="#fff" strokeWidth={strokeWidth + 2} strokeLinejoin="round">
                    {ch}
                  </text>
                </mask>
                {shadow ? (
                  <text data-shadow="" x={layout.x[i]} y={layout.base} fill={shadowColor ?? strokeColor} clipPath={`url(#${id}c${i})`} style={{ opacity: 0 }}>
                    {ch}
                  </text>
                ) : null}
                <text data-fill="" x={layout.x[i]} y={layout.base} fill={fillColor} clipPath={`url(#${id}c${i})`} style={{ opacity: 0 }}>
                  {ch}
                </text>
                <text
                  data-stroke=""
                  x={layout.x[i]}
                  y={layout.base}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeLinejoin="round"
                  strokeLinecap={strokeStyle === 'dotted' ? 'round' : 'butt'}
                  strokeDasharray={dash}
                  mask={`url(#${id}m${i})`}
                  style={{ opacity: 0 }}
                >
                  {ch}
                </text>
              </g>
            ) : (
              <g key={i} display="none">
                <rect data-wipe="" width={0} height={0} />
                <text data-draw="" />
                <text data-fill="" />
                <text data-stroke="" />
                {shadow ? <text data-shadow="" /> : null}
              </g>
            ),
          )}
        </svg>
      ) : null}
    </span>
  );
}
