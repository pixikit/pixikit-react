'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type ExtrudeTextProps = {
  /** The word or short phrase. */
  text?: string;
  /** How many stacked copies form the extrusion, up to 60. */
  layers?: number;
  /** The space between layers, in pixels. */
  depth?: number;
  /** The colour of the front face. Follows the surrounding text by default. */
  faceColor?: string;
  /** The colour the extrusion fades into toward the back. */
  depthColor?: string;
  /** Paints the extrusion in the depth colour right behind the face and fades it out toward the back. */
  gradientDepth?: boolean;
  /** The resting angle and the most the pointer can turn the text, in degrees. */
  tilt?: number;
  /** Turns the text toward the pointer on devices with a mouse. */
  pointerTracking?: boolean;
  /** How quickly the rotation catches the pointer, 0 to 1. */
  smoothing?: number;
  /** The camera distance, in pixels. */
  perspective?: number;
  /** Orbits gently when the pointer is idle or unavailable. */
  autoOrbit?: boolean;
  /** The speed of the idle orbit, in turns per second. */
  orbitSpeed?: number;
  /** How far hovering presses the text into the page, 0 to 1. Pressing pushes deeper and releasing springs back. */
  hoverPush?: number;
  /** Lets the text bob and sway while it is not hovered. */
  float?: boolean;
  /** Any CSS font size. */
  fontSize?: string;
  /** The font weight of every layer. */
  fontWeight?: number | string;
  /** Casts a soft shadow behind the extrusion. */
  shadow?: boolean;
  /** Draws the extrusion as stacked outlines instead of solid layers. */
  outline?: boolean;
  /** Grows the extrusion out from the flat face on mount. */
  intro?: boolean;
  className?: string;
  style?: CSSProperties;
};

/** Extruded 3D type built from stacked layers that turns toward the pointer, orbits when idle and presses in on hover. */
export function ExtrudeText({
  text = 'Elevate',
  layers = 34,
  depth = 2.4,
  faceColor = 'currentColor',
  depthColor = '#7c3aed',
  gradientDepth = false,
  tilt = 7.5,
  pointerTracking = true,
  smoothing = 0.14,
  perspective = 900,
  autoOrbit = true,
  orbitSpeed = 0.35,
  hoverPush = 0,
  float = false,
  fontSize = 'clamp(3rem, 12vw, 7rem)',
  fontWeight = 900,
  shadow = true,
  outline = false,
  intro = true,
  className,
  style,
}: ExtrudeTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLSpanElement>(null);
  const count = Math.max(1, Math.min(60, Math.round(layers)));
  const live = useRef({ depth, tilt, pointerTracking, smoothing, autoOrbit, orbitSpeed, hoverPush, float });
  useEffect(() => {
    live.current = { depth, tilt, pointerTracking, smoothing, autoOrbit, orbitSpeed, hoverPush, float };
  });

  useEffect(() => {
    const el = root.current;
    const body = stage.current;
    if (!el || !body) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    let frame = 0;
    let visible = false;
    let last = 0;
    let clock = 0;
    let rx = 0;
    let ry = 0;
    let grow = intro && !still ? 0 : 1;
    let born = -1;
    let press = 0;
    let pressSpeed = 0;
    let hover = false;
    let down = false;
    let pointer: [number, number] | null = null;
    let seen = 0;

    const paint = (lift: number, sway: number) => {
      const o = live.current;
      body.style.transform = `translateY(${lift}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${sway}deg)`;
      body.style.setProperty('--depth', `${o.depth * grow * Math.max(0.05, 1 - press * 0.85)}px`);
    };

    const tick = (now: number) => {
      const o = live.current;
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      clock += dt;
      if (born < 0) born = clock;
      if (grow < 1) grow = Math.min(1, 1 - (1 - Math.min(1, (clock - born) / 0.9)) ** 3);
      let tx = -o.tilt * 0.55;
      let ty = o.tilt;
      const tracking = o.pointerTracking && fine && pointer && clock - seen < 2.5;
      if (tracking && pointer) {
        const rect = el.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, (pointer[0] - (rect.left + rect.width / 2)) / Math.max(window.innerWidth * 0.35, 1)));
        const ny = Math.max(-1, Math.min(1, (pointer[1] - (rect.top + rect.height / 2)) / Math.max(window.innerHeight * 0.35, 1)));
        tx = -ny * o.tilt;
        ty = nx * o.tilt;
      } else if (o.autoOrbit) {
        const a = clock * o.orbitSpeed * Math.PI * 2;
        tx = Math.sin(a) * o.tilt * 0.6;
        ty = Math.cos(a) * o.tilt;
      }
      const ease = 1 - Math.pow(1 - Math.min(0.95, Math.max(0.01, o.smoothing)), dt * 60);
      rx += (tx - rx) * ease;
      ry += (ty - ry) * ease;
      const goal = hover ? o.hoverPush * (down ? 1.35 : 1) : 0;
      pressSpeed += ((goal - press) * 190 - pressSpeed * 13) * dt;
      press += pressSpeed * dt;
      const bob = o.float && !hover ? 1 : 0;
      paint(Math.sin(clock * 1.5) * 6 * bob, Math.sin(clock * 0.9) * 1.2 * bob);
      frame = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      if (still) {
        rx = -live.current.tilt * 0.55;
        ry = live.current.tilt;
        paint(0, 0);
      } else if (visible) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(el);
    const onMove = (event: PointerEvent) => {
      pointer = [event.clientX, event.clientY];
      seen = clock;
    };
    const onEnter = () => {
      hover = true;
    };
    const onLeave = () => {
      hover = false;
      down = false;
    };
    const onDown = () => {
      down = true;
    };
    const onUp = () => {
      down = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    run();
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, [intro, count]);

  const paintLayer = (i: number): CSSProperties => {
    const k = i / count;
    const tone = gradientDepth ? depthColor : `color-mix(in oklab, ${depthColor} ${Math.round(45 + k * 55)}%, ${faceColor})`;
    return {
      transform: `translateZ(calc(var(--depth) * ${-i}))`,
      opacity: gradientDepth ? 1 - k : undefined,
      color: outline ? 'transparent' : tone,
      WebkitTextStroke: outline ? `1px ${tone}` : undefined,
      textShadow: shadow && i === count ? '0 0.1em 0.3em rgb(0 0 0 / 0.35), 0 0.25em 0.7em rgb(0 0 0 / 0.2)' : undefined,
    };
  };

  return (
    <span data-slot="extrude-text" ref={root} className={cn('inline-block select-none whitespace-nowrap leading-none tracking-tight', className)} style={{ perspective: `${perspective}px`, fontSize, fontWeight, ...style }}>
      <span ref={stage} className="relative inline-block will-change-transform [transform-style:preserve-3d]" style={{ '--depth': `${depth}px` } as CSSProperties}>
        {Array.from({ length: count }, (_, n) => {
          const i = count - n;
          return (
            <span key={i} aria-hidden="true" className="pointer-events-none absolute inset-0" style={paintLayer(i)}>
              {text}
            </span>
          );
        })}
        <span className="relative inline-block" style={{ color: faceColor }}>
          {text}
        </span>
      </span>
    </span>
  );
}
