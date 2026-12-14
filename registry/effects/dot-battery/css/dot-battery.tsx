'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { mountHexDots } from '@/lib/pixikit/hex-dots';
import './dot-battery.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type DotBatteryProps = {
  /** The charge it rests at, from 0 to 1. */
  level?: number;
  /** Bands the body is split into. */
  bars?: number;
  /** Fills to full under the pointer or while active. */
  chargeOnHover?: boolean;
  /** A click drains the charge and lets it fill back up. */
  recharge?: boolean;
  /** Change this number to drain and refill from outside, such as from a parent button. */
  rechargeKey?: number;
  /** Seconds a full charge takes. */
  chargeTime?: number;
  /** Two colours: the shaded side, then the lit side. */
  colors?: string[];
  /** The colour behind the dots. Dark by default, so it looks the same on light pages; use transparent to show the page. */
  backgroundColor?: string;
  /** Distance between dot centres, in pixels. */
  dotSize?: number;
  /** Size of the battery inside the frame. */
  scale?: number;
  /** Soft light around lit dots and a haze of faint dots around the battery. */
  glow?: number;
  /** Share of dots that flash brighter for a moment, from 0 to 1. */
  twinkle?: number;
  /** How far the battery sways left and right, in degrees. */
  sway?: number;
  /** Pace of the sway and the twinkle. */
  speed?: number;
  /** How far the battery leans toward you, in degrees. */
  tilt?: number;
  /** The turn the battery rests at, in degrees. */
  angle?: number;
  /** Brightens and leans toward the pointer. */
  interactive?: boolean;
  /** Holds the bright look and the full charge, for a parent that tracks focus itself. */
  active?: boolean;
  /** Fades the battery, for the objects beside a focused one. */
  dimmed?: boolean;
  /** Seconds into the sway it starts, so neighbours move out of step. */
  phase?: number;
  /** Freezes the sway, the charge and the twinkle. */
  paused?: boolean;
  /** Maximum device pixel ratio of the canvas, capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'pk-dot-battery',
  canvas: 'pk-dot-battery-canvas',
};

const SCENE = `uniform float uLevel;uniform float uBars;uniform float uRise;
float map(vec3 p){
  vec2 d=abs(vec2(length(p.xz),p.y))-vec2(.38,.66);
  float body=min(max(d.x,d.y),0.)+length(max(d,0.))-.06;
  float cap=sdCyl(p-vec3(0.,.78,0.),.13,.06)-.015;
  return min(body,cap);
}
float tone(vec3 p,vec3 n){
  if(p.y>.7)return .95;
  float y=clamp((p.y+.72)/1.44,0.,1.);
  float seg=fract(y*uBars);
  float gap=step(seg,.07)*step(.05,y)*step(y,.95);
  float full=y<uLevel?1.2:.3;
  float front=exp(-pow((y-uLevel)*28.,2.))*uRise*1.4;
  return mix(full,.18,gap)+front;
}`;

/** A battery cell drawn in glowing dots, split into bands. Its charge glows from the bottom up to its level, fills to full under the pointer, and a click drains it and lets it charge back up band by band. */
export function DotBattery({
  level = 0.65,
  bars = 4,
  chargeOnHover = true,
  recharge = true,
  rechargeKey = 0,
  chargeTime = 1.8,
  colors = ['#14532d', '#bef264'],
  backgroundColor = '#0a0a0b',
  dotSize = 4,
  scale = 1,
  glow = 1,
  twinkle = 0.4,
  sway = 14,
  speed = 1,
  tilt = 22,
  angle = 20,
  interactive = true,
  active = false,
  dimmed = false,
  phase = 0,
  paused = false,
  dpr = 2,
  className,
  style,
}: DotBatteryProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef(0);
  const latest = useRef({ level, bars, chargeOnHover, recharge, chargeTime, colors, backgroundColor, dotSize, scale, glow, twinkle, sway, speed, tilt, angle, interactive, active, dimmed, phase, paused });

  useEffect(() => {
    latest.current = { level, bars, chargeOnHover, recharge, chargeTime, colors, backgroundColor, dotSize, scale, glow, twinkle, sway, speed, tilt, angle, interactive, active, dimmed, phase, paused };
  });

  useEffect(() => {
    if (rechargeKey) shown.current = 0.04;
  }, [rechargeKey]);

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host) return;
    let rise = 0;
    const onClick = () => {
      if (latest.current.recharge && latest.current.interactive) shown.current = 0.04;
    };
    host.addEventListener('click', onClick);
    const stop = mountHexDots(el, host, {
      scene: SCENE,
      maxDpr: dpr,
      look: () => latest.current,
      extra: ({ dt, hover, reduced }) => {
        const v = latest.current;
        const full = v.active || (v.chargeOnHover && hover);
        const goal = Math.min(1, Math.max(0, full ? 1 : v.level));
        if (reduced) shown.current = goal;
        const step = (dt / Math.max(0.2, v.chargeTime)) * (v.paused ? 0 : 1);
        const before = shown.current;
        shown.current = goal > before ? Math.min(goal, before + step) : Math.max(goal, before - step * 1.5);
        const charging = shown.current > before + 1e-5 ? 1 : 0;
        rise += (charging - rise) * (1 - Math.exp(-dt * 8));
        return { uLevel: shown.current, uBars: Math.max(1, Math.round(v.bars)), uRise: rise };
      },
    });
    return () => {
      stop();
      host.removeEventListener('click', onClick);
    };
  }, [dpr]);

  return (
    <div ref={root} data-slot="dot-battery" data-active={active || undefined} data-dimmed={dimmed || undefined} className={cn(S.root, className)} style={style}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
    </div>
  );
}
