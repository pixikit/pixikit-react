'use client';

import { useEffect, useRef } from 'react';
import './pressure-type.css';

export type PressureTypeProps = {
  /** The text. */
  text?: string;
  /** The name of the variable font family. */
  fontFamily?: string;
  /** A stylesheet URL that loads the variable font; it needs width and weight axes. Empty loads nothing. */
  fontUrl?: string;
  /** The fill colour of the text; follows the surrounding text by default. */
  textColor?: string;
  /** Letters blend toward this colour as they swell under pressure; empty keeps one colour. */
  pressureColor?: string;
  /** The colour of the outline when stroke is on. */
  strokeColor?: string;
  /** What the letters do while the pointer is away: a wave rolls a swell across the word, a pulse makes it breathe. */
  idle?: 'none' | 'wave' | 'pulse';
  /** The speed of the idle wave or pulse. */
  idleSpeed?: number;
  /** How far the cursor's pull reaches, as a fraction of the text width. */
  radius?: number;
  /** How softly the letters follow the cursor, 0 for instant to 1 for a slow glide. */
  smoothing?: number;
  /** Clicking sends a wave of pressure rippling outward through the letters. */
  clickRipple?: boolean;
  /** Spread the letters across the full width. */
  flex?: boolean;
  /** Stretch the text vertically to fill the height of its container. */
  scale?: boolean;
  /** Fade letters out the further they are from the cursor. */
  alpha?: boolean;
  /** Draw an outline behind each letter. */
  stroke?: boolean;
  /** Vary the width axis with pressure. */
  width?: boolean;
  /** Vary the weight axis with pressure. */
  weight?: boolean;
  /** Vary the italic axis with pressure; shows on fonts that have an ital axis. */
  italic?: boolean;
  /** The width of the outline when stroke is on, in pixels; about half shows around the letters. */
  strokeWidth?: number;
  /** A minimum font size, in pixels. */
  minFontSize?: number;
  /** The weight of a letter far from the pointer. */
  minWeight?: number;
  /** The weight of a letter under the pointer. */
  maxWeight?: number;
  className?: string;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-pressure-type',
  title: 'Pressure Type',
  letter: 'pk-pressure-type__letter',
};

const QUERY = '(prefers-reduced-motion: reduce)';
const ROBOTO_FLEX =
  'https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,slnt,wdth,wght@8..144,-10..0,25..151,100..1000&display=swap';

