'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';

export type HubPulsesNode = {
  /** Content inside the node; a small dot when empty. */
  content?: ReactNode;
  /** Accessible name of the node. */
  label?: string;
};

export type HubPulsesProps = {
  /** The nodes around the hub, spread evenly. */
  nodeItems?: HubPulsesNode[];
  /** Content inside the hub; a stack mark when empty. */
  centerContent?: ReactNode;
  /** Width and height of the hub, in px. */
  centerSize?: number;
  /** Width and height of each node, in px. */
  nodeSize?: number;
  /** Seconds a pulse takes to reach a node. */
  pulseDuration?: number;
  /** Seconds between the start of two pulses. */
  pulseInterval?: number;
  /** Length of a pulse, as a share of its line. */
  pulseLength?: number;
  /** Thickness of the lines, in px. */
  lineWidth?: number;
  /** Thickness of a pulse, as a multiple of the line. */
  pulseWidth?: number;
  /** Blur at the ends of a pulse. */
  pulseSoftness?: number;
  /** Line color in dark mode. */
  lineColor?: string;
  /** Line color in light mode. */
  lineColorLight?: string;
  /** Pulse color in dark mode. */
  pulseColor?: string;
  /** Pulse color in light mode. */
  pulseColorLight?: string;
  /** Glow color in dark mode. */
  glowColor?: string;
  /** Glow color in light mode. */
  glowColorLight?: string;
  /** Strength of the glow around the hub when a pulse leaves. */
  maxGlowIntensity?: number;
  /** How slowly the glow fades; closer to 1 is slower. */
  glowDecay?: number;
  /** Corner rounding of the hub and nodes, 0 square to 70 round. */
  borderRadius?: number;
  /** How far the nodes sit from the hub, as a share of the space. */
  nodeDistance?: number;
  /** Turns off the node flash and the hub glow. */
  disableBlinking?: boolean;
  className?: string;
};

