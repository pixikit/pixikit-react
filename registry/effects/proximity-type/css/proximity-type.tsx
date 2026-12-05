'use client';

import { useEffect, useRef, type RefObject } from 'react';
import './proximity-type.css';

export type ProximityTypeProps = {
  /** The text. */
  label?: string;
  /** The font variation settings letters rest at, away from the cursor. */
  fromFontVariationSettings?: string;
  /** The font variation settings a letter reaches under the cursor. */
  toFontVariationSettings?: string;
  /** An element around the text; letters skip their distance checks while the cursor is farther than the radius from it. */
  containerRef?: RefObject<HTMLElement | null>;
  /** The distance from the cursor, in pixels, within which letters react. */
  radius?: number;
  /** How the effect fades with distance. */
  falloff?: 'linear' | 'exponential' | 'gaussian';
  /** How gently letters ease toward their new settings, 0 (instant) to 1 (a slow, trailing wake). */
  smoothing?: number;
  /** The colour letters rest at; empty keeps the text colour. */
  fromColor?: string;
  /** The colour letters shift toward as the cursor gets close; empty keeps the text colour. */
  toColor?: string;
  /** The size a letter grows to right under the cursor; 1 keeps letters at their size. */
  scale?: number;
  /** How far, in em, a letter right under the cursor rises. */
  lift?: number;
  /** While the cursor is away, a gentle wave of weight travels across the text. */
  idleWave?: boolean;
  /** The font size; numbers are pixels. Empty inherits the surrounding size. */
  fontSize?: number | string;
  className?: string;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-proximity-type',
  sr: 'pk-proximity-type__sr',
  word: 'pk-proximity-type__word',
  letter: 'pk-proximity-type__letter',
};

const QUERY = '(prefers-reduced-motion: reduce)';

/** Axis values of a font-variation-settings string. */
function parse(settings: string) {
  const axes = new Map<string, number>();
  for (const part of settings.split(',')) {
    const found = part.trim().match(/^['"]([^'"]+)['"]\s+(-?[\d.]+)$/);
    if (found) axes.set(found[1], Number(found[2]));
  }
  return axes;
}

/** Letters shift their font variation settings, colour and size by their distance from the cursor. */
export function ProximityType({
  label = '',
  fromFontVariationSettings = "'wght' 400, 'opsz' 9",
  toFontVariationSettings = "'wght' 1000, 'opsz' 40",
  containerRef,
  radius = 50,
  falloff = 'linear',
  smoothing = 0.2,
  fromColor = '',
  toColor = '',
  scale = 1,
  lift = 0,
  idleWave = false,
  fontSize,
  className,
}: ProximityTypeProps) {
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = root.current;
    if (!box) return;
    const spans = Array.from(box.querySelectorAll<HTMLElement>('[data-letter]'));
    if (!spans.length || window.matchMedia(QUERY).matches) return;
    const from = parse(fromFontVariationSettings);
    const to = parse(toFontVariationSettings);
    const axes = Array.from(to.keys()).filter((axis) => from.has(axis));
    const count = spans.length;
    const level = new Float32Array(count);
    const drawn = new Float32Array(count).fill(-1);
    const tinted = Boolean(fromColor || toColor);
    let variable = true;
    let pointerX = -1e5;
    let pointerY = -1e5;
    let frame = 0;
    let last = 0;
    let visible = false;
    let clock = 0;

    // A font that ignores the weight axis gets plain font-weight instead.
    const probe = () => {
      const span = spans.find((item) => item.textContent?.trim()) ?? spans[0];
      const kept = span.style.fontVariationSettings;
      span.style.fontVariationSettings = "'wght' 100";
      const thin = span.offsetWidth;
      span.style.fontVariationSettings = "'wght' 900";
      variable = span.offsetWidth !== thin;
      span.style.fontVariationSettings = kept;
      drawn.fill(-1);
    };
    const paint = (i: number) => {
      const p = level[i];
      const span = spans[i];
      span.style.fontVariationSettings = axes
        .map((axis) => `'${axis}' ${((from.get(axis) ?? 0) + ((to.get(axis) ?? 0) - (from.get(axis) ?? 0)) * p).toFixed(2)}`)
        .join(', ');
      if (!variable && from.has('wght')) {
        const a = from.get('wght') ?? 400;
        span.style.fontWeight = String(Math.round(Math.min(900, a + ((to.get('wght') ?? a) - a) * p)));
      }
      if (tinted) span.style.color = `color-mix(in srgb, ${toColor || 'currentColor'} ${(p * 100).toFixed(0)}%, ${fromColor || 'currentColor'})`;
      span.style.transform = scale !== 1 || lift ? `translateY(${(-lift * p).toFixed(3)}em) scale(${(1 + (scale - 1) * p).toFixed(3)})` : '';
    };
    const shape = (d: number, reach: number) => {
      const n = Math.min(1, Math.max(0, 1 - d / reach));
      if (falloff === 'exponential') return n * n;
      if (falloff === 'gaussian') return Math.exp(-((d / (reach / 2)) ** 2) / 2);
      return n;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      const rect = box.getBoundingClientRect();
      const ratio = rect.width / Math.max(1, box.offsetWidth || rect.width);
      const reach = Math.max(1, radius * ratio);
      const area = (containerRef?.current ?? box).getBoundingClientRect();
      const near =
        pointerX > area.left - reach && pointerX < area.right + reach && pointerY > area.top - reach && pointerY < area.bottom + reach;
      const ease = smoothing <= 0 ? 1 : 1 - Math.pow(Math.min(0.98, smoothing), dt * 60);
      let moving = idleWave;
      for (let i = 0; i < count; i++) {
        let goal = 0;
        if (near) {
          const r = spans[i].getBoundingClientRect();
          goal = shape(Math.hypot(pointerX - (r.left + r.width / 2), pointerY - (r.top + r.height / 2)), reach);
        } else if (idleWave) goal = 0.45 * (0.5 + 0.5 * Math.sin(clock * 2.4 - i * 0.32));
        level[i] += (goal - level[i]) * ease;
        if (Math.abs(goal - level[i]) < 0.002) level[i] = goal;
        else moving = true;
        if (Math.abs(level[i] - drawn[i]) > 0.001) {
          drawn[i] = level[i];
          paint(i);
        }
      }
      frame = visible && (moving || near) ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      wake();
    };
    const onLeave = () => {
      pointerX = -1e5;
      pointerY = -1e5;
      wake();
    };

    probe();
    document.fonts?.ready.then(probe);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    io.observe(box);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      spans.forEach((span) => {
        span.style.fontVariationSettings = '';
        span.style.fontWeight = '';
        span.style.color = '';
        span.style.transform = '';
      });
    };
  }, [label, fromFontVariationSettings, toFontVariationSettings, containerRef, radius, falloff, smoothing, fromColor, toColor, scale, lift, idleWave, fontSize]);

  return (
    <span
      ref={root}
      data-slot="proximity-type"
      className={cn(cls.root, className)}
      style={{
        fontVariationSettings: fromFontVariationSettings,
        fontSize: typeof fontSize === 'number' ? `${fontSize}px` : fontSize || undefined,
        color: fromColor || undefined,
      }}
    >
      <span className={cls.sr}>{label}</span>
      {label.split(' ').map((word, w, words) => (
        <span key={w} aria-hidden="true">
          <span className={cls.word}>
            {Array.from(word).map((char, i) => (
              <span key={i} data-letter="" className={cls.letter}>
                {char}
              </span>
            ))}
          </span>
          {w < words.length - 1 && ' '}
        </span>
      ))}
    </span>
  );
}
