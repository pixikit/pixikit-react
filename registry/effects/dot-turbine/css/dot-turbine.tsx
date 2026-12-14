'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { mountHexDots } from '@/lib/pixikit/hex-dots';
import './dot-turbine.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type DotTurbineProps = {
  /** Number of blades. */
  blades?: number;
  /** Turns of the rotor each second at rest. */
  spin?: number;
  /** How much faster the rotor turns under the pointer or while active. */
  boost?: number;
  /** A click sends a gust that spins the rotor up, then lets it coast back. */
  gusts?: boolean;
  /** Change this number to send a gust from outside, such as from a parent button. */
  gustKey?: number;
  /** Two colours: the shaded side, then the lit side. */
  colors?: string[];
  /** The colour behind the dots. Dark by default, so it looks the same on light pages; use transparent to show the page. */
  backgroundColor?: string;
  /** Distance between dot centres, in pixels. */
  dotSize?: number;
  /** Size of the turbine inside the frame. */
  scale?: number;
  /** Soft light around lit dots and a haze of faint dots around the turbine. */
  glow?: number;
  /** Share of dots that flash brighter for a moment, from 0 to 1. */
  twinkle?: number;
  /** How far the turbine sways left and right, in degrees. */
  sway?: number;
  /** Pace of the sway and the twinkle. */
  speed?: number;
  /** How far the turbine leans toward you, in degrees. */
  tilt?: number;
  /** The turn the turbine rests at, in degrees. */
  angle?: number;
  /** Brightens and leans toward the pointer, and spins up under it. */
  interactive?: boolean;
  /** Holds the bright, fast look, for a parent that tracks focus itself. */
  active?: boolean;
  /** Fades the turbine and turns it to face you, for the objects beside a focused one. */
  dimmed?: boolean;
  /** Seconds into the sway it starts, so neighbours move out of step. */
  phase?: number;
  /** Freezes the sway, the rotor and the twinkle. */
  paused?: boolean;
  /** Maximum device pixel ratio of the canvas, capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'pk-dot-turbine',
  canvas: 'pk-dot-turbine-canvas',
};

const SCENE = `uniform float uSpin;uniform float uBlades;
float blade(vec2 b,float z){float k=clamp(b.y/.78,0.,1.);return sdBox(vec3(b.x+.012*k,b.y-.4,z),vec3(.052*(1.-.55*k),.4,.012*(1.-.4*k)))-.008;}
float map(vec3 p){
  p.y+=.16;
  float tower=max(length(p.xz)-mix(.085,.042,clamp((p.y+.95)/1.42,0.,1.)),abs(p.y+.24)-.71);
  float nac=sdBox(p-vec3(0.,.53,.06),vec3(.07,.065,.18))-.02;
  vec3 c=vec3(0.,.53,-.15);
  float hub=length((p-c)*vec3(1.,1.,.75))-.07;
  float d=min(tower,min(nac,hub));
  vec2 q=p.xy-c.xy;
  for(int i=0;i<5;i++){if(float(i)>=uBlades)break;vec2 b=rot2(-(uSpin+float(i)*6.2831853/uBlades))*q;d=min(d,blade(b,p.z-c.z+.02));}
  return d;
}
float tone(vec3 p,vec3 n){return 1.;}`;

/** A wind turbine drawn in glowing dots. Its rotor turns all the time, spins faster under the pointer, and a click sends a gust that whips it round before it coasts back to its own pace. */
export function DotTurbine({
  blades = 3,
  spin = 0.25,
  boost = 2.5,
  gusts = true,
  gustKey = 0,
  colors = ['#134e4a', '#5eead4'],
  backgroundColor = '#0a0a0b',
  dotSize = 4,
  scale = 1,
  glow = 1,
  twinkle = 0.5,
  sway = 18,
  speed = 1,
  tilt = 12,
  angle = 32,
  interactive = true,
  active = false,
  dimmed = false,
  phase = 0,
  paused = false,
  dpr = 2,
  className,
  style,
}: DotTurbineProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gust = useRef(0);
  const latest = useRef({ blades, spin, boost, gusts, colors, backgroundColor, dotSize, scale, glow, twinkle, sway, speed, tilt, angle, interactive, active, dimmed, phase, paused });

  useEffect(() => {
    latest.current = { blades, spin, boost, gusts, colors, backgroundColor, dotSize, scale, glow, twinkle, sway, speed, tilt, angle, interactive, active, dimmed, phase, paused };
  });

  useEffect(() => {
    if (gustKey) gust.current += 2.6;
  }, [gustKey]);

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host) return;
    let turn = 0;
    let rate = 0;
    const onClick = () => {
      if (latest.current.gusts && latest.current.interactive) gust.current += 2.6;
    };
    host.addEventListener('click', onClick);
    const stop = mountHexDots(el, host, {
      scene: SCENE,
      maxDpr: dpr,
      look: () => latest.current,
      extra: ({ dt, focus, reduced }) => {
        const v = latest.current;
        const target = v.paused || reduced ? 0 : v.spin * (1 + (v.boost - 1) * focus) + gust.current;
        rate += (target - rate) * (1 - Math.exp(-dt * 3));
        gust.current *= Math.exp(-dt * 0.9);
        turn += rate * dt * Math.PI * 2;
        return { uSpin: turn + 0.4, uBlades: Math.max(2, Math.min(5, Math.round(v.blades))) };
      },
    });
    return () => {
      stop();
      host.removeEventListener('click', onClick);
    };
  }, [dpr]);

  return (
    <div ref={root} data-slot="dot-turbine" data-active={active || undefined} data-dimmed={dimmed || undefined} className={cn(S.root, className)} style={style}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
    </div>
  );
}
