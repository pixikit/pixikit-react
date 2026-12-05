'use client';

import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import './torch-card.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type TorchCardProps = {
  /** Content of the card. */
  children?: ReactNode;
  /** Color of the light. Any CSS color works and its alpha is respected. Defaults to white on dark cards and near black on light ones. */
  spotlightColor?: string;
  /** Brightness of the light on the card surface, from 0 to 1. */
  intensity?: number;
  /** Radius of the light in px. */
  spotlightSize?: number;
  /** How gradually the light fades out. 0 gives a crisp disc, 1 a soft glow that fades from the center. */
  softness?: number;
  /** Circle is a round spotlight around the pointer. Beam pours light down from the top edge toward it, like a stage light. */
  shape?: 'circle' | 'beam';
  /** How much the card edge catches the light near the pointer, from 0 to 1. */
  borderGlow?: number;
  /** Distance in px outside the card at which the light starts to reach it. Cards placed together share one light this way. 0 lights a card only while hovered. */
  proximity?: number;
  /** How far the light floats behind the pointer. 0 sticks to it. */
  smoothing?: number;
  /** Lets the light drift slowly across the card while nothing points at it, which keeps cards alive on touch screens. */
  ambient?: boolean;
  /** The light swells and brightens while the card is pressed. */
  flare?: boolean;
  /** Film grain inside the light, from 0 to 1. A little removes banding from large soft gradients. */
  grain?: number;
  /** Surface, border and light treatment for dark or light pages. Override the colors with the --spotlight-card-surface and --spotlight-card-border CSS variables. */
  theme?: 'dark' | 'light';
  /** Extra class names for the card. */
  className?: string;
  /** Inline styles for the card. */
  style?: CSSProperties;
};

const S = {
  root: 'pk-torch-card__root',
  layer: 'pk-torch-card__layer',
  body: 'pk-torch-card__body',
};

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")";

const icon = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const chip: CSSProperties = { padding: '5px 10px', borderRadius: 8, fontSize: 12, lineHeight: '12px', fontWeight: 500, background: 'color-mix(in srgb, currentColor 10%, transparent)' };
const dim: CSSProperties = { opacity: 0.6 };

