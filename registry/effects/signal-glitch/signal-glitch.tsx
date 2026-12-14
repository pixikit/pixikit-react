'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export type SignalGlitchProps = {
  /** The text that glitches. */
  children?: string;
  /** The style of glitch: slices shifts bands sideways, rgb splits it into jittering colour channels, scan sweeps a displaced band down through it, noise briefly swaps letters for glyphs. */
  mode?: 'slices' | 'rgb' | 'scan' | 'noise';
  /** When it glitches: all the time, while hovered, or in a short burst on each click. */
  trigger?: 'always' | 'hover' | 'click';
  /** A multiplier for the refresh delay; higher values slow the glitch down. */
  speed?: number;
  /** How often and how far it glitches, 0 (calm) to 1 (constant, wide jolts). */
  intensity?: number;
  /** Seconds the burst lasts on each click, with the click trigger. */
  burstDuration?: number;
  /** Add quick, subtle dips in opacity while it glitches. */
  flicker?: boolean;
  /** How far the glitched slices shift sideways, in pixels; the coloured shadows grow with it. */
  offset?: number;
  /** How far the text shears sideways during a jolt, in degrees. */
  skew?: number;
  /** Show the glitch colours; without them every mode stays in the text colour. */
  enableShadows?: boolean;
  /** The glitch colours; the first two shift the slices and channels, a third joins the swapped glyphs and the scan. */
  shadowColors?: string[];
  /** The text colour; follows the surrounding text by default. */
  color?: string;
  /** The font size; numbers are pixels and 0 sizes it to the viewport. */
  fontSize?: number | string;
  /** The font weight. */
  fontWeight?: number | string;
  /** Same as trigger hover: the glitch only runs while the text is hovered. */
  enableOnHover?: boolean;
  className?: string;
  /** With hover: the glitch runs while the pointer is within this many pixels of the text, and swapped glyphs only appear in letters in reach. 0 keeps it to hovering the text itself. */
  radius?: number;
  /** Space between letters, in pixels. */
  letterSpacing?: number;
  /** Line height as a multiple of the size. */
  lineHeight?: number;
  /** Text alignment when the text has several lines. */
  textAlign?: 'left' | 'center' | 'right';
  /** The text fades in when it first appears. */
  fadeIn?: boolean;
  /** Shrink the text to fit the width of its container. */
  autoFit?: boolean;
};

const cls = {
  root: 'relative isolate inline-block select-none whitespace-nowrap leading-none',
  sr: 'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]',
  base: 'relative block',
  layer: 'pointer-events-none invisible absolute inset-0 block',
};

const QUERY = '(prefers-reduced-motion: reduce)';
const GLYPHS = '!<>-_\\/[]{}=+*^?#%&$@';