const subscribe = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  const scheme = window.matchMedia('(prefers-color-scheme: dark)');
  scheme.addEventListener('change', notify);
  return () => {
    observer.disconnect();
    scheme.removeEventListener('change', notify);
  };
};
const isDark = () => {
  const root = document.documentElement;
  if (root.classList.contains('dark') || root.dataset.theme === 'dark') return true;
  if (root.classList.contains('light') || root.dataset.theme === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const DEFAULT_NODES: HubPulsesNode[] = Array.from({ length: 8 }, (_, i) => ({ label: `Node ${i + 1}` }));

const S = {
  root: 'relative h-[500px] w-full overflow-hidden',
  lines: 'pointer-events-none absolute inset-0 size-full',
  halo: 'pointer-events-none absolute rounded-full',
  hub: 'absolute z-[2] grid place-items-center border border-solid bg-[var(--card)]',
  node: 'absolute z-[2] grid place-items-center border border-solid border-[var(--border)] bg-[var(--card)] shadow-[0_6px_16px_-8px_rgba(0,0,0,0.3)]',
  dot: 'block size-2.5 rounded-full',
};

const STACK = (
  <svg viewBox="0 0 24 24" width="46%" height="46%" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
    <path d="m3 12 9 4.5 9-4.5" />
    <path d="m3 16.5 9 4.5 9-4.5" />
  </svg>
);

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function HubPulses({
  nodeItems = DEFAULT_NODES,
  centerContent,
  centerSize = 120,
  nodeSize = 60,
  pulseDuration = 5,
  pulseInterval = 10,
  pulseLength = 0.4,
  lineWidth = 2,
  pulseWidth = 1,
  pulseSoftness = 10,
  lineColor = '#1c1c1c',
  lineColorLight = '#e0e0e0',
  pulseColor = '#e724eb',
  pulseColorLight = '#e724eb',
  glowColor = '#e724eb',
  glowColorLight = '#e724eb',
  maxGlowIntensity = 25,
  glowDecay = 0.95,
  borderRadius = 35,
  nodeDistance = 0.7,
  disableBlinking = false,
  className = '',
}: HubPulsesProps) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const box = useRef<HTMLDivElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const halo = useRef<HTMLSpanElement>(null);
  const hub = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const count = nodeItems.length;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const pulse = dark ? pulseColor : pulseColorLight;
  const glow = dark ? glowColor : glowColorLight;
  const line = dark ? lineColor : lineColorLight;
  const { w, h } = size;
  const cx = w / 2;
  const cy = h / 2;
  const rx = Math.max(nodeDistance * (w / 2 - nodeSize / 2 - 4), 0);
  const ry = Math.max(nodeDistance * (h / 2 - nodeSize / 2 - 4), 0);
  const points = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry };
  });
  const curve = (p: { x: number; y: number }) => {
    const start = cx + Math.sign(p.x - cx || 1) * (centerSize / 2);
    const mid = (start + p.x) / 2;
    return `M${start} ${cy} C${mid} ${cy} ${mid} ${p.y} ${p.x - Math.sign(p.x - cx || 1) * (nodeSize / 2) * (Math.abs(p.x - cx) < 1 ? 0 : 1)} ${p.y}`;
  };
  const straight = (p: { x: number; y: number }) => `M${cx} ${cy + Math.sign(p.y - cy || 1) * (centerSize / 2)} L${p.x} ${p.y - Math.sign(p.y - cy || 1) * (nodeSize / 2)}`;
  const route = (p: { x: number; y: number }) => (Math.abs(p.x - cx) < 1 ? straight(p) : curve(p));

  useEffect(() => {
    if (!w || !h) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let last = start;
    let intensity = 0;
    let lastCycle = -1;
    let frame = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const elapsed = (now - start) / 1000 - 0.4;
      const cycle = Math.floor(elapsed / pulseInterval);
      const local = elapsed - cycle * pulseInterval;
      if (cycle !== lastCycle && elapsed >= 0) {
        lastCycle = cycle;
        intensity = 1;
      }
      intensity *= Math.pow(glowDecay, dt * 60);
      const t = elapsed < 0 ? -1 : local / pulseDuration;
      const arrived = t >= 1 ? Math.max(0, 1 - (local - pulseDuration) * 1.4) : 0;
      paths.current.forEach((path) => {
        if (!path) return;
        const head = Math.min(Math.max(ease(Math.min(t, 1)), 0), 1) * (1 + pulseLength);
        path.style.strokeDashoffset = String(pulseLength - head);
        path.style.opacity = t < 0 || t > 1 + pulseLength ? '0' : '1';
      });
      dots.current.forEach((dot) => {
        if (dot) dot.style.opacity = disableBlinking ? '0.55' : String(0.3 + 0.7 * arrived);
      });
      const level = disableBlinking ? 0 : Math.max(intensity, t >= 0 && t < 1 ? 0.45 * (1 - t) : 0);
      if (halo.current) halo.current.style.opacity = String(level);
      if (hub.current) hub.current.style.boxShadow = `0 0 ${level * maxGlowIntensity}px ${level * maxGlowIntensity * 0.25}px color-mix(in srgb, ${glow} 70%, transparent)`;
      frame = requestAnimationFrame(tick);
    };
    if (still) {
      dots.current.forEach((dot) => dot && (dot.style.opacity = '0.6'));
      return;
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [w, h, count, pulseDuration, pulseInterval, pulseLength, glowDecay, maxGlowIntensity, disableBlinking, glow, nodeDistance, centerSize, nodeSize]);

  const round = (px: number) => (px * borderRadius) / 130;

  return (
    <div ref={box} data-slot="hub-pulses" className={`${S.root} ${className}`}>
      <svg className={S.lines} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        {points.map((p, i) => (
          <g key={i} fill="none" strokeLinecap="round">
            <path d={route(p)} stroke={line} strokeWidth={lineWidth} />
            <path
              ref={(el) => {
                paths.current[i] = el;
              }}
              d={route(p)}
              pathLength={1}
              stroke={pulse}
              strokeWidth={Math.max(lineWidth * pulseWidth, 0.5) + 1}
              strokeDasharray={`${pulseLength} 2`}
              style={{ strokeDashoffset: pulseLength, opacity: 0, filter: `blur(${pulseSoftness / 10}px) drop-shadow(0 0 ${pulseSoftness / 3}px ${pulse})` }}
            />
          </g>
        ))}
      </svg>
      <span ref={halo} className={S.halo} style={{ left: cx - centerSize * 1.7, top: cy - centerSize * 1.7, width: centerSize * 3.4, height: centerSize * 3.4, opacity: 0, background: `radial-gradient(closest-side, color-mix(in srgb, ${glow} 38%, transparent), transparent)` }} />
      <div ref={hub} className={S.hub} style={{ left: cx - centerSize / 2, top: cy - centerSize / 2, width: centerSize, height: centerSize, borderRadius: round(centerSize), borderColor: `color-mix(in srgb, ${pulse} 55%, var(--border))`, color: pulse }}>
        {centerContent ?? STACK}
      </div>
      {points.map((p, i) => (
        <div key={i} role="img" aria-label={nodeItems[i].label ?? `Node ${i + 1}`} className={S.node} style={{ left: p.x - nodeSize / 2, top: p.y - nodeSize / 2, width: nodeSize, height: nodeSize, borderRadius: round(nodeSize) } as CSSProperties}>
          {nodeItems[i].content ?? (
            <span
              ref={(el) => {
                dots.current[i] = el;
              }}
              className={S.dot}
              style={{ background: pulse, opacity: 0.55 }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
