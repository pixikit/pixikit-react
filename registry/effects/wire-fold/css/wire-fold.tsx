'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { easeInOut, hinge, mountWire, type V3, type WireFace } from '@/lib/pixikit/wire-3d';
import './wire-fold.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type WireFoldProps = {
  /** The shape it rests as: a flat net of six squares, or the cube they fold into. */
  rest?: 'net' | 'cube';
  /** What folds it: the pointer over it, a repeating loop, or only the active prop. */
  trigger?: 'hover' | 'loop' | 'none';
  /** Folds it to the other shape and brightens the lines, for a parent that tracks hover or focus itself. */
  active?: boolean;
  /** Seconds one fold takes. */
  duration?: number;
  /** The colour behind the drawing. Dark by default, so it looks the same on light pages; use transparent to show the page. */
  backgroundColor?: string;
  /** The colour of the lines at rest. */
  lineColor?: string;
  /** The colour of the lines while it is hovered or active. */
  activeColor?: string;
  /** The colour of the corner markers. */
  accent?: string;
  /** The shape of the corner markers. */
  marker?: 'diamond' | 'hexagon' | 'square' | 'circle';
  /** Size of a corner marker, in pixels. */
  markerSize?: number;
  /** Width of the lines, in pixels. */
  lineWidth?: number;
  /** Size of the drawing inside the frame. */
  scale?: number;
  /** Turn of the view, in degrees. */
  angle?: number;
  /** How far the view looks down from above, in degrees. */
  tilt?: number;
  /** Brightens the lines under the pointer. */
  interactive?: boolean;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'pk-wire-fold',
  canvas: 'pk-wire-fold-canvas',
};

const SQUARE: V3[] = [
  [-0.5, 0, -0.5],
  [0.5, 0, -0.5],
  [0.5, 0, 0.5],
  [-0.5, 0, 0.5],
];

const clamp = (x: number) => Math.min(1, Math.max(0, x));

function net(k: number): WireFace[] {
  const fold = (i: number) => 90 * easeInOut(clamp(k * 1.5 - i * 0.12));
  const lid = 90 * easeInOut(clamp(k * 2.2 - 1.2));
  const at = (dx: number, dz: number) => SQUARE.map(([x, y, z]): V3 => [x + dx, y, z + dz]);
  const out = (pts: V3[], move: (p: V3) => V3): { pts: V3[]; normal: V3 } => {
    const o = move([0, 0, 0]);
    const n = move([0, -1, 0]);
    return { pts: pts.map(move), normal: [n[0] - o[0], n[1] - o[1], n[2] - o[2]] };
  };
  const front = (p: V3) => hinge(p, [0, 0, 0.5], 'x', -fold(0));
  const right = (p: V3) => hinge(p, [0.5, 0, 0], 'z', fold(1));
  const back = (p: V3) => hinge(p, [0, 0, -0.5], 'x', fold(2));
  const left = (p: V3) => hinge(p, [-0.5, 0, 0], 'z', -fold(3));
  const top = (p: V3) => front(hinge(p, [0, 0, 1.5], 'x', -lid));
  return [
    { pts: SQUARE, normal: [0, -1, 0], marks: true },
    out(at(0, 1), front),
    out(at(1, 0), right),
    out(at(0, -1), back),
    out(at(-1, 0), left),
    out(at(0, 2), top),
  ];
}

/** A flat net of six squares drawn in lines that folds up into a cube, side by side and the lid last, then opens flat again. Back faces turn dotted once it closes and the base corners carry accent markers. */
export function WireFold({
  rest = 'net',
  trigger = 'hover',
  active = false,
  duration = 1.4,
  backgroundColor = '#0a0a0b',
  lineColor = '#71717a',
  activeColor = '#f4f4f5',
  accent = '#38bdf8',
  marker = 'square',
  markerSize = 6,
  lineWidth = 1,
  scale = 1,
  angle = 30,
  tilt = 32,
  interactive = true,
  className,
  style,
}: WireFoldProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const wake = useRef<() => void>(() => {});
  const latest = useRef({ rest, trigger, active, duration, backgroundColor, lineColor, activeColor, accent, marker, markerSize, lineWidth, scale, angle, tilt, interactive });

  useEffect(() => {
    latest.current = { rest, trigger, active, duration, backgroundColor, lineColor, activeColor, accent, marker, markerSize, lineWidth, scale, angle, tilt, interactive };
    wake.current();
  });

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host) return;
    let k = -1;
    let loopAt = 0;
    let looped = false;
    const wire = mountWire(el, host, {
      look: () => {
        const v = latest.current;
        return { ...v, yaw: v.angle, pitch: v.tilt, interactive: v.interactive && v.trigger === 'hover' };
      },
      scene: ({ t, dt, hover, reduced }) => {
        const v = latest.current;
        if (v.trigger === 'loop' && t - loopAt > Math.max(0.3, v.duration) + 1.6) {
          loopAt = t;
          looped = !looped;
        }
        const on = v.active || hover || (v.trigger === 'loop' && looped);
        const goal = (v.rest === 'cube') !== on ? 1 : 0;
        if (k < 0 || reduced) k = goal;
        else k += Math.sign(goal - k) * Math.min(Math.abs(goal - k), dt / Math.max(0.3, v.duration));
        const size = 0.64 + 0.31 * easeInOut(k);
        const lift = 0.5 * easeInOut(k);
        const shift = 0.5 * (1 - easeInOut(k));
        const place = (p: V3): V3 => [p[0] * size, (p[1] - lift) * size, (p[2] - shift) * size];
        const faces = net(k).map((f) => ({ ...f, pts: f.pts.map(place) }));
        const closed = k > 0.6;
        return {
          faces: faces.map((f) => (closed ? f : { ...f, normal: [0, 1, 0] as V3 })),
          still: k === goal && v.trigger !== 'loop',
        };
      },
    });
    wake.current = wire.wake;
    return () => {
      wake.current = () => {};
      wire.stop();
    };
  }, []);

  return (
    <div ref={root} data-slot="wire-fold" data-active={active || undefined} className={cn(S.root, className)} style={style}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
    </div>
  );
}
