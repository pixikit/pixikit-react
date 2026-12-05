'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type EmberCursorProps = {
  /** Fills its own box, or the whole page above everything. */
  scope?: 'container' | 'page';
  /** Colour of the light where it is freshly drawn. */
  color?: string;
  /** Colour the light cools to as it drifts; a deeper shade of the main colour when left out. */
  secondaryColor?: string;
  /** Brightness of the light. */
  intensity?: number;
  /** Thickness of the light where it is drawn, in pixels. */
  trailWidth?: number;
  /** Seconds the light stays visible before it fades. */
  linger?: number;
  /** Strength of the soft glow around the light. */
  glow?: number;
  /** Strength of the white-hot core near the pointer. */
  hotspot?: number;
  /** How tightly the light follows the pointer, 0 to 1. */
  followSpeed?: number;
  /** Amount of film grain in the light. */
  grain?: number;
  /** Releases a burst of light when you click. */
  clickBurst?: boolean;
  /** Resolution of the drawing; lower it for weaker devices. */
  quality?: 'low' | 'medium' | 'high';
  /** Use `light` on light backgrounds for an ink-like look. */
  theme?: 'dark' | 'light';
  /** CSS blend mode of the canvas; `screen` in dark and `normal` in light when left out. */
  blendMode?: string;
  /** Maximum pixel density of the canvas. */
  maxDevicePixelRatio?: number;
  /** Stops drawing new light while keeping what is already there. */
  enabled?: boolean;
  /** Content rendered above the light. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

type Point = { x: number; y: number; vx: number; vy: number; born: number };
type Pen = { x: number; y: number; angle: number; turn: number; age: number; far: number; strand: Point[] };

const QUALITY = { low: 0.5, medium: 0.75, high: 1 };

function channels(value: string, el: Element): [number, number, number] {
  const span = document.createElement('span');
  span.style.color = value;
  span.style.display = 'none';
  el.appendChild(span);
  const parts = getComputedStyle(span).color.match(/[\d.]+/g) ?? [];
  span.remove();
  return [Number(parts[0] ?? 95), Number(parts[1] ?? 139), Number(parts[2] ?? 255)];
}

/** A thread of light drawn by the pointer that glows, drifts and cools before it fades, with a swirl on click. */
export function EmberCursor({
  scope = 'container',
  color = '#5f8bff',
  secondaryColor,
  intensity = 1.3,
  trailWidth = 3,
  linger = 1.4,
  glow = 1.2,
  hotspot = 0.8,
  followSpeed = 0.6,
  grain = 0,
  clickBurst = true,
  quality = 'high',
  theme = 'dark',
  blendMode,
  maxDevicePixelRatio = 2,
  enabled = true,
  children,
  className,
  style,
}: EmberCursorProps) {
  const root = useRef<HTMLDivElement>(null);
  const halo = useRef<HTMLCanvasElement>(null);
  const core = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ color, secondaryColor, intensity, trailWidth, linger, glow, hotspot, followSpeed, grain, clickBurst, theme, enabled });
  useEffect(() => {
    latest.current = { color, secondaryColor, intensity, trailWidth, linger, glow, hotspot, followSpeed, grain, clickBurst, theme, enabled };
  });

  useEffect(() => {
    const host = root.current;
    const a = halo.current;
    const b = core.current;
    const soft = a?.getContext('2d');
    const sharp = b?.getContext('2d');
    if (!host || !a || !b || !soft || !sharp) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const strands: Point[][] = [[]];
    const pens: Pen[] = [];
    const swirls: { x: number; y: number; spin: number; age: number }[] = [];
    const arms = new WeakSet<Point[]>();
    const head = { x: 0, y: 0 };
    const aim = { x: 0, y: 0 };
    let noise: HTMLCanvasElement | null = null;
    let inside = false;
    let started = false;
    let w = 1;
    let h = 1;
    let scale = 1;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let visible = true;
    let hue: [number, number, number] = [95, 139, 255];
    let cool: [number, number, number] = [40, 60, 160];
    let seen = '';

    const resize = () => {
      scale = Math.min(window.devicePixelRatio || 1, Math.max(0.5, maxDevicePixelRatio)) * QUALITY[quality];
      w = host.offsetWidth || 1;
      h = host.offsetHeight || 1;
      for (const c of [a, b]) {
        c.width = Math.round(w * scale);
        c.height = Math.round(h * scale);
      }
    };

    const stroke = (ctx: CanvasRenderingContext2D, strand: Point[], width: number, strength: number, white: number) => {
      const p = latest.current;
      const life = Math.max(0.05, p.linger);
      for (let i = 1; i < strand.length; i++) {
        const from = strand[i - 1];
        const to = strand[i];
        const t = (clock - to.born) / life;
        if (t >= 1) continue;
        const fresh = (1 - t) ** 1.5;
        const mix = Math.min(1, t * 1.6);
        const hot = white * Math.max(0, 1 - t * 7);
        const rgb = hue.map((v, n) => Math.round((v + (cool[n] - v) * mix) * (1 - hot) + (p.theme === 'light' ? v * 0.35 : 255) * hot));
        ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.min(1, fresh * strength).toFixed(3)})`;
        ctx.lineWidth = width * (0.3 + 0.7 * fresh ** 2);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }
    };

    const draw = () => {
      const p = latest.current;
      const key = `${p.color}|${p.secondaryColor ?? ''}`;
      if (key !== seen) {
        seen = key;
        hue = channels(p.color, host);
        cool = p.secondaryColor ? channels(p.secondaryColor, host) : (hue.map((v) => v * 0.6) as [number, number, number]);
      }
      for (const ctx of [soft, sharp]) {
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.lineCap = 'butt';
        ctx.globalCompositeOperation = p.theme === 'light' || ctx === sharp ? 'source-over' : 'lighter';
      }
      a.style.filter = `blur(${(8 + p.glow * 13).toFixed(1)}px)`;
      a.style.opacity = String(Math.min(1, 0.8 * p.glow));
      for (const strand of strands) {
        const arm = arms.has(strand);
        stroke(soft, strand, p.trailWidth * (arm ? 3 + p.glow * 4 : 8 + p.glow * 10), (arm ? 0.25 : 0.5) * p.intensity, 0);
        stroke(sharp, strand, p.trailWidth * (arm ? 1.6 : 2.2), (arm ? 0.12 : 0.2) * p.intensity, 0);
        stroke(sharp, strand, p.trailWidth * (arm ? 0.6 : 1), (arm ? 0.45 : 0.85) * p.intensity, arm ? 0 : p.hotspot);
      }
      const newest = strands[0][strands[0].length - 1];
      const heat = newest ? Math.max(0, 1 - (clock - newest.born) / 0.3) : 0;
      if (inside && started && heat > 0 && p.hotspot > 0 && p.enabled) {
        const r = p.trailWidth * (1.4 + 1.6 * p.hotspot);
        const g = sharp.createRadialGradient(head.x, head.y, 0, head.x, head.y, r);
        const tip = p.theme === 'light' ? hue.map((v) => Math.round(v * 0.35)) : [255, 255, 255];
        g.addColorStop(0, `rgba(${tip.join(', ')}, ${Math.min(1, 0.95 * p.hotspot * heat).toFixed(3)})`);
        g.addColorStop(1, `rgba(${tip.join(', ')}, 0)`);
        sharp.fillStyle = g;
        sharp.fillRect(head.x - r, head.y - r, r * 2, r * 2);
      }
      if (p.grain > 0) {
        if (!noise) {
          noise = document.createElement('canvas');
          noise.width = noise.height = 128;
          const n = noise.getContext('2d');
          if (n) {
            const data = n.createImageData(128, 128);
            for (let i = 0; i < data.data.length; i += 4) data.data[i + 3] = Math.random() * 255;
            n.putImageData(data, 0, 0);
          }
        }
        for (const ctx of [soft, sharp]) {
          const pattern = ctx.createPattern(noise, 'repeat');
          if (!pattern) continue;
          ctx.globalCompositeOperation = 'destination-out';
          ctx.globalAlpha = Math.min(1, p.grain) * 0.7;
          ctx.fillStyle = pattern;
          ctx.save();
          ctx.translate(Math.random() * 128, Math.random() * 128);
          ctx.fillRect(-128, -128, w + 256, h + 256);
          ctx.restore();
          ctx.globalAlpha = 1;
        }
      }
    };

    const tick = (now: number) => {
      raf = 0;
      const p = latest.current;
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;
      clock += dt;
      const life = Math.max(0.05, p.linger);
      if (inside && p.enabled) {
        const k = still ? 1 : 1 - Math.exp(-dt * (4 + 56 * Math.min(1, Math.max(0, p.followSpeed)) ** 1.5));
        const fx = head.x + (aim.x - head.x) * k;
        const fy = head.y + (aim.y - head.y) * k;
        const main = strands[0];
        const tail = main[main.length - 1];
        if (!tail || Math.hypot(fx - head.x, fy - head.y) > 0.35) {
          const dx = fx - head.x;
          const dy = fy - head.y;
          main.push({ x: fx, y: fy, vx: dx * 1.4 + (Math.random() - 0.5) * 2, vy: dy * 1.4 + (Math.random() - 0.5) * 2 - 1, born: clock });
        }
        head.x = fx;
        head.y = fy;
      }
      for (let n = pens.length - 1; n >= 0; n--) {
        const pen = pens[n];
        pen.age += dt;
        const t = pen.age / 0.5;
        const reach = 58 * pen.far * (1 - (1 - Math.min(1, t)) ** 2);
        const angle = pen.angle + pen.turn * t * 5.2;
        pen.strand.push({ x: pen.x + Math.cos(angle) * reach, y: pen.y + Math.sin(angle) * reach, vx: -Math.sin(angle) * 22 * pen.turn, vy: Math.cos(angle) * 22 * pen.turn, born: clock });
        if (t >= 1) pens.splice(n, 1);
      }
      for (let n = swirls.length - 1; n >= 0; n--) if ((swirls[n].age += dt) > 1.4) swirls.splice(n, 1);
      let alive = 0;
      for (let s = strands.length - 1; s >= 0; s--) {
        const strand = strands[s];
        while (strand.length && clock - strand[0].born > life) strand.shift();
        for (const point of strand) {
          const age = clock - point.born;
          const drift = Math.exp(-age * 2.2) * dt;
          const curl = Math.min(1, age * 2.5) * 10 * dt;
          point.x += point.vx * drift + Math.sin(point.y * 0.021 + clock * 1.3) * curl;
          point.y += point.vy * drift + Math.cos(point.x * 0.019 - clock * 1.1) * curl - 3 * dt;
          for (const swirl of swirls) {
            const sx = point.x - swirl.x;
            const sy = point.y - swirl.y;
            const d = Math.hypot(sx, sy);
            if (d > 170 || d < 1) continue;
            const turn = ((swirl.spin * 5.5 * Math.exp(-swirl.age * 2.6) * (1 - d / 170)) / (0.4 + d / 60)) * dt;
            point.x = swirl.x + sx * Math.cos(turn) - sy * Math.sin(turn);
            point.y = swirl.y + sx * Math.sin(turn) + sy * Math.cos(turn);
          }
        }
        alive += strand.length;
        if (s > 0 && !strand.length && !pens.some((pen) => pen.strand === strand)) strands.splice(s, 1);
      }
      draw();
      if (visible && (alive > 0 || pens.length > 0 || swirls.length > 0 || (inside && Math.hypot(aim.x - head.x, aim.y - head.y) > 0.3))) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const local = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const k = box.width / (host.offsetWidth || 1) || 1;
      return { x: (event.clientX - box.left) / k, y: (event.clientY - box.top) / k };
    };
    const onMove = (event: PointerEvent) => {
      const { x, y } = local(event);
      const within = x >= 0 && y >= 0 && x <= w && y <= h;
      if (!within) return (inside = false);
      aim.x = x;
      aim.y = y;
      if (!inside || Math.hypot(x - head.x, y - head.y) > 240) {
        inside = true;
        started = true;
        head.x = x;
        head.y = y;
        if (strands[0].length) strands.splice(1, 0, strands[0]);
        strands[0] = [];
      }
      wake();
    };
    const onDown = (event: PointerEvent) => {
      const p = latest.current;
      const { x, y } = local(event);
      if (!p.clickBurst || !p.enabled || still || x < 0 || y < 0 || x > w || y > h) return;
      const spin = Math.random() < 0.5 ? 1 : -1;
      const offset = Math.random() * Math.PI * 2;
      swirls.push({ x, y, spin, age: 0 });
      for (let arm = 0; arm < 5; arm++) {
        const strand: Point[] = [];
        strands.push(strand);
        arms.add(strand);
        pens.push({ x, y, angle: offset + (arm / 5) * Math.PI * 2, turn: spin, age: 0, far: 0.45 + 0.55 * ((arm * 3) % 5) / 4, strand });
      }
      wake();
    };
    const out = () => (inside = false);

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    io.observe(host);
    const html = document.documentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('blur', out);
    html.addEventListener('pointerleave', out);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('blur', out);
      html.removeEventListener('pointerleave', out);
    };
  }, [quality, maxDevicePixelRatio]);

  const layer: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none', mixBlendMode: (blendMode || (theme === 'light' ? 'normal' : 'screen')) as never };
  return (
    <div
      ref={root}
      data-slot="ember-cursor"
      className={cn('relative block min-h-60 w-full overflow-hidden', className)}
      style={{ ...style, ...(scope === 'page' ? { position: 'fixed', inset: 0, zIndex: 50, pointerEvents: 'none' } : null) }}
    >
      <canvas ref={halo} aria-hidden style={layer} />
      <canvas ref={core} aria-hidden style={layer} />
      {children !== undefined && children !== null ? <div style={{ position: 'relative' }}>{children}</div> : null}
    </div>
  );
}
