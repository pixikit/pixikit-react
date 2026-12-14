'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { circle, mountWire, rotate, type V3, type WirePath } from '@/lib/pixikit/wire-3d';
import './wire-gimbal.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type WireGimbalProps = {
  /** How many nested rings, from 2 to 4. */
  rings?: number;
  /** Pace of the rings at rest, in turns per ten seconds for the outer ring. */
  spin?: number;
  /** How much faster the rings turn under the pointer or while active. */
  boost?: number;
  /** A click swings every ring back into one plane, then lets them turn again. */
  align?: boolean;
  /** Change this number to align the rings from outside, such as from a parent button. */
  alignKey?: number;
  /** Holds the fast pace and the bright lines, for a parent that tracks hover or focus itself. */
  active?: boolean;
  /** Freezes the rings. */
  paused?: boolean;
  /** The colour behind the drawing. Dark by default, so it looks the same on light pages; use transparent to show the page. */
  backgroundColor?: string;
  /** The colour of the lines at rest. */
  lineColor?: string;
  /** The colour of the lines while it is hovered or active. */
  activeColor?: string;
  /** The colour of the pivot markers. */
  accent?: string;
  /** The shape of the pivot markers. */
  marker?: 'diamond' | 'hexagon' | 'square' | 'circle';
  /** Size of a pivot marker, in pixels. */
  markerSize?: number;
  /** Width of the lines, in pixels. */
  lineWidth?: number;
  /** Size of the drawing inside the frame. */
  scale?: number;
  /** How far the view looks down from above, in degrees. */
  tilt?: number;
  /** Speeds up and brightens under the pointer. */
  interactive?: boolean;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'pk-wire-gimbal',
  canvas: 'pk-wire-gimbal-canvas',
};

const SPEEDS = [1, -1.55, 2.2, -2.9];
const AXES: ('x' | 'z')[] = ['x', 'z', 'x', 'z'];
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

/** A gimbal drawn in lines: nested rings, each turning on the axis its parent holds it by, with accent markers at the pivots and a small core in the middle. The rings speed up under the pointer, and a click swings them all back into one plane before they drift apart again. */
export function WireGimbal({
  rings = 3,
  spin = 0.6,
  boost = 3,
  align = true,
  alignKey = 0,
  active = false,
  paused = false,
  backgroundColor = '#0a0a0b',
  lineColor = '#71717a',
  activeColor = '#f4f4f5',
  accent = '#a78bfa',
  marker = 'diamond',
  markerSize = 6,
  lineWidth = 1,
  scale = 1,
  tilt = 24,
  interactive = true,
  className,
  style,
}: WireGimbalProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const wake = useRef<() => void>(() => {});
  const aligning = useRef(0);
  const latest = useRef({ rings, spin, boost, align, active, paused, backgroundColor, lineColor, activeColor, accent, marker, markerSize, lineWidth, scale, tilt, interactive });

  useEffect(() => {
    latest.current = { rings, spin, boost, align, active, paused, backgroundColor, lineColor, activeColor, accent, marker, markerSize, lineWidth, scale, tilt, interactive };
    wake.current();
  });

  useEffect(() => {
    if (!alignKey) return;
    aligning.current = 1.4;
    wake.current();
  }, [alignKey]);

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host) return;
    const angles = [20, 50, -30, 70];
    let rate = 0;
    const onClick = () => {
      const v = latest.current;
      if (!v.align || !v.interactive) return;
      aligning.current = 1.4;
      wire.wake();
    };
    const wire = mountWire(el, host, {
      look: () => {
        const v = latest.current;
        return { ...v, yaw: 0, pitch: v.tilt };
      },
      scene: ({ dt, focus, reduced }) => {
        const v = latest.current;
        const n = Math.max(2, Math.min(4, Math.round(v.rings)));
        const still = v.paused || reduced;
        const target = still ? 0 : v.spin * 36 * (1 + (v.boost - 1) * focus);
        rate += (target - rate) * (1 - Math.exp(-dt * 3));
        if (aligning.current > 0) {
          aligning.current = Math.max(0, aligning.current - dt);
          const pull = 1 - Math.exp(-dt * 7);
          for (let i = 0; i < n; i++) angles[i] = wrap(angles[i] ?? 0) * (1 - pull);
        } else {
          for (let i = 0; i < n; i++) angles[i] = (angles[i] ?? 0) + rate * (SPEEDS[i] ?? 1) * dt;
        }
        const paths: WirePath[] = [];
        const marks: V3[] = [];
        const chain = (p: V3, depth: number): V3 => {
          let q = p;
          for (let i = depth; i >= 0; i--) q = rotate(q, AXES[i] ?? 'x', angles[i] ?? 0);
          return q;
        };
        for (let i = 0; i < n; i++) {
          const r = 1 - i * 0.2;
          paths.push({ pts: circle(r, 96, (x, z) => chain([x, 0, z], i)), hidden: true });
          const axis = AXES[i + 1] ?? 'x';
          const pivots: V3[] = axis === 'x' ? [[r, 0, 0], [-r, 0, 0]] : [[0, 0, r], [0, 0, -r]];
          if (i < n - 1) pivots.forEach((p) => marks.push(chain(p, i)));
        }
        const core = 0.12;
        const tip = (p: V3) => chain(p, n - 1);
        const top = tip([0, core * 1.4, 0]);
        const bottom = tip([0, -core * 1.4, 0]);
        const ring = [tip([core, 0, 0]), tip([0, 0, core]), tip([-core, 0, 0]), tip([0, 0, -core])];
        paths.push({ pts: [...ring, ring[0] as V3] });
        ring.forEach((p) => paths.push({ pts: [top, p, bottom] }));
        return { paths, marks, still: still && Math.abs(rate) < 0.01 && aligning.current === 0 };
      },
    });
    wake.current = wire.wake;
    host.addEventListener('click', onClick);
    return () => {
      wake.current = () => {};
      host.removeEventListener('click', onClick);
      wire.stop();
    };
  }, []);

  return (
    <div ref={root} data-slot="wire-gimbal" data-active={active || undefined} className={cn(S.root, className)} style={style}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
    </div>
  );
}