const SAMPLE = (
  <div style={{ width: 282, fontFamily: 'inherit' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <span aria-hidden style={{ display: 'grid', placeItems: 'center', width: 60, height: 60, borderRadius: '50%', background: 'linear-gradient(140deg, #f4f4f5, #a1a1aa)', color: '#18181b', fontWeight: 600, fontSize: 20 }}>
        ML
      </span>
      <span aria-hidden style={{ display: 'grid', placeItems: 'center', width: 36, height: 36, margin: '-4px -6px 0 0', borderRadius: '50%' }}>
        <svg {...icon}>
          <path d="M12 3v12M8 7l4-4 4 4M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6" />
        </svg>
      </span>
    </div>
    <h3 style={{ margin: '16px 0 0', fontSize: 23.2, fontWeight: 500, lineHeight: '27.8px' }}>Maya Lindqvist</h3>
    <p style={{ margin: '4.2px 0 0', fontSize: 15, lineHeight: '22.5px', ...dim }}>Product designer</p>
    <div style={{ display: 'flex', gap: 8, marginTop: 14.5 }}>
      <span style={chip}>Figma</span>
      <span style={chip}>UX Design</span>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', textAlign: 'center', marginTop: 24 }}>
      {[
        ['★ 4.5', 'Rating'],
        ['$15K+', 'Earned'],
        ['$80/hr', 'Rate'],
      ].map(([value, label]) => (
        <div key={label}>
          <div style={{ fontSize: 15, lineHeight: '22.5px', fontWeight: 500 }}>{value}</div>
          <div style={{ marginTop: 4, fontSize: 12, lineHeight: '18px', ...dim }}>{label}</div>
        </div>
      ))}
    </div>
    <div style={{ display: 'flex', gap: 10, marginTop: 23.5 }}>
      <span style={{ flex: 1, display: 'grid', placeItems: 'center', height: 48, borderRadius: 24, fontSize: 15, fontWeight: 500, background: 'color-mix(in srgb, currentColor 9%, transparent)', border: '1px solid color-mix(in srgb, currentColor 8%, transparent)' }}>
        Get in touch
      </span>
      <span style={{ display: 'grid', placeItems: 'center', width: 48, height: 48, borderRadius: '50%', background: 'color-mix(in srgb, currentColor 9%, transparent)', border: '1px solid color-mix(in srgb, currentColor 8%, transparent)' }}>
        <svg {...icon} aria-hidden>
          <path d="M6 4h12v16l-6-4-6 4z" />
        </svg>
      </span>
    </div>
  </div>
);

/** A card lit by a soft spotlight that follows the pointer, catches its edge and reaches nearby cards. */
export function TorchCard({
  children,
  spotlightColor,
  intensity = 0.15,
  spotlightSize = 240,
  softness = 0.7,
  shape = 'circle',
  borderGlow = 0.6,
  proximity = 80,
  smoothing = 0.3,
  ambient = false,
  flare = true,
  grain = 0,
  theme = 'dark',
  className = '',
  style,
  ...rest
}: TorchCardProps & Omit<HTMLAttributes<HTMLDivElement>, keyof TorchCardProps>) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now();
    let tx = el.offsetWidth / 2;
    let ty = el.offsetHeight / 2;
    let x = tx;
    let y = ty;
    let o = 0;
    let to = 0;
    let f = 0;
    let tf = 0;
    let frame = 0;
    let last = t0;
    let near = false;
    let placed = false;
    let visible = true;

    const tick = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const drifting = ambient && !near && !still && visible;
      if (drifting) {
        const t = (now - t0) / 1000;
        tx = w * (0.5 + 0.36 * Math.sin(t * 0.5));
        ty = h * (0.5 + 0.34 * Math.sin(t * 0.37 + 1.3));
        to = 0.7;
      }
      const k = still || smoothing <= 0 ? 1 : 1 - Math.exp(-dt / (smoothing * 0.3));
      if (!placed) {
        x = tx;
        y = ty;
        placed = true;
      }
      x += (tx - x) * k;
      y += (ty - y) * k;
      o += (to - o) * (still ? 1 : 1 - Math.exp(-dt * 9));
      f += (tf - f) * (still ? 1 : 1 - Math.exp(-dt * 12));
      el.style.setProperty('--pk-x', `${x.toFixed(1)}px`);
      el.style.setProperty('--pk-y', `${y.toFixed(1)}px`);
      el.style.setProperty('--pk-o', o.toFixed(3));
      el.style.setProperty('--pk-f', f.toFixed(3));
      const moving = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 || Math.abs(to - o) > 0.004 || Math.abs(tf - f) > 0.004;
      frame = moving || drifting ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const k = box.width / (el.offsetWidth || 1) || 1;
      const px = (event.clientX - box.left) / k;
      const py = (event.clientY - box.top) / k;
      const d = Math.hypot(Math.max(-px, 0, px - el.offsetWidth), Math.max(-py, 0, py - el.offsetHeight));
      near = d <= proximity;
      if (near) {
        if (to === 0 && o < 0.02) placed = false;
        tx = px;
        ty = py;
        to = d === 0 ? 1 : 1 - (d / proximity) * 0.6;
      } else {
        to = 0;
      }
      wake();
    };
    const onDown = (event: PointerEvent) => {
      if (!flare || !el.contains(event.target as Node)) return;
      tf = 1;
      wake();
    };
    const release = () => {
      tf = 0;
      wake();
    };
    const away = () => {
      near = false;
      to = 0;
      tf = 0;
      wake();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    io.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', release, { passive: true });
    document.documentElement.addEventListener('pointerleave', away);
    wake();
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      document.documentElement.removeEventListener('pointerleave', away);
    };
  }, [proximity, smoothing, ambient, flare]);

  const dark = theme === 'dark';
  const color = spotlightColor ?? (dark ? '#ffffff' : '#0a0a0a');
  const size = `calc(${spotlightSize}px * (1 + var(--pk-f, 0) * 0.35))`;
  const inner = `${((1 - softness) * 96).toFixed(1)}%`;
  const at = 'var(--pk-x, 50%) var(--pk-y, 50%)';
  const disc = `radial-gradient(circle ${size} at ${at}, #000 0%, #000 ${inner}, transparent 100%)`;
  const light =
    shape === 'beam'
      ? `radial-gradient(ellipse calc(${size} * 0.55) 150% at var(--pk-x, 50%) 0%, ${color} 0%, ${color} ${((1 - softness) * 60).toFixed(1)}%, transparent 100%)`
      : `radial-gradient(circle ${size} at ${at}, ${color} 0%, ${color} ${inner}, transparent 100%)`;
  const lit = (amount: number, boost: number) => `calc(var(--pk-o, 0) * min(1, ${amount} * (1 + var(--pk-f, 0) * ${boost})))`;

  return (
    <div
      {...rest}
      ref={root}
      data-slot="torch-card"
      data-theme={theme}
      className={cn(S.root, className)}
      style={{
        borderRadius: 28,
        padding: 23,
        color: dark ? '#fafafa' : '#18181b',
        background: `var(--spotlight-card-surface, ${dark ? '#111113' : '#ffffff'})`,
        border: `1px solid var(--spotlight-card-border, ${dark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.1)'})`,
        boxShadow: dark ? '0 18px 40px -18px rgba(0,0,0,0.6)' : '0 18px 40px -22px rgba(0,0,0,0.25)',
        ...style,
      }}
    >
      <div aria-hidden className={S.layer} style={{ background: light, opacity: lit(intensity, 0.8) }} />
      {grain > 0 && (
        <div aria-hidden className={S.layer} style={{ backgroundImage: GRAIN, mixBlendMode: dark ? 'screen' : 'multiply', filter: dark ? 'none' : 'invert(1)', opacity: lit(grain * 0.5, 0.4), maskImage: disc, WebkitMaskImage: disc }} />
      )}
      <div
        aria-hidden
        className={S.layer}
        style={{
          borderRadius: 'inherit',
          padding: 1,
          margin: -1,
          background: `radial-gradient(circle calc(${size} * 0.9) at calc(var(--pk-x, 50%) + 1px) calc(var(--pk-y, 50%) + 1px), ${color}, transparent 75%)`,
          opacity: lit(borderGlow, 0.5),
          mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
        }}
      />
      <div className={S.body}>{children ?? SAMPLE}</div>
    </div>
  );
}
