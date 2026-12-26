'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type PixelBloomCardProps = {
  /** A ready-made palette with its own gap and speed. Any prop you pass overrides it. */
  variant?: 'default' | 'blue' | 'yellow' | 'pink';
  /** Pixel colors, as an array or a comma-separated string. Each pixel picks one at random. */
  colors?: string | string[];
  /** Color of the soft light that follows the cursor across the card. */
  glowColor?: string;
  /** Distance between pixels, in px. */
  gap?: number;
  /** Largest size a pixel grows to, in px. */
  pixelSize?: number;
  /** How fast the pixels twinkle, from 0 to 100. 0 holds them still. */
  speed?: number;
  /** Shape of each pixel. */
  shape?: 'square' | 'circle' | 'diamond';
  /** Where the reveal wave starts: the middle of the card, or wherever the pointer enters. */
  origin?: 'center' | 'pointer';
  /** How long the wave takes to sweep across the card, in ms. */
  revealDuration?: number;
  /** How much pixels near the cursor swell and brighten, from 0 to 1. */
  spotlight?: number;
  /** Strength of the soft light under the pixels. */
  glow?: number;
  /** Opacity of the pixels and glow. Lower it to keep text on the card easy to read. */
  opacity?: number;
  /** Fades the pixels out toward the middle so they frame your content, from 0 to 1. */
  fade?: number;
  /** What turns the effect on: hovering or focusing the card, clicking it on and off, or always on. */
  trigger?: 'hover' | 'click' | 'always';
  /** Clicking sends a ripple of brighter pixels out from the click. */
  clickPulse?: boolean;
  /** Plays the reveal once when the card first scrolls into view. */
  intro?: boolean;
  /** Wait before the intro, in ms. Stagger it across a row of cards. */
  introDelay?: number;
  /** Stops keyboard focus from triggering the effect. */
  noFocus?: boolean;
  /** Color theme of the card. */
  theme?: 'dark' | 'light';
  /** Corner radius of the card, in px. */
  radius?: number;
  /** Extra class names for the card. */
  className?: string;
  /** Inline styles for the card. */
  style?: CSSProperties;
  /** Card content. It is centered and sits above the pixels. */
  children?: ReactNode;
};

const S = {
  root: 'relative isolate grid place-items-center overflow-hidden outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-[var(--ring)]',
  fill: 'pointer-events-none absolute inset-0 size-full',
  body: 'relative z-10',
};

const VARIANTS = {
  default: { colors: ['#f8fafc', '#e2e8f0', '#94a3b8'], gap: 5, speed: 35, glow: '#ffffff', noFocus: false },
  blue: { colors: ['#e0f2fe', '#7dd3fc', '#0ea5e9'], gap: 10, speed: 25, glow: '#38bdf8', noFocus: false },
  yellow: { colors: ['#fef9c3', '#fde047', '#eab308'], gap: 4, speed: 20, glow: '#facc15', noFocus: false },
  pink: { colors: ['#ffe4e6', '#fda4af', '#f43f5e'], gap: 6, speed: 80, glow: '#fb7185', noFocus: true },
} as const;

type Pixel = { x: number; y: number; color: string; max: number; size: number; delay: number; phase: number; rate: number; edge: number };

