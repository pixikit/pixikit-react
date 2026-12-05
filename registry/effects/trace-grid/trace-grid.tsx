'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type TraceGridProps = {
  /** Fills its own box, or the whole page behind everything. */
  scope?: 'container' | 'page';
  /** Colour of lit cells and pulses; near black in light mode. */
  color?: string;
  /** Colour of the grid lines; near black in light mode. */
  gridColor?: string;
  /** Size of each grid cell, in pixels. */
  cellSize?: number;
  /** Light every cell within the radius around the pointer, or only the cell under it. */
  highlight?: 'area' | 'cell';
  /** How the grid is drawn: solid lines, dashed lines, dots or plus marks where the lines meet. */
  gridStyle?: 'lines' | 'dashed' | 'dots' | 'crosses';
  /** Reach of the pointer in pixels, for both the lit area and the spotlight. */
  radius?: number;
  /** How quickly cells dim toward the edge of the radius. */
  falloff?: 'smooth' | 'linear' | 'sharp';
  /** How long a cell stays lit before fading, in milliseconds. */
  holdTime?: number;
  /** How long a lit cell takes to fade out, in milliseconds. */
  fadeDuration?: number;
  /** Width of the grid lines, in pixels. */
  lineWidth?: number;
  /** Brightness of a fully lit cell outline. */
  maxOpacity?: number;
  /** Soft fill inside lit cells. */
  fillOpacity?: number;
  /** Opacity of the grid lines at rest; 0 shows only lit cells. */
  gridOpacity?: number;
  /** How much the grid lines brighten around the pointer, 0 to 1. */
  spotlight?: number;
  /** Inset of lit cells in pixels; above 0, lit cells become separate tiles. */
  cellGap?: number;
  /** Corner radius of lit tiles, in pixels. */
  cellRadius?: number;
  /** Clicking sends a ring of lit cells out from the click. */
  clickPulse?: boolean;
  /** Speed of the click ring, in pixels per second. */
  pulseSpeed?: number;
  /** Lets random cells glow softly on their own, 0 to 1. */
  ambient?: number;
  /** Fades the grid out toward the edges, 0 to 0.5. */
  edgeFade?: number;
  /** Draws the grid out from the centre with a pulse on mount. */
  intro?: boolean;
  /** Uses near black lines and cells by default, for light pages. */
  lightMode?: boolean;
  /** Content drawn above the grid; the grid keeps reacting to the pointer underneath it. */
  children?: ReactNode;
  /** Highest device pixel ratio drawn; capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

/** A grid whose cells light up around the pointer, linger and fade, with a ring of cells on click. */
export function TraceGrid({
  scope = 'container',
  color = '#ffffff',
  gridColor = '#ffffff',
  cellSize = 60,
  highlight = 'area',
  gridStyle = 'lines',
  radius = 140,
  falloff = 'smooth',
  holdTime = 400,
  fadeDuration = 800,
  lineWidth = 1,
  maxOpacity = 1,
  fillOpacity = 0.06,
  gridOpacity = 0.08,
  spotlight = 0.6,
  cellGap = 0,
  cellRadius = 0,
  clickPulse = true,
  pulseSpeed = 600,
  ambient = 0,
  edgeFade = 0.2,
  intro = true,
  lightMode = false,
  children,
  dpr: maxDpr = 2,
  className,
  style,
}: TraceGridProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = lightMode && color === '#ffffff' ? '#0a0a0a' : color;
  const lines = lightMode && gridColor === '#ffffff' ? '#0a0a0a' : gridColor;
  const wake = useRef(() => {});
  const latest = useRef({ ink, lines, cellSize, highlight, gridStyle, radius, falloff, holdTime, fadeDuration, lineWidth, maxOpacity, fillOpacity, gridOpacity, spotlight, cellGap, cellRadius, clickPulse, pulseSpeed, ambient, edgeFade });
  useEffect(() => {
    latest.current = { ink, lines, cellSize, highlight, gridStyle, radius, falloff, holdTime, fadeDuration, lineWidth, maxOpacity, fillOpacity, gridOpacity, spotlight, cellGap, cellRadius, clickPulse, pulseSpeed, ambient, edgeFade };
    wake.current();
  });

  useEffect(() => {
    const host = root.current;
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!host || !el || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const aim = { x: 0, y: 0 };
    const pulses: { x: number; y: number; age: number; soft: number }[] = [];
    let peak = new Float32Array(0);
    let stamp = new Float64Array(0);
    let cols = 0;
    let rows = 0;
    let ox = 0;
    let oy = 0;
    let cell = 60;
    let w = 1;
    let h = 1;
    let dpr = 1;
    let inside = false;
    let moved = false;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let visible = true;
    let reveal = intro && !still ? 0 : 1;

    const layout = () => {
      dpr = Math.min(window.devicePixelRatio || 1, Math.min(2, Math.max(0.5, maxDpr)));
      w = host.offsetWidth || 1;
      h = host.offsetHeight || 1;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      cell = Math.max(8, latest.current.cellSize);
      cols = Math.ceil(w / cell) + 1;
      rows = Math.ceil(h / cell) + 1;
      ox = ((w % cell) - cell) / 2;
      oy = ((h % cell) - cell) / 2;
      peak = new Float32Array(cols * rows);
      stamp = new Float64Array(cols * rows);
    };

    const light = (i: number, v: number, passing = false) => {
      const now = clock * 1000;
      if (v >= level(i, now)) {
        peak[i] = v;
        stamp[i] = passing ? now - latest.current.holdTime - latest.current.fadeDuration * 0.55 : now;
      }
    };
    const level = (i: number, now: number) => {
      const p = latest.current;
      if (!peak[i]) return 0;
      const age = now - stamp[i] - p.holdTime;
      if (age <= 0) return peak[i];
      const left = 1 - age / Math.max(1, p.fadeDuration);
      if (left <= 0) {
        peak[i] = 0;
        return 0;
      }
      return peak[i] * left;
    };
    const shape = (t: number) => {
      const f = latest.current.falloff;
      const v = Math.max(0, 1 - t);
      return f === 'linear' ? v : f === 'sharp' ? (t < 0.75 ? 1 : v * 4) : v * v * (3 - 2 * v);
    };

    const draw = () => {
      const p = latest.current;
      const now = clock * 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const grid = (alpha: number, stroke: string | CanvasGradient) => {
        if (alpha <= 0) return;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = stroke;
        ctx.fillStyle = stroke;
        ctx.lineWidth = p.lineWidth;
        ctx.setLineDash(p.gridStyle === 'dashed' ? [4, 4] : []);
        ctx.beginPath();
        const snap = p.lineWidth % 2 ? 0.5 : 0;
        if (p.gridStyle === 'lines' || p.gridStyle === 'dashed') {
          for (let c = 0; c <= cols; c++) {
            const x = Math.round(ox + c * cell) + snap;
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
          }
          for (let r = 0; r <= rows; r++) {
            const y = Math.round(oy + r * cell) + snap;
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
          }
          ctx.stroke();
        } else {
          const arm = p.gridStyle === 'dots' ? 0 : Math.min(5, cell * 0.14);
          for (let c = 0; c <= cols; c++)
            for (let r = 0; r <= rows; r++) {
              const x = Math.round(ox + c * cell) + snap;
              const y = Math.round(oy + r * cell) + snap;
              if (arm) {
                ctx.moveTo(x - arm, y);
                ctx.lineTo(x + arm, y);
                ctx.moveTo(x, y - arm);
                ctx.lineTo(x, y + arm);
              } else {
                ctx.moveTo(x + p.lineWidth, y);
                ctx.arc(x, y, Math.max(1, p.lineWidth), 0, Math.PI * 2);
              }
            }
          if (arm) ctx.stroke();
          else ctx.fill();
        }
        ctx.setLineDash([]);
      };
      grid(p.gridOpacity, p.lines);
      if (inside && p.spotlight > 0) {
        const g = ctx.createRadialGradient(aim.x, aim.y, 0, aim.x, aim.y, Math.max(1, p.radius * 1.25));
        g.addColorStop(0, p.lines);
        g.addColorStop(1, 'transparent');
        ctx.save();
        ctx.beginPath();
        ctx.rect(aim.x - p.radius * 1.3, aim.y - p.radius * 1.3, p.radius * 2.6, p.radius * 2.6);
        ctx.clip();
        grid(p.spotlight * 0.5, g);
        ctx.restore();
      }
      let alive = 0;
      const inset = p.cellGap / 2;
      ctx.lineWidth = p.lineWidth;
      ctx.strokeStyle = p.ink;
      ctx.fillStyle = p.ink;
      for (let i = 0; i < peak.length; i++) {
        const v = level(i, now);
        if (v <= 0.004) continue;
        alive++;
        const x = Math.round(ox + (i % cols) * cell) + inset;
        const y = Math.round(oy + Math.floor(i / cols) * cell) + inset;
        const s = cell - p.cellGap;
        ctx.beginPath();
        if (p.cellRadius > 0) ctx.roundRect(x + 0.5, y + 0.5, s, s, Math.min(p.cellRadius, s / 2));
        else ctx.rect(x + 0.5, y + 0.5, s, s);
        ctx.globalAlpha = Math.min(1, p.fillOpacity * 1.2 * v);
        ctx.fill();
        ctx.globalAlpha = Math.min(1, p.maxOpacity * v);
        if (p.gridStyle === 'lines' || p.gridStyle === 'dashed') {
          ctx.setLineDash(p.gridStyle === 'dashed' ? [4, 4] : []);
          ctx.stroke();
          ctx.setLineDash([]);
          continue;
        }
        // dots and crosses light the marks at the corners of the cell
        const arm = p.gridStyle === 'dots' ? 0 : Math.min(5, cell * 0.14);
        const snap = p.lineWidth % 2 ? 0.5 : 0;
        ctx.beginPath();
        for (const [mx, my] of [[x - inset, y - inset], [x - inset + cell, y - inset], [x - inset, y - inset + cell], [x - inset + cell, y - inset + cell]]) {
          const cx = Math.round(mx) + snap;
          const cy = Math.round(my) + snap;
          if (arm) {
            ctx.moveTo(cx - arm, cy);
            ctx.lineTo(cx + arm, cy);
            ctx.moveTo(cx, cy - arm);
            ctx.lineTo(cx, cy + arm);
          } else {
            ctx.moveTo(cx + p.lineWidth, cy);
            ctx.arc(cx, cy, Math.max(1, p.lineWidth), 0, Math.PI * 2);
          }
        }
        if (arm) ctx.stroke();
        else ctx.fill();
      }
      const edge = Math.min(0.5, Math.max(0, p.edgeFade));
      if (edge > 0 || reveal < 1) {
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'destination-in';
        if (edge > 0) {
          for (const across of [true, false]) {
            const g = across ? ctx.createLinearGradient(0, 0, w, 0) : ctx.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, 'rgba(0,0,0,0)');
            g.addColorStop(edge, '#000');
            g.addColorStop(1 - edge, '#000');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
          }
        }
        if (reveal < 1) {
          const reach = Math.hypot(w, h) * 0.6 * Math.max(0, reveal);
          const g = ctx.createRadialGradient(w / 2, h / 2, Math.max(0, reach - 80), w / 2, h / 2, reach + 1);
          g.addColorStop(0, '#000');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.globalAlpha = 1;
      return alive;
    };

    const tick = (now: number) => {
      raf = 0;
      const p = latest.current;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      clock += dt;
      if (Math.max(8, p.cellSize) !== cell) layout();
      if (reveal < 1) reveal = Math.min(1, reveal + dt / 0.9);
      if (inside && moved) {
        moved = false;
        if (p.highlight === 'cell') {
          const c = Math.floor((aim.x - ox) / cell);
          const r = Math.floor((aim.y - oy) / cell);
          if (c >= 0 && r >= 0 && c < cols && r < rows) light(r * cols + c, 1);
        } else {
          const c0 = Math.max(0, Math.floor((aim.x - p.radius - ox) / cell));
          const c1 = Math.min(cols - 1, Math.floor((aim.x + p.radius - ox) / cell));
          const r0 = Math.max(0, Math.floor((aim.y - p.radius - oy) / cell));
          const r1 = Math.min(rows - 1, Math.floor((aim.y + p.radius - oy) / cell));
          for (let r = r0; r <= r1; r++)
            for (let c = c0; c <= c1; c++) {
              const d = Math.hypot(ox + (c + 0.5) * cell - aim.x, oy + (r + 0.5) * cell - aim.y);
              const v = shape(Math.max(0, d / Math.max(1, p.radius) - 0.35) / 0.45);
              if (v > 0.02) light(r * cols + c, v);
            }
        }
      }
      const reach = Math.hypot(w, h);
      for (let n = pulses.length - 1; n >= 0; n--) {
        const pulse = pulses[n];
        pulse.age += dt;
        const ring = pulse.age * Math.max(60, p.pulseSpeed);
        if (ring > reach) {
          pulses.splice(n, 1);
          continue;
        }
        const strength = pulse.soft * Math.max(0, 1 - ring / (reach * 0.75));
        const c0 = Math.max(0, Math.floor((pulse.x - ring - cell - ox) / cell));
        const c1 = Math.min(cols - 1, Math.floor((pulse.x + ring + cell - ox) / cell));
        const r0 = Math.max(0, Math.floor((pulse.y - ring - cell - oy) / cell));
        const r1 = Math.min(rows - 1, Math.floor((pulse.y + ring + cell - oy) / cell));
        for (let r = r0; r <= r1; r++)
          for (let c = c0; c <= c1; c++) {
            const d = Math.hypot(ox + (c + 0.5) * cell - pulse.x, oy + (r + 0.5) * cell - pulse.y);
            if (Math.abs(d - ring) < cell * 0.6) light(r * cols + c, strength, true);
          }
      }
      if (p.ambient > 0 && !still && Math.random() < p.ambient * dt * cols * rows * 0.12) light(Math.floor(Math.random() * cols * rows), 0.15 + Math.random() * 0.3);
      const alive = draw();
      if (visible && (inside || alive > 0 || pulses.length > 0 || reveal < 1 || (p.ambient > 0 && !still))) raf = requestAnimationFrame(tick);
    };
    wake.current = () => {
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
      inside = x >= 0 && y >= 0 && x <= w && y <= h;
      aim.x = x;
      aim.y = y;
      moved = inside;
      wake.current();
    };
    const onDown = (event: PointerEvent) => {
      const { x, y } = local(event);
      if (!latest.current.clickPulse || still || x < 0 || y < 0 || x > w || y > h) return;
      pulses.push({ x, y, age: 0, soft: 1 });
      wake.current();
    };
    const out = () => {
      inside = false;
      wake.current();
    };

    layout();
    if (reveal < 1) pulses.push({ x: w / 2, y: h / 2, age: 0, soft: 0.7 });
    const ro = new ResizeObserver(() => {
      layout();
      wake.current();
    });
    ro.observe(host);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake.current();
    });
    io.observe(host);
    const html = document.documentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('blur', out);
    html.addEventListener('pointerleave', out);
    wake.current();
    return () => {
      cancelAnimationFrame(raf);
      wake.current = () => {};
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('blur', out);
      html.removeEventListener('pointerleave', out);
    };
  }, [intro, maxDpr]);

  return (
    <div
      ref={root}
      data-slot="trace-grid"
      className={cn('relative block min-h-60 w-full overflow-hidden', className)}
      style={{ ...style, ...(scope === 'page' ? { position: 'fixed', inset: 0, zIndex: -1 } : null) }}
    >
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />
      {children !== undefined && children !== null ? <div style={{ position: 'relative' }}>{children}</div> : null}
    </div>
  );
}