/** Letters swell in width and weight as the pointer comes close, on a variable font. */
export function PressureType({
  text = 'Compressa',
  fontFamily = 'Roboto Flex',
  fontUrl = ROBOTO_FLEX,
  textColor = 'currentColor',
  pressureColor = '',
  strokeColor = '#FF0000',
  idle = 'none',
  idleSpeed = 1,
  radius = 0.5,
  smoothing = 0.5,
  clickRipple = true,
  flex = true,
  scale = false,
  alpha = false,
  stroke = false,
  width = true,
  weight = true,
  italic = true,
  strokeWidth = 3,
  minFontSize = 24,
  minWeight = 100,
  maxWeight = 900,
  className,
}: PressureTypeProps) {
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const chars = Array.from(text);

  // The font's stylesheet is added once per URL.
  useEffect(() => {
    if (!fontUrl || document.querySelector(`link[data-pk-font="${CSS.escape(fontUrl)}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = fontUrl;
    link.dataset.pkFont = fontUrl;
    document.head.appendChild(link);
  }, [fontUrl]);

  useEffect(() => {
    const box = root.current;
    const line = title.current;
    if (!box || !line) return;
    const spans = Array.from(line.querySelectorAll<HTMLElement>('[data-letter]'));
    if (!spans.length) return;
    const still = window.matchMedia(QUERY).matches;
    const count = spans.length;
    const press = new Float32Array(count);
    let stretchy = true;
    let frame = 0;
    let last = 0;
    let visible = false;
    let inside = false;
    let pointerX = 0;
    let pointerY = 0;
    let easedX = 0;
    let easedY = 0;
    let rippleAt = 0;
    let rippleX = 0;
    let rippleY = 0;
    let clock = 0;

    const fit = () => {
      const size = Math.max(minFontSize, box.offsetWidth / Math.max(1, count / 2));
      line.style.fontSize = `${size}px`;
      line.style.transform = '';
      if (scale && box.offsetHeight && line.offsetHeight) {
        line.style.transform = `scale(1, ${box.offsetHeight / line.offsetHeight})`;
        line.style.transformOrigin = 'center top';
      }
      // Does the font have a width axis? If not, the letters are stretched instead.
      const probe = spans[0];
      const before = probe.style.fontVariationSettings;
      probe.style.fontVariationSettings = "'wdth' 25";
      const narrow = probe.offsetWidth;
      probe.style.fontVariationSettings = "'wdth' 151";
      stretchy = probe.offsetWidth !== narrow;
      probe.style.fontVariationSettings = before;
    };

    const paint = () => {
      for (let i = 0; i < count; i++) {
        const span = spans[i];
        const p = press[i];
        const wdth = width ? 25 + 126 * p : 100;
        const wght = weight ? minWeight + (maxWeight - minWeight) * p : 400;
        const ital = italic ? p : 0;
        span.style.fontVariationSettings = `'wght' ${wght.toFixed(0)}, 'wdth' ${wdth.toFixed(1)}, 'ital' ${ital.toFixed(2)}`;
        if (!stretchy) {
          span.style.fontWeight = wght.toFixed(0);
          span.style.transform = width ? `scaleX(${(0.55 + 0.75 * p).toFixed(3)})` : '';
        } else span.style.transform = '';
        span.style.opacity = alpha ? p.toFixed(2) : '';
        span.style.color = pressureColor ? `color-mix(in srgb, ${pressureColor} ${(p * 100).toFixed(0)}%, ${textColor})` : '';
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt * idleSpeed;
      const rect = line.getBoundingClientRect();
      const reach = Math.max(1, rect.width * Math.max(0.05, radius));
      const follow = smoothing <= 0 ? 1 : Math.max(0.01, 0.066 ** (smoothing / 0.5));
      easedX += (pointerX - easedX) * Math.min(1, follow * dt * 60);
      easedY += (pointerY - easedY) * Math.min(1, follow * dt * 60);
      const ripple = rippleAt ? (now - rippleAt) / 1000 : -1;
      const front = ripple * rect.width * 1.4;
      if (ripple > 1.2) rippleAt = 0;
      for (let i = 0; i < count; i++) {
        const r = spans[i].getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        let p = 0;
        if (inside || idle === 'none') p = Math.max(0, 1 - Math.hypot(easedX - cx, easedY - cy) / reach);
        else if (idle === 'wave') {
          const head = rect.left + rect.width * (0.5 + 0.65 * Math.sin(clock * 1.2));
          p = Math.max(0, 1 - Math.abs(head - cx) / reach);
        } else p = 0.5 + 0.5 * Math.sin(clock * 2.2);
        if (rippleAt) {
          const gap = Math.abs(Math.hypot(rippleX - cx, rippleY - cy) - front) / (rect.width * 0.16);
          p = Math.max(p, Math.max(0, 1 - gap) * (1 - ripple / 1.2));
        }
        press[i] = p;
      }
      paint();
      frame = visible ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame || !visible || still) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      const rect = box.getBoundingClientRect();
      const margin = rect.width * radius;
      inside =
        event.clientX > rect.left - margin && event.clientX < rect.right + margin && event.clientY > rect.top - margin && event.clientY < rect.bottom + margin;
    };
    const onDown = (event: PointerEvent) => {
      if (!clickRipple) return;
      rippleAt = performance.now();
      rippleX = event.clientX;
      rippleY = event.clientY;
    };
    const onLeave = () => {
      inside = false;
    };

    fit();
    const rect = line.getBoundingClientRect();
    pointerX = easedX = rect.left + rect.width / 2;
    pointerY = easedY = rect.top + rect.height / 2;
    press.fill(still ? 0.5 : 0);
    paint();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    document.fonts?.ready.then(fit);
    document.fonts?.addEventListener?.('loadingdone', fit);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    io.observe(box);
    window.addEventListener('pointermove', onMove, { passive: true });
    box.addEventListener('pointerdown', onDown);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', fit);
      window.removeEventListener('pointermove', onMove);
      box.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [text, idle, idleSpeed, radius, smoothing, clickRipple, scale, alpha, width, weight, italic, minFontSize, minWeight, maxWeight, pressureColor, textColor, fontFamily]);

  return (
    <div ref={root} data-slot="pressure-type" className={cn(cls.root, className)}>
      <h1
        ref={title}
        aria-label={text}
        className={cls.title}
        style={{
          fontFamily: `'${fontFamily}', ui-sans-serif, system-ui, sans-serif`,
          color: textColor,
          display: flex ? 'flex' : undefined,
          justifyContent: flex ? 'space-between' : undefined,
        }}
      >
        {chars.map((char, i) => (
          <span
            key={i}
            data-letter=""
            aria-hidden="true"
            className={cls.letter}
            style={stroke ? { WebkitTextStroke: `${strokeWidth}px ${strokeColor}`, paintOrder: 'stroke fill' } : undefined}
          >
            {char === ' ' ? ' ' : char}
          </span>
        ))}
      </h1>
    </div>
  );
}
