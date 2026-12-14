'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { boxCorners, easeInOut, hinge, mountWire, rotate, type V3, type WireFace } from '@/lib/pixikit/wire-3d';
import './wire-crate.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type WireCrateProps = {
  /** What opens it: the pointer over it, a repeating loop, or only the active prop. */
  trigger?: 'hover' | 'loop' | 'none';
  /** Opens the lid and lifts the cube out, for a parent that tracks hover or focus itself. */
  active?: boolean;
  /** Seconds the lid and the cube take to open. */
  duration?: number;
  /** How far the lid swings open, in degrees. */
  lidAngle?: number;
  /** How high the cube rises above the crate, as a share of the crate's height. */
  rise?: number;
  /** How far the cube turns as it rises, in degrees. */
  turn?: number;
  /** Size of the cube inside, as a share of the crate. */
  cubeSize?: number;
  /** The colour behind the drawing. Dark by default, so it looks the same on light pages; use transparent to show the page. */
  backgroundColor?: string;
  /** The colour of the lines at rest. */
  lineColor?: string;
  /** The colour of the lines while it is hovered or active. */
  activeColor?: string;
  /** The colour of the cube's corner markers. */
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
  root: 'pk-wire-crate',
  canvas: 'pk-wire-crate-canvas',
};

const H = 0.55;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

const WALLS: WireFace[] = [
  { pts: [[-H, -H, -H], [H, -H, -H], [H, -H, H], [-H, -H, H]], normal: [0, -1, 0] },
  { pts: [[-H, -H, H], [H, -H, H], [H, H, H], [-H, H, H]], normal: [0, 0, 1] },
  { pts: [[-H, -H, -H], [H, -H, -H], [H, H, -H], [-H, H, -H]], normal: [0, 0, -1] },
  { pts: [[H, -H, -H], [H, -H, H], [H, H, H], [H, H, -H]], normal: [1, 0, 0] },
  { pts: [[-H, -H, -H], [-H, -H, H], [-H, H, H], [-H, H, -H]], normal: [-1, 0, 0] },
];
const LID: V3[] = [[-H, H, -H], [H, H, -H], [H, H, H], [-H, H, H]];

/** A crate drawn in lines. Its lid swings open on a back hinge and a small cube rises out, turning as it climbs, then sinks back and the lid shuts. Faces turned away are dotted and the cube carries accent markers on its outline. */
export function WireCrate({
  trigger = 'hover',
  active = false,
  duration = 1.3,
  lidAngle = 115,
  rise = 1,
  turn = 90,
  cubeSize = 0.36,
  backgroundColor = '#0a0a0b',
  lineColor = '#71717a',
  activeColor = '#f4f4f5',
  accent = '#f59e0b',
  marker = 'diamond',
  markerSize = 6,
  lineWidth = 1,
  scale = 1,
  angle = 35,
  tilt = 26,
  interactive = true,
  className,
  style,
}: WireCrateProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const wake = useRef<() => void>(() => {});
  const latest = useRef({ trigger, active, duration, lidAngle, rise, turn, cubeSize, backgroundColor, lineColor, activeColor, accent, marker, markerSize, lineWidth, scale, angle, tilt, interactive });

  useEffect(() => {
    latest.current = { trigger, active, duration, lidAngle, rise, turn, cubeSize, backgroundColor, lineColor, activeColor, accent, marker, markerSize, lineWidth, scale, angle, tilt, interactive };
    wake.current();
  });

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host) return;
    let k = 0;
    let loopAt = 0;
    let looped = false;
    const wire = mountWire(el, host, {
      look: () => {
        const v = latest.current;
        return { ...v, yaw: v.angle, pitch: v.tilt, scale: v.scale * 0.74, interactive: v.interactive && v.trigger === 'hover' };
      },
      scene: ({ t, dt, hover, reduced }) => {
        const v = latest.current;
        if (v.trigger === 'loop' && t - loopAt > Math.max(0.3, v.duration) + 1.4) {
          loopAt = t;
          looped = !looped;
        }
        const goal = v.active || hover || (v.trigger === 'loop' && looped) ? 1 : 0;
        if (reduced) k = goal;
        else k += Math.sign(goal - k) * Math.min(Math.abs(goal - k), dt / Math.max(0.3, v.duration));
        const open = easeInOut(clamp(k / 0.45));
        const up = easeInOut(clamp((k - 0.3) / 0.7));
        const lid = LID.map((p) => hinge(p, [0, H, -H], 'x', -v.lidAngle * open));
        const c = Math.min(0.9, Math.max(0.1, v.cubeSize)) * H;
        const y = -H + c + up * (2 * H - 2 * c + v.rise * H * 1.1);
        const cube = boxCorners([0, y, 0], [c, c, c], (p) => rotate(p, 'y', v.turn * up));
        const down = (p: V3): V3 => [p[0], p[1] - 0.42, p[2]];
        return {
          faces: WALLS.map((f) => ({ ...f, pts: f.pts.map(down) })),
          paths: [{ pts: lid.map(down), closed: true }],
          boxes: [{ corners: cube.map(down), dotted: y + c < H - 0.02 && open < 0.5, marks: true }],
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
    <div ref={root} data-slot="wire-crate" data-active={active || undefined} className={cn(S.root, className)} style={style}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
    </div>
  );
}
