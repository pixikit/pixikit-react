'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { mountHexDots } from '@/lib/pixikit/hex-dots';
import './dot-house.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type DotHouseProps = {
  /** Windows switch on and off now and then, like a home people live in. */
  lived?: boolean;
  /** Share of windows lit while lived is on, from 0 to 1. */
  occupancy?: number;
  /** Every window lights up under the pointer or while active. */
  lightOnHover?: boolean;
  /** A click turns the lights off, then back on one window at a time. */
  sequence?: boolean;
  /** Change this number to play the light sequence from outside, such as from a parent button. */
  sequenceKey?: number;
  /** Two colours: the shaded side, then the lit side and the glow of the windows. */
  colors?: string[];
  /** The colour behind the dots. Dark by default, so it looks the same on light pages; use transparent to show the page. */
  backgroundColor?: string;
  /** Distance between dot centres, in pixels. */
  dotSize?: number;
  /** Size of the house inside the frame. */
  scale?: number;
  /** Soft light around lit dots and a haze of faint dots around the house. */
  glow?: number;
  /** Share of dots that flash brighter for a moment, from 0 to 1. */
  twinkle?: number;
  /** How far the house sways left and right, in degrees. */
  sway?: number;
  /** Pace of the sway, the windows and the twinkle. */
  speed?: number;
  /** How far the house leans toward you, in degrees. */
  tilt?: number;
  /** The turn the house rests at, in degrees. */
  angle?: number;
  /** Brightens and leans toward the pointer. */
  interactive?: boolean;
  /** Holds the bright look with every window lit, for a parent that tracks focus itself. */
  active?: boolean;
  /** Fades the house and turns it to face you, for the objects beside a focused one. */
  dimmed?: boolean;
  /** Seconds into the sway it starts, so neighbours move out of step. */
  phase?: number;
  /** Freezes the sway, the windows and the twinkle. */
  paused?: boolean;
  /** Maximum device pixel ratio of the canvas, capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'pk-dot-house',
  canvas: 'pk-dot-house-canvas',
};

const SCENE = `uniform vec4 uWin;
float roof(vec3 q){float k=length(vec2(.56,.72));return max(abs(q.z)-.56,max(-q.y,(abs(q.x)*.56+q.y*.72)/k-.72*.56/k));}
float map(vec3 p){
  p.y+=.08;
  float base=sdBox(p-vec3(0.,-.38,0.),vec3(.6,.4,.48))-.01;
  float top=roof(p-vec3(0.,.02,0.))-.01;
  float chim=sdBox(p-vec3(.32,.42,.16),vec3(.07,.16,.07))-.01;
  return min(base,min(top,chim));
}
float pane(vec2 a,vec2 c,vec2 h,float lit){vec2 d=abs(a-c)-h;float inside=step(max(d.x,d.y),0.);float frame=step(max(d.x,d.y),.035)-inside;return inside*mix(.28,2.1,lit)+frame*1.15;}
float tone(vec3 p,vec3 n){
  p.y+=.08;
  if(p.y>.03){if(p.y>.25&&abs(p.x-.32)<.09&&abs(p.z-.16)<.09)return .9;return .95+.12*step(.5,fract(p.y*11.+abs(p.x)*8.));}
  float w=0.;
  if(abs(n.z)>.6){
    vec2 a=vec2(p.x,p.y);
    w=pane(a,vec2(-.31,-.24),vec2(.12,.1),uWin.x)+pane(a,vec2(.31,-.24),vec2(.12,.1),uWin.y);
    vec2 dd=abs(a-vec2(0.,-.62))-vec2(.1,.17);
    if(max(dd.x,dd.y)<0.)return .55;
  }else if(abs(n.x)>.6){
    vec2 a=vec2(p.z,p.y);
    w=pane(a,vec2(-.2,-.3),vec2(.11,.1),uWin.z)+pane(a,vec2(.2,-.3),vec2(.11,.1),uWin.w);
  }
  return w>0.?w:.82;
}`;

const WINDOWS = 4;

/** A small house drawn in glowing dots. Its windows switch on and off like a home people live in, all light up under the pointer, and a click puts the lights out and brings them back one window at a time. */
export function DotHouse({
  lived = true,
  occupancy = 0.6,
  lightOnHover = true,
  sequence = true,
  sequenceKey = 0,
  colors = ['#78350f', '#fcd34d'],
  backgroundColor = '#0a0a0b',
  dotSize = 4,
  scale = 1,
  glow = 1,
  twinkle = 0.4,
  sway = 14,
  speed = 1,
  tilt = 20,
  angle = -32,
  interactive = true,
  active = false,
  dimmed = false,
  phase = 0,
  paused = false,
  dpr = 2,
  className,
  style,
}: DotHouseProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef(-1);
  const latest = useRef({ lived, occupancy, lightOnHover, sequence, colors, backgroundColor, dotSize, scale, glow, twinkle, sway, speed, tilt, angle, interactive, active, dimmed, phase, paused });

  useEffect(() => {
    latest.current = { lived, occupancy, lightOnHover, sequence, colors, backgroundColor, dotSize, scale, glow, twinkle, sway, speed, tilt, angle, interactive, active, dimmed, phase, paused };
  });

  useEffect(() => {
    if (sequenceKey) play.current = 0;
  }, [sequenceKey]);

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host) return;
    const lit = [1, 0, 1, 1];
    const want = [1, 0, 1, 1];
    let next = 1.5;
    const onClick = () => {
      if (latest.current.sequence && latest.current.interactive) play.current = 0;
    };
    host.addEventListener('click', onClick);
    const stop = mountHexDots(el, host, {
      scene: SCENE,
      maxDpr: dpr,
      look: () => latest.current,
      extra: ({ t, dt, hover }) => {
        const v = latest.current;
        if (v.lived && !v.paused && t > next) {
          next = t + 1.2 + Math.random() * 2.4;
          const i = Math.floor(Math.random() * WINDOWS);
          want[i] = Math.random() < v.occupancy ? 1 : 0;
        }
        const all = v.active || (v.lightOnHover && hover);
        if (play.current >= 0) play.current += dt;
        for (let i = 0; i < WINDOWS; i++) {
          let goal = all ? 1 : want[i];
          if (play.current >= 0) goal = play.current > 0.45 + i * 0.22 ? 1 : 0;
          lit[i] += (goal - lit[i]) * (1 - Math.exp(-dt * 10));
        }
        if (play.current > 0.45 + WINDOWS * 0.22 + 0.8) play.current = -1;
        return { uWin: [lit[0], lit[1], lit[2], lit[3]] };
      },
    });
    return () => {
      stop();
      host.removeEventListener('click', onClick);
    };
  }, [dpr]);

  return (
    <div ref={root} data-slot="dot-house" data-active={active || undefined} data-dimmed={dimmed || undefined} className={cn(S.root, className)} style={style}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
    </div>
  );
}
