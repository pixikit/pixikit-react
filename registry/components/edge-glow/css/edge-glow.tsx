'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import './edge-glow.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type EdgeGlowProps = {
  /** Content rendered inside the card. */
  children?: ReactNode;
  /** Additional CSS classes for the outer wrapper. */
  className?: string;
  /** How close the pointer must be to the edge for the glow to appear (0-100). */
  edgeSensitivity?: number;
  /** HSL values for the glow color, as "H S L" (e.g. "40 80 80"). */
  glowColor?: string;
  /** Background color of the card. */
  backgroundColor?: string;
  /** Corner radius of the card in pixels. */
  borderRadius?: number;
  /** How far the outer glow extends beyond the card in pixels. */
  glowRadius?: number;
  /** Multiplier for glow opacity (0.1-3.0). */
  glowIntensity?: number;
  /** Width of the directional cone mask as a percentage (5-45). */
  coneSpread?: number;
  /** Play an intro sweep animation on mount. */
  animated?: boolean;
  /** Array of 3 hex colors for the mesh gradient border, distributed across positions. */
  colors?: string[];
};

const S = {
  root: 'pk-edge-glow__root',
  fill: 'pk-edge-glow__fill',
  body: 'pk-edge-glow__body',
};

const SAMPLE = (
  <div style={{ width: 371.3, maxWidth: '100%' }}>
    <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor" aria-hidden style={{ display: 'block' }}>
      <path d="M9 3l1.7 4.6L15.3 9.3l-4.6 1.7L9 15.6l-1.7-4.6L2.7 9.3l4.6-1.7zM17.500 13l1 2.700 2.700 1-2.700 1-1 2.700-1-2.700-2.700-1 2.700-1z" />
    </svg>
    <h3 style={{ display: 'block', margin: '16px 0 0', fontSize: 22.4, lineHeight: '33.6px', fontWeight: 600 }}>Hover Near the Edges</h3>
    <p style={{ margin: '4.4px 0 0', fontSize: 14, lineHeight: '21px', opacity: 0.6 }}>Move your cursor close to the card border to see the colored glow effect follow your pointer direction.</p>
  </div>
);

/** A card whose border and outer glow light up in the direction of the pointer as it nears the edge. */
export function EdgeGlow({
  children,
  className = '',
  edgeSensitivity = 30,
  glowColor = '40 80 80',
  backgroundColor = '#120F17',
  borderRadius = 28,
  glowRadius = 40,
  glowIntensity = 1,
  coneSpread = 25,
  animated = false,
  colors = ['#c084fc', '#f472b6', '#38bdf8'],
}: EdgeGlowProps) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let last = 0;
    let angle = 45;
    let goal = 45;
    let power = 0;
    let want = 0;
    let sweep = animated && !still ? 0 : -1;

    const draw = () => {
      el.style.setProperty('--pk-a', `${angle.toFixed(1)}deg`);
      el.style.setProperty('--pk-p', power.toFixed(3));
    };
    const tick = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      if (sweep >= 0) {
        sweep += dt / 1.6;
        goal = 110 + sweep * 360;
        want = Math.min(1, Math.sin(Math.min(1, sweep) * Math.PI) * 1.8);
        if (sweep >= 1) {
          sweep = -1;
          want = 0;
        }
      }
      const turn = ((goal - angle + 540) % 360) - 180;
      angle += turn * (still ? 1 : 1 - Math.exp(-dt * 16));
      power += (want - power) * (still ? 1 : 1 - Math.exp(-dt * 9));
      draw();
      frame = Math.abs(turn) > 0.2 || Math.abs(want - power) > 0.004 || sweep >= 0 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const kx = Math.abs(dx) / (box.width / 2 || 1);
      const ky = Math.abs(dy) / (box.height / 2 || 1);
      const reach = Math.max(kx, ky);
      goal = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      const from = Math.min(0.99, Math.max(0, edgeSensitivity) / 100);
      want = reach > 1.04 ? 0 : Math.max(0, Math.min(1, (Math.min(1, reach) - from) / (1 - from)));
      if (sweep >= 0) sweep = -1;
      wake();
    };
    const off = () => {
      want = 0;
      wake();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', off);
    draw();
    wake();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', off);
    };
  }, [edgeSensitivity, animated]);

  const [c1 = '#c084fc', c2 = '#f472b6', c3 = '#38bdf8'] = colors;
  const half = (Math.max(5, Math.min(45, coneSpread)) / 100) * 360;
  const cone = `conic-gradient(from calc(var(--pk-a, 45deg) - ${half}deg) at 50% 50%, transparent 0deg, #000 ${half * 0.6}deg, #000 ${half * 1.4}deg, transparent ${half * 2}deg, transparent 360deg)`;
  const glow = `hsl(${glowColor.trim().split(/[\s,]+/).map((v, i) => (i && !v.endsWith('%') ? `${v}%` : v)).join(' ')}`;
  const mesh = `radial-gradient(at 50% 0%, ${glow}) 0%, transparent 55%), radial-gradient(at 0% 50%, ${c1} 0%, transparent 60%), radial-gradient(at 100% 55%, ${c2} 0%, transparent 60%), radial-gradient(at 50% 100%, ${c3} 0%, transparent 60%), linear-gradient(${c1}, ${c2})`;
  const strength = `calc(var(--pk-p, 0) * ${glowIntensity})`;

  return (
    <div ref={root} data-slot="edge-glow" className={cn(S.root, className)} style={{ borderRadius, background: backgroundColor, color: '#fafafa', border: '1px solid rgba(255,255,255,0.09)' }}>
      <div aria-hidden className={S.fill} style={{ inset: -glowRadius - 1, opacity: strength, maskImage: cone, WebkitMaskImage: cone, zIndex: -1 }}>
        <div
          style={{
            position: 'absolute',
            inset: glowRadius,
            borderRadius,
            boxShadow: `0 0 ${glowRadius * 0.55}px ${glowRadius * 0.08}px ${glow} / 0.55), 0 0 ${glowRadius * 0.2}px ${glow} / 0.6)`,
          }}
        />
      </div>
      <div aria-hidden className={S.fill} style={{ inset: -1, borderRadius: 'inherit', overflow: 'hidden', opacity: `calc(${strength} * 0.5)`, maskImage: cone, WebkitMaskImage: cone }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', boxShadow: `inset 0 0 ${glowRadius}px ${glowRadius * 0.1}px color-mix(in srgb, ${c1} 55%, transparent)` }} />
      </div>
      <div
        aria-hidden
        className={S.fill}
        style={{
          inset: -1,
          borderRadius: 'inherit',
          padding: 1,
          opacity: `min(0.6, ${strength} * 0.6)`,
          background: mesh,
          mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
        }}
      />
      <div aria-hidden className={S.fill} style={{ inset: -1, borderRadius: 'inherit', opacity: `min(1, ${strength} * 1.4)`, maskImage: cone, WebkitMaskImage: cone }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            padding: 1.5,
            background: `linear-gradient(${glow} / 0.8), ${glow} / 0.8)), ${mesh}`,
            filter: 'brightness(1.25)',
            mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
            WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            WebkitMaskComposite: 'xor',
          }}
        />
      </div>
      <div className={S.body} style={{ padding: 32 }}>
        {children ?? SAMPLE}
      </div>
    </div>
  );
}