/** Text that tears into shifted slices, split colours, a scanning band or swapped glyphs. */
export function SignalGlitch({
  children = '',
  mode = 'slices',
  trigger = 'always',
  speed = 0.5,
  intensity = 0.5,
  burstDuration = 0.6,
  flicker = false,
  offset = 10,
  skew = 0,
  enableShadows = true,
  shadowColors = ['#ff0000', '#00ffff'],
  color = 'currentColor',
  fontSize = 'clamp(2rem, 10vw, 8rem)',
  fontWeight = 900,
  enableOnHover = false,
  className,
  radius = 0,
  letterSpacing = 0,
  lineHeight = 1,
  textAlign = 'left',
  fadeIn = false,
  autoFit = false,
}: SignalGlitchProps) {
  const root = useRef<HTMLSpanElement>(null);
  const base = useRef<HTMLSpanElement>(null);
  const one = useRef<HTMLSpanElement>(null);
  const two = useRef<HTMLSpanElement>(null);
  const when = enableOnHover ? 'hover' : trigger;
  const first = shadowColors[0] ?? '#ff0000';
  const second = shadowColors[1] ?? first;
  const third = shadowColors[2] ?? '';

  useEffect(() => {
    const box = root.current;
    if (!fadeIn || !box || window.matchMedia(QUERY).matches) return;
    const fade = box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });
    return () => fade.cancel();
  }, [fadeIn]);

  useEffect(() => {
    const box = root.current;
    const host = box?.parentElement;
    if (!autoFit || !box || !host) return;
    const fit = () => {
      box.style.setProperty('--pk-signal-glitch-fit', '1');
      const natural = box.scrollWidth;
      const room = host.clientWidth;
      box.style.setProperty('--pk-signal-glitch-fit', (natural > room && natural > 0 ? room / natural : 1).toFixed(4));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(host);
    return () => {
      ro.disconnect();
      box.style.removeProperty('--pk-signal-glitch-fit');
    };
  }, [autoFit, children, fontSize, fontWeight, letterSpacing]);

  useEffect(() => {
    const box = root.current;
    const face = base.current;
    const a = one.current;
    const b = two.current;
    if (!box || !face || !a || !b || window.matchMedia(QUERY).matches) return;
    const spans = Array.from(face.querySelectorAll<HTMLElement>('[data-char]'));
    const real = spans.map((span) => span.dataset.char ?? '');
    const level = Math.min(1, Math.max(0, intensity));
    const reach = offset * (0.5 + level);
    const tint = (value: string) => (enableShadows ? value : '');
    let visible = false;
    let hovered = false;
    let burstUntil = 0;
    let timer = 0;
    let swapped: number[] = [];
    let sweep = 0;
    let pointer = { x: -1e9, y: -1e9 };
    const palette = [first, second, ...(third ? [third] : [])];
    const reachPx = Math.max(0, radius);

    // Hard-edged vertical masks: `only` keeps the ranges, `except` cuts them out.
    const gradient = (ranges: [number, number][], keep: boolean) => {
      const on = keep ? '#000' : 'transparent';
      const off = keep ? 'transparent' : '#000';
      const stops = [`${off} 0%`];
      [...ranges]
        .sort((x, y) => x[0] - y[0])
        .forEach(([top, bottom]) => stops.push(`${off} ${top}%`, `${on} ${top}%`, `${on} ${bottom}%`, `${off} ${bottom}%`));
      return `linear-gradient(to bottom, ${stops.join(', ')}, ${off} 100%)`;
    };
    const mask = (el: HTMLElement, value: string) => {
      el.style.maskImage = value;
      el.style.webkitMaskImage = value;
    };
    const hide = (bands: [number, number][]) => mask(face, gradient(bands, false));
    const band = (layer: HTMLElement, ranges: [number, number][], shift: number, shade: string) => {
      layer.style.visibility = 'visible';
      mask(layer, gradient(ranges, true));
      layer.style.transform = `translateX(${shift.toFixed(1)}px)`;
      layer.style.textShadow = enableShadows ? `${(-Math.sign(shift) * Math.max(1, Math.abs(shift) * 0.5)).toFixed(1)}px 0 ${shade}` : '';
    };

    const calm = () => {
      for (const layer of [a, b]) {
        layer.style.visibility = '';
        mask(layer, '');
        layer.style.transform = '';
        layer.style.textShadow = '';
        layer.style.color = '';
        layer.style.zIndex = '';
      }
      mask(face, '');
      box.style.opacity = '';
      box.style.transform = '';
      swapped.forEach((i) => {
        if (spans[i].firstChild) spans[i].firstChild.nodeValue = real[i];
        spans[i].style.color = '';
      });
      swapped = [];
    };
    const step = () => {
      const now = performance.now();
      const active = visible && (when === 'always' || (when === 'hover' && hovered) || (when === 'click' && now < burstUntil));
      calm();
      if (!active) return;
      const jolt = Math.random() < 0.4 + 0.6 * level;
      if (jolt && flicker && Math.random() < 0.35) box.style.opacity = String(0.55 + Math.random() * 0.35);
      if (jolt && skew) box.style.transform = `skewX(${((Math.random() - 0.5) * 2 * skew).toFixed(2)}deg)`;
      if (mode === 'slices') {
        if (!jolt) return;
        const size = () => 14 + Math.random() * (24 + 44 * level);
        const h1 = size();
        const t1 = Math.random() * (100 - h1);
        const h2 = size();
        const t2 = Math.random() * (100 - h2);
        // The second layer sits on top, so the first one gives up whatever they share.
        const upper: [number, number][] = [];
        if (t1 < t2) upper.push([t1, Math.min(t1 + h1, t2)]);
        if (t1 + h1 > t2 + h2) upper.push([Math.max(t1, t2 + h2), t1 + h1]);
        const apart = t1 + h1 < t2 || t2 + h2 < t1;
        hide(
          apart
            ? [
                [t1, t1 + h1],
                [t2, t2 + h2],
              ]
            : [[Math.min(t1, t2), Math.max(t1 + h1, t2 + h2)]],
        );
        if (upper.length) band(a, upper, reach * (0.6 + Math.random() * 0.4), first);
        band(b, [[t2, t2 + h2]], -reach * (0.6 + Math.random() * 0.4), second);
      } else if (mode === 'rgb') {
        const pull = jolt ? reach * (0.6 + Math.random() * 0.6) : reach * 0.6;
        for (const [layer, side, shade] of [
          [a, -1, first],
          [b, 1, second],
        ] as const) {
          layer.style.visibility = 'visible';
          layer.style.zIndex = '-1';
          layer.style.color = tint(shade);
          layer.style.transform = `translate(${(side * pull * 0.6).toFixed(1)}px, ${((Math.random() - 0.5) * pull * 0.25).toFixed(1)}px)`;
        }
      } else if (mode === 'scan') {
        sweep = (sweep + 4 + 8 * level) % 130;
        const top = sweep - 15;
        const bottom = top + 14 + 10 * level;
        const lo = Math.max(0, top);
        const hi = Math.min(100, bottom);
        if (hi <= lo) return;
        hide([[lo, hi]]);
        band(a, [[lo, hi]], (Math.random() < 0.5 ? -1 : 1) * reach * (0.5 + Math.random() * 0.5), jolt ? first : (third && Math.random() < 0.5 ? third : second));
      } else if (jolt) {
        const letters = spans
          .map((_, i) => i)
          .filter((i) => {
            if (real[i].trim() === '') return false;
            if (!reachPx || when !== 'hover') return true;
            const r = spans[i].getBoundingClientRect();
            return Math.hypot(pointer.x - (r.left + r.width / 2), pointer.y - (r.top + r.height / 2)) <= reachPx;
          });
        if (!letters.length) return;
        const count = Math.max(1, Math.round(letters.length * (0.1 + 0.4 * level) * Math.random()));
        for (let n = 0; n < count; n++) {
          const i = letters[Math.floor(Math.random() * letters.length)];
          if (i === undefined || swapped.includes(i)) continue;
          if (spans[i].firstChild) spans[i].firstChild.nodeValue = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          spans[i].style.color = tint(palette[Math.floor(Math.random() * palette.length)]);
          swapped.push(i);
        }
      }
    };

    timer = window.setInterval(step, 30 + 90 * Math.max(0.05, speed));
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(box);
    const onEnter = () => {
      if (!reachPx) hovered = true;
    };
    const onLeave = () => {
      if (!reachPx) hovered = false;
    };
    const onMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      const r = box.getBoundingClientRect();
      const dx = Math.max(r.left - pointer.x, 0, pointer.x - r.right);
      const dy = Math.max(r.top - pointer.y, 0, pointer.y - r.bottom);
      hovered = Math.hypot(dx, dy) <= reachPx;
    };
    if (reachPx) window.addEventListener('pointermove', onMove);
    const onClick = () => {
      burstUntil = performance.now() + burstDuration * 1000;
    };
    box.addEventListener('pointerenter', onEnter);
    box.addEventListener('pointerleave', onLeave);
    box.addEventListener('click', onClick);
    return () => {
      window.clearInterval(timer);
      io.disconnect();
      calm();
      window.removeEventListener('pointermove', onMove);
      box.removeEventListener('pointerenter', onEnter);
      box.removeEventListener('pointerleave', onLeave);
      box.removeEventListener('click', onClick);
    };
  }, [children, mode, when, speed, intensity, burstDuration, flicker, offset, skew, enableShadows, first, second, third, radius]);

  return (
    <span
      ref={root}
      data-slot="signal-glitch"
      className={cn(cls.root, className)}
      style={{
        color,
        fontSize: `calc(${typeof fontSize === 'number' ? (fontSize > 0 ? `${fontSize}px` : 'clamp(2rem, 10vw, 8rem)') : fontSize} * var(--pk-signal-glitch-fit, 1))`,
        fontWeight,
        letterSpacing: letterSpacing ? `${letterSpacing}px` : undefined,
        lineHeight,
        textAlign,
        whiteSpace: children.includes('\n') ? 'pre' : undefined,
        cursor: when === 'always' ? undefined : 'pointer',
      }}
    >
      <span className={cls.sr}>{children}</span>
      <span ref={base} aria-hidden="true" className={cls.base}>
        {Array.from(children).map((char, i) => (
          <span key={i} data-char={char}>
            {char}
          </span>
        ))}
      </span>
      <span ref={one} aria-hidden="true" className={cls.layer}>
        {children}
      </span>
      <span ref={two} aria-hidden="true" className={cls.layer}>
        {children}
      </span>
    </span>
  );
}