const check = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ opacity: 0.6 }}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const SAMPLE = (
  <div style={{ width: 218.7, padding: 21, boxSizing: 'border-box', fontSize: 13, lineHeight: '19.5px' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 32 }}>
      <span style={{ display: 'grid', placeItems: 'center', width: 32, height: 32, borderRadius: 10, background: 'color-mix(in srgb, currentColor 12%, transparent)' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 3c3 2.5 4.5 5.5 4.5 9L14 15h-4l-2.5-3C7.5 8.5 9 5.5 12 3zM10 15l-1 5 3-2 3 2-1-5" />
        </svg>
      </span>
      <strong style={{ fontSize: 15, fontWeight: 600 }}>Pro</strong>
      <span style={{ marginLeft: 'auto', fontSize: 12, opacity: 0.8 }}>Popular</span>
    </div>
    <div style={{ marginTop: 22, display: 'flex', alignItems: 'baseline', gap: 4, height: 34.5 }}>
      <span style={{ fontSize: 34, fontWeight: 600, lineHeight: '34px' }}>$24</span>
      <span style={{ opacity: 0.55, fontSize: 13 }}>/month</span>
    </div>
    <div style={{ marginTop: 7.5, opacity: 0.55 }}>For growing teams</div>
    <ul style={{ listStyle: 'none', margin: '22.5px 0 0', padding: 0, display: 'grid', gap: 10 }}>
      {['Unlimited projects', 'Priority support', 'Advanced analytics'].map((line) => (
        <li key={line} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {check}
          {line}
        </li>
      ))}
    </ul>
    <span style={{ marginTop: 73.5, display: 'grid', placeItems: 'center', height: 38, borderRadius: 10, background: 'currentColor' }}>
      <span style={{ fontWeight: 500, filter: 'invert(1) grayscale(1) contrast(9)' }}>Upgrade to Pro</span>
    </span>
  </div>
);

/** A card whose surface fills with twinkling pixels in a wave, with a cursor spotlight, glow and click ripple. */
export function PixelBloomCard({
  variant = 'default',
  colors,
  glowColor,
  gap,
  pixelSize = 2,
  speed,
  shape = 'square',
  origin = 'center',
  revealDuration = 600,
  spotlight = 0.5,
  glow = 0.5,
  opacity = 1,
  fade = 0,
  trigger = 'hover',
  clickPulse = true,
  intro = true,
  introDelay = 0,
  noFocus,
  theme = 'dark',
  radius = 24,
  className = '',
  style,
  children,
}: PixelBloomCardProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const preset = VARIANTS[variant] ?? VARIANTS.default;
  const list = typeof colors === 'string' ? colors.split(',').map((c) => c.trim()).filter(Boolean) : colors ?? [];
  const palette = (list.length ? list : preset.colors).join(',');
  const step = Math.max(2, gap ?? preset.gap);
  const pace = speed ?? preset.speed;
  const focusOff = noFocus ?? preset.noFocus;
  const tint = glowColor ?? preset.glow;

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!el || !cv || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tones = palette.split(',');
    let pixels: Pixel[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let frame = 0;
    let last = 0;
    let on = trigger === 'always';
    let hover = false;
    let focus = false;
    let latched = false;
    let playing = false;
    let since = 0;
    let px = -1e4;
    let py = -1e4;
    let lit = 0;
    let visible = false;
    let timer = 0;
    let played = false;
    const pulses: { x: number; y: number; t: number }[] = [];

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = el.clientWidth;
      h = el.clientHeight;
      cv.width = Math.max(1, Math.round(w * dpr));
      cv.height = Math.max(1, Math.round(h * dpr));
      pixels = [];
      for (let x = step / 2; x < w; x += step) {
        for (let y = step / 2; y < h; y += step) {
          const ex = Math.abs(x - w / 2) / (w / 2);
          const ey = Math.abs(y - h / 2) / (h / 2);
          pixels.push({
            x,
            y,
            color: tones[Math.floor(Math.random() * tones.length)],
            max: pixelSize * (0.35 + Math.random() * 0.65),
            size: 0,
            delay: 0,
            phase: Math.random() * Math.PI * 2,
            rate: 0.6 + Math.random() * 1.6,
            edge: Math.min(1, Math.max(ex, ey) ** 1.6),
          });
        }
      }
      aim(w / 2, h / 2);
      wake();
    };
    const aim = (x: number, y: number) => {
      const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) || 1;
      for (const p of pixels) p.delay = (Math.hypot(p.x - x, p.y - y) / far) * revealDuration;
    };
    const set = (next: boolean) => {
      if (next === on) return;
      on = next;
      since = 0;
      el.toggleAttribute('data-active', on);
      wake();
    };
    const sync = () => set(trigger === 'always' || playing || (trigger === 'click' ? latched : hover || focus));
    const draw = (now: number) => {
      const dt = Math.min(now - last, 50);
      last = now;
      since += dt;
      const t = now / 1000;
      const want = on && px > -1e3 ? 1 : 0;
      lit += (want - lit) * Math.min(1, dt / 140);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      let busy = Math.abs(want - lit) > 0.01;
      for (let i = pulses.length - 1; i >= 0; i -= 1) {
        pulses[i].t += dt;
        if (pulses[i].t > 1400) pulses.splice(i, 1);
      }
      if (pulses.length) busy = true;
      const twinkle = (pace / 100) * 5;
      for (const p of pixels) {
        let goal = 0;
        if (on && since >= p.delay) goal = pace > 0 && !still ? p.max * (0.55 + 0.45 * Math.sin(p.phase + t * p.rate * twinkle)) : p.max;
        const ease = on ? 0.012 : 0.008;
        p.size += (goal - p.size) * Math.min(1, dt * ease);
        if (still) p.size = goal;
        if (p.size < 0.05) {
          if (on && since < p.delay + 400) busy = true;
          continue;
        }
        if (Math.abs(goal - p.size) > 0.04) busy = true;
        let grow = 1;
        let alpha = 1 - fade * (1 - p.edge);
        if (spotlight > 0 && lit > 0.01) {
          const near = Math.max(0, 1 - Math.hypot(p.x - px, p.y - py) / 110);
          grow += near * spotlight * 1.6 * lit;
          alpha = Math.min(1, alpha + near * spotlight * lit);
        }
        for (const pulse of pulses) {
          const ring = Math.abs(Math.hypot(p.x - pulse.x, p.y - pulse.y) - pulse.t * 0.55);
          if (ring < 34) {
            const hit = (1 - ring / 34) * (1 - pulse.t / 1400);
            grow += hit * 1.4;
            alpha = Math.min(1, alpha + hit);
          }
        }
        if (alpha <= 0.01) continue;
        const s = p.size * grow;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        if (shape === 'circle') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, s / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - s * 0.7);
          ctx.lineTo(p.x + s * 0.7, p.y);
          ctx.lineTo(p.x, p.y + s * 0.7);
          ctx.lineTo(p.x - s * 0.7, p.y);
          ctx.fill();
        } else {
          ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
      const glowEl = light.current;
      if (glowEl) {
        glowEl.style.opacity = String(lit * glow * 0.5);
        glowEl.style.setProperty('--pk-x', `${px}px`);
        glowEl.style.setProperty('--pk-y', `${py}px`);
      }
      const twinkling = on && pace > 0 && !still && visible;
      frame = busy || twinkling ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    const local = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const k = box.width / (el.offsetWidth || 1) || 1;
      return [(event.clientX - box.left) / k, (event.clientY - box.top) / k];
    };
    const onEnter = (event: PointerEvent) => {
      hover = true;
      [px, py] = local(event);
      if (!on) aim(origin === 'pointer' ? px : w / 2, origin === 'pointer' ? py : h / 2);
      sync();
    };
    const onMove = (event: PointerEvent) => {
      [px, py] = local(event);
      wake();
    };
    const onLeave = () => {
      hover = false;
      px = -1e4;
      py = -1e4;
      sync();
      wake();
    };
    const onDown = (event: PointerEvent) => {
      const [x, y] = local(event);
      if (trigger === 'click') {
        latched = !latched;
        if (latched) aim(origin === 'pointer' ? x : w / 2, origin === 'pointer' ? y : h / 2);
        sync();
      }
      if (clickPulse && !still) pulses.push({ x, y, t: 0 });
      wake();
    };
    const onFocus = () => {
      if (focusOff) return;
      focus = true;
      if (!on) aim(w / 2, h / 2);
      sync();
    };
    const onBlur = () => {
      focus = false;
      sync();
    };
    const ro = new ResizeObserver(build);
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && intro && !played && trigger !== 'always' && !still) {
        played = true;
        timer = window.setTimeout(() => {
          playing = true;
          sync();
          timer = window.setTimeout(() => {
            playing = false;
            sync();
          }, revealDuration + 900);
        }, introDelay);
      }
      if (visible) wake();
    });
    io.observe(el);
    el.toggleAttribute('data-active', on);
    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('focusin', onFocus);
    el.addEventListener('focusout', onBlur);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('focusin', onFocus);
      el.removeEventListener('focusout', onBlur);
    };
  }, [palette, step, pace, pixelSize, shape, origin, revealDuration, spotlight, glow, fade, trigger, clickPulse, intro, introDelay, focusOff]);

  const dark = theme === 'dark';
  return (
    <div
      ref={root}
      data-slot="pixel-bloom-card"
      data-theme={theme}
      tabIndex={focusOff ? undefined : 0}
      className={cn(S.root, className)}
      style={{
        borderRadius: radius,
        color: dark ? '#fafafa' : '#18181b',
        background: dark ? 'linear-gradient(180deg, #17171d, #101014)' : 'linear-gradient(180deg, #ffffff, #f4f4f5)',
        border: `1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
        ...style,
      }}
    >
      <div ref={light} aria-hidden className={S.fill} style={{ opacity: 0, background: `radial-gradient(circle 220px at var(--pk-x, 50%) var(--pk-y, 50%), color-mix(in srgb, ${tint} ${Math.round(opacity * 100)}%, transparent), transparent 70%)` }} />
      <canvas ref={canvas} aria-hidden className={S.fill} style={{ opacity }} />
      <div className={S.body}>{children ?? SAMPLE}</div>
    </div>
  );
}
