'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { mountHexDots } from '@/lib/pixikit/hex-dots';
import './dot-panel.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type DotPanelProps = {
  /** Cells across the panel. */
  columns?: number;
  /** Cells down the panel. */
  rows?: number;
  /** The panel turns to face the pointer, as if the pointer were the sun. */
  track?: boolean;
  /** A click sends a glint sweeping across the cells. */
  glints?: boolean;
  /** Change this number to send a glint from outside, such as from a parent button. */
  glintKey?: number;
  /** Two colours: the shaded side, then the lit side. */
  colors?: string[];
  /** The colour behind the dots. Dark by default, so it looks the same on light pages; use transparent to show the page. */
  backgroundColor?: string;
  /** Distance between dot centres, in pixels. */
  dotSize?: number;
  /** Size of the panel inside the frame. */
  scale?: number;
  /** Soft light around lit dots and a haze of faint dots around the panel. */
  glow?: number;
  /** Share of dots that flash brighter for a moment, from 0 to 1. */
  twinkle?: number;
  /** How far the panel sways left and right, in degrees. */
  sway?: number;
  /** Pace of the sway, the sun's path and the twinkle. */
  speed?: number;
  /** How far the panel leans toward you, in degrees. */
  tilt?: number;
  /** The turn the panel rests at, in degrees. */
  angle?: number;
  /** Brightens under the pointer, and follows it when track is on. */
  interactive?: boolean;
  /** Holds the bright look, for a parent that tracks focus itself. */
  active?: boolean;
  /** Fades the panel and turns it to face you, for the objects beside a focused one. */
  dimmed?: boolean;
  /** Seconds into the sway it starts, so neighbours move out of step. */
  phase?: number;
  /** Freezes the sway, the sun's path and the twinkle. */
  paused?: boolean;
  /** Maximum device pixel ratio of the canvas, capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'pk-dot-panel',
  canvas: 'pk-dot-panel-canvas',
};

const SCENE = `uniform vec2 uAim;uniform vec2 uGrid;uniform float uGlint;
vec3 panelSpace(vec3 p){vec3 q=p-vec3(0.,.22,0.);q=rotY(-uAim.y)*q;q=rotX(uAim.x)*q;return q;}
float map(vec3 p){
  p.y+=.05;
  vec3 q=panelSpace(p);
  float panel=sdBox(q,vec3(.8,.035,.54))-.01;
  float post=sdCyl(p-vec3(0.,-.3,0.),.05,.5);
  float joint=length(p-vec3(0.,.2,0.))-.08;
  float base=sdCyl(p-vec3(0.,-.8,0.),.28,.03)-.01;
  return min(min(panel,post),min(joint,base));
}
float tone(vec3 p,vec3 n){
  p.y+=.05;
  vec3 q=panelSpace(p);
  if(sdBox(q,vec3(.8,.035,.54))>.02)return .9;
  if(abs(q.y)<.03)return 1.15;
  vec2 c=vec2((q.x/1.6+.5)*uGrid.x,(q.z/1.08+.5)*uGrid.y);
  vec2 f=fract(c);
  float gap=step(f.x,.09)+step(f.y,.12);
  float edge=step(.78,abs(q.x))+step(.52,abs(q.z));
  float band=exp(-pow((q.x+q.z*.7)-uGlint,2.)*14.);
  return mix(1.,.35,min(gap,1.))*(1.+.35*min(edge,1.))+band*1.6;
}`;

/** A solar panel on a post, drawn in glowing dots. It turns through the day on its own, follows the pointer as if the pointer were the sun, and a click sends a glint sweeping across its cells. */
export function DotPanel({
  columns = 6,
  rows = 4,
  track = true,
  glints = true,
  glintKey = 0,
  colors = ['#1e3a8a', '#7dd3fc'],
  backgroundColor = '#0a0a0b',
  dotSize = 4,
  scale = 1,
  glow = 1,
  twinkle = 0.5,
  sway = 10,
  speed = 1,
  tilt = 20,
  angle = 28,
  interactive = true,
  active = false,
  dimmed = false,
  phase = 0,
  paused = false,
  dpr = 2,
  className,
  style,
}: DotPanelProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const glint = useRef(-9);
  const latest = useRef({ columns, rows, track, glints, colors, backgroundColor, dotSize, scale, glow, twinkle, sway, speed, tilt, angle, interactive, active, dimmed, phase, paused });

  useEffect(() => {
    latest.current = { columns, rows, track, glints, colors, backgroundColor, dotSize, scale, glow, twinkle, sway, speed, tilt, angle, interactive, active, dimmed, phase, paused };
  });

  useEffect(() => {
    if (glintKey) glint.current = -1.6;
  }, [glintKey]);

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host) return;
    let aimX = 0.5;
    let aimY = 0;
    const onClick = () => {
      if (latest.current.glints && latest.current.interactive) glint.current = -1.6;
    };
    host.addEventListener('click', onClick);
    const stop = mountHexDots(el, host, {
      scene: SCENE,
      maxDpr: dpr,
      lean: 0,
      look: () => latest.current,
      extra: ({ t, dt, hover, aimX: px, aimY: py }) => {
        const v = latest.current;
        const follow = v.track && hover;
        const sunYaw = Math.sin(t * 0.25 + v.phase) * 0.55;
        const goalY = follow ? px * 0.8 : sunYaw;
        const goalX = follow ? 0.25 - py * 0.45 : 0.42;
        const ease = 1 - Math.exp(-dt * 4);
        aimY += (goalY - aimY) * ease;
        aimX += (goalX - aimX) * ease;
        if (glint.current > -8) {
          glint.current += dt * 2.6;
          if (glint.current > 2) glint.current = -9;
        }
        return { uAim: [aimX, aimY], uGrid: [Math.max(1, Math.round(v.columns)), Math.max(1, Math.round(v.rows))], uGlint: glint.current };
      },
    });
    return () => {
      stop();
      host.removeEventListener('click', onClick);
    };
  }, [dpr]);

  return (
    <div ref={root} data-slot="dot-panel" data-active={active || undefined} data-dimmed={dimmed || undefined} className={cn(S.root, className)} style={style}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
    </div>
  );
}
