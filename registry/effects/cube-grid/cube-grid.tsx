'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type CubeGridProps = {
  /** Cubes on each side of the grid. */
  gridSize?: number;
  /** Space between cubes, as a fraction of a cell. */
  gap?: number;
  /** The cube faces' colour; match it to the page for a cut-out look. */
  faceColor?: string;
  /** The cube outlines' colour. */
  edgeColor?: string;
  /** Width of the outlines, in pixels. */
  edgeWidth?: number;
  /** How the outlines are drawn. */
  edgeStyle?: 'solid' | 'dashed' | 'dotted' | 'none';
  /** Opacity of the faces, from 0 for see-through wireframes to 1 for solid cubes. */
  faceOpacity?: number;
  /** How much the sides of turned cubes pick up light. */
  shading?: number;
  /** How far cubes turn to face the pointer, in degrees. */
  maxAngle?: number;
  /** How far the pointer reaches, in cubes. */
  radius?: number;
  /** How quickly cubes respond. */
  speed?: number;
  /** How much cubes overshoot and wobble as they settle, 0 to 1. */
  bounce?: number;
  /** How strongly fast pointer sweeps spin the cubes they pass over. */
  brush?: number;
  /** Camera perspective, from 0 for a flat front view to 1 for strong depth. */
  perspective?: number;
  /** Drifts a gentle wave across the grid while the pointer is away. */
  autoAnimate?: boolean;
  /** Clicking sends a ripple through the cubes that lights up their edges. */
  rippleOnClick?: boolean;
  /** The colour the ripple lights the cubes with. */
  rippleColor?: string;
  /** Speed of the ripple. */
  rippleSpeed?: number;
  /** Cubes tumble into place from the centre on mount. */
  intro?: boolean;
  /** Freezes the animation. */
  paused?: boolean;
  /** The highest device pixel ratio drawn, capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

type Rgb = [number, number, number];
const CORNERS = [
  [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
  [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
];
// Each face: four corner indices and its outward normal.
const FACES: [number[], number[]][] = [
  [[4, 5, 6, 7], [0, 0, 1]],
  [[1, 0, 3, 2], [0, 0, -1]],
  [[5, 1, 2, 6], [1, 0, 0]],
  [[0, 4, 7, 3], [-1, 0, 0]],
  [[0, 1, 5, 4], [0, -1, 0]],
  [[7, 6, 2, 3], [0, 1, 0]],
];

const blend = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const paint = (c: Rgb, alpha: number) => `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${alpha.toFixed(3)})`;

/** A square grid of cubes that turn toward the pointer. */
export function CubeGrid({
  gridSize = 10,
  gap = 0.18,
  faceColor = '#120F17',
  edgeColor = '#ffffff',
  edgeWidth = 1,
  edgeStyle = 'solid',
  faceOpacity = 1,
  shading = 0.6,
  maxAngle = 45,
  radius = 3,
  speed = 1,
  bounce = 0.4,
  brush = 1,
  perspective = 0,
  autoAnimate = true,
  rippleOnClick = true,
  rippleColor = '#ffffff',
  rippleSpeed = 1,
  intro = true,
  paused = false,
  dpr,
  className,
  style,
}: CubeGridProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ gridSize, gap, faceColor, edgeColor, edgeWidth, edgeStyle, faceOpacity, shading, maxAngle, radius, speed, bounce, brush, perspective, autoAnimate, rippleOnClick, rippleColor, rippleSpeed, paused, dpr });

  useEffect(() => {
    latest.current = { gridSize, gap, faceColor, edgeColor, edgeWidth, edgeStyle, faceOpacity, shading, maxAngle, radius, speed, bounce, brush, perspective, autoAnimate, rippleOnClick, rippleColor, rippleSpeed, paused, dpr };
  });

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!el || !cv || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const probe = document.createElement('span');
    probe.style.display = 'none';
    el.appendChild(probe);
    const seen = new Map<string, Rgb>();
    const rgb = (value: string): Rgb => {
      const hit = seen.get(value);
      if (hit) return hit;
      probe.style.color = '';
      probe.style.color = value;
      const parts = getComputedStyle(probe).color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
      const out: Rgb = [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
      seen.set(value, out);
      return out;
    };

    let n = 0;
    // Per cube: rx, ry, their velocities, ripple light.
    let cubes = new Float32Array(0);
    let delay = new Float32Array(0);
    const ripples: { x: number; y: number; t: number }[] = [];
    const pointer = { x: 0, y: 0, vx: 0, vy: 0, inside: false, at: 0 };
    let frame = 0;
    let last = 0;
    let time = 0;
    let visible = false;
    let born = -1;

    const build = (tumble: boolean) => {
      n = Math.max(1, Math.round(latest.current.gridSize));
      cubes = new Float32Array(n * n * 5);
      delay = new Float32Array(n * n);
      for (let i = 0; i < n * n; i++) {
        const cx = (i % n) - (n - 1) / 2;
        const cy = Math.floor(i / n) - (n - 1) / 2;
        delay[i] = (Math.hypot(cx, cy) / Math.max(1, n)) * 0.9;
        if (tumble) {
          cubes[i * 5] = (Math.random() - 0.5) * 3;
          cubes[i * 5 + 1] = (Math.random() - 0.5) * 3;
        }
      }
    };

    const size = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, Math.min(2, latest.current.dpr ?? 2));
      cv.width = Math.max(1, Math.round(el.clientWidth * ratio));
      cv.height = Math.max(1, Math.round(el.clientHeight * ratio));
    };

    const step = (dt: number) => {
      const o = latest.current;
      const idle = !pointer.inside && o.autoAnimate && !still;
      // A slow wandering point stands in for the pointer.
      const px = idle ? (0.5 + 0.38 * Math.sin(time * 0.45)) * n : pointer.x;
      const py = idle ? (0.5 + 0.38 * Math.sin(time * 0.62 + 1.3)) * n : pointer.y;
      const reach = Math.max(0.5, o.radius);
      const max = (o.maxAngle * Math.PI) / 180;
      const stiff = 90 * o.speed * o.speed;
      const damp = 2 * Math.sqrt(stiff) * (1 - Math.min(0.95, o.bounce) * 0.85);
      const active = idle || pointer.inside;
      for (let i = 0; i < n * n; i++) {
        const b = i * 5;
        const cx = (i % n) + 0.5;
        const cy = Math.floor(i / n) + 0.5;
        let tx = 0;
        let ty = 0;
        if (active) {
          const dx = cx - px;
          const dy = cy - py;
          const d = Math.hypot(dx, dy);
          if (d < reach) {
            const pull = (1 - d / reach) ** 1.2 * max * (idle ? 0.75 : 1);
            const inv = d > 0.001 ? 1 / d : 0;
            ty = -dx * inv * pull;
            tx = dy * inv * pull;
            if (!idle && o.brush > 0) {
              const kick = (1 - d / reach) * o.brush * 5 * dt;
              cubes[b + 3] += pointer.vx * kick;
              cubes[b + 2] -= pointer.vy * kick;
            }
          }
        }
        const hold = born >= 0 && time - born < delay[i] ? 0 : 1;
        cubes[b + 2] += ((tx - cubes[b]) * stiff - cubes[b + 2] * damp) * dt * hold;
        cubes[b + 3] += ((ty - cubes[b + 1]) * stiff - cubes[b + 3] * damp) * dt * hold;
        cubes[b] += cubes[b + 2] * dt * hold;
        cubes[b + 1] += cubes[b + 3] * dt * hold;
        cubes[b + 4] *= Math.exp(-dt * 3.2);
      }
      for (let r = ripples.length - 1; r >= 0; r--) {
        const ripple = ripples[r];
        const before = ripple.t;
        ripple.t += dt * 9 * o.rippleSpeed;
        if (ripple.t > n * 1.6) {
          ripples.splice(r, 1);
          continue;
        }
        for (let i = 0; i < n * n; i++) {
          const dx = (i % n) + 0.5 - ripple.x;
          const dy = Math.floor(i / n) + 0.5 - ripple.y;
          const d = Math.hypot(dx, dy);
          if (d >= before && d < ripple.t) {
            const fade = Math.max(0, 1 - d / (n * 1.3));
            const inv = d > 0.001 ? 1 / d : 0;
            cubes[i * 5 + 4] = Math.max(cubes[i * 5 + 4], fade);
            cubes[i * 5 + 2] += dy * inv * 7 * fade;
            cubes[i * 5 + 3] -= dx * inv * 7 * fade;
          }
        }
      }
      pointer.vx *= Math.exp(-dt * 10);
      pointer.vy *= Math.exp(-dt * 10);
    };

    const draw = () => {
      const o = latest.current;
      const w = cv.width;
      const h = cv.height;
      const scale = w / Math.max(1, el.clientWidth);
      ctx.clearRect(0, 0, w, h);
      const cell = Math.min(w, h) / n;
      const half = (cell * (1 - Math.min(0.9, Math.max(0, o.gap)))) / 2;
      const face = rgb(o.faceColor);
      const edge = rgb(o.edgeColor);
      const lit = rgb(o.rippleColor);
      const far = (2.4 * Math.min(w, h)) / Math.max(0.001, Math.min(1, o.perspective));
      const flat = o.perspective <= 0;
      const maxTilt = Math.max(0.01, (o.maxAngle * Math.PI) / 180);
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(0.5, o.edgeWidth * scale);
      ctx.setLineDash(o.edgeStyle === 'dashed' ? [half * 0.35, half * 0.25] : o.edgeStyle === 'dotted' ? [ctx.lineWidth, ctx.lineWidth * 2.2] : []);
      const pts = new Float32Array(16);
      for (let i = 0; i < n * n; i++) {
        const b = i * 5;
        const rx = cubes[b];
        const ry = cubes[b + 1];
        const glow = cubes[b + 4];
        const ox = ((i % n) + 0.5) * cell + (w - cell * n) / 2;
        const oy = (Math.floor(i / n) + 0.5) * cell + (h - cell * n) / 2;
        const grow = born >= 0 ? Math.min(1, Math.max(0, (time - born - delay[i]) / 0.45)) : 1;
        if (grow <= 0) continue;
        const size = half * (1 - (1 - grow) ** 3);
        const sx = Math.sin(rx);
        const cx = Math.cos(rx);
        const sy = Math.sin(ry);
        const cy = Math.cos(ry);
        // Rotate by Y then X.
        const spin = (v: number[]): [number, number, number] => {
          const x1 = v[0] * cy + v[2] * sy;
          const z1 = -v[0] * sy + v[2] * cy;
          return [x1, v[1] * cx - z1 * sx, v[1] * sx + z1 * cx];
        };
        for (let c = 0; c < 8; c++) {
          const [x, y, z] = spin(CORNERS[c]);
          const k = flat ? 1 : far / (far + (1 - z) * size);
          pts[c * 2] = w / 2 + (ox - w / 2 + x * size) * k;
          pts[c * 2 + 1] = h / 2 + (oy - h / 2 + y * size) * k;
        }
        const turn = Math.min(1, Math.hypot(rx, ry) / maxTilt);
        const stroke = paint(blend(edge, lit, glow), Math.min(1, 0.3 + 0.7 * Math.max(turn, glow)));
        for (let pass = o.faceOpacity < 1 ? 0 : 1; pass < 2; pass++) for (const [corners, normal] of FACES) {
          const nz = spin(normal);
          // The face shows when it looks at the camera, which sits over the middle of the grid.
          const facing = flat ? nz[2] : nz[0] * (w / 2 - ox - nz[0] * size) + nz[1] * (h / 2 - oy - nz[1] * size) + nz[2] * (size + far - nz[2] * size);
          if (facing > 0.001 !== (pass === 1)) continue;
          ctx.beginPath();
          ctx.moveTo(pts[corners[0] * 2], pts[corners[0] * 2 + 1]);
          for (let c = 1; c < 4; c++) ctx.lineTo(pts[corners[c] * 2], pts[corners[c] * 2 + 1]);
          ctx.closePath();
          if (o.faceOpacity > 0) {
            const side = normal[2] === 1 ? turn * 0.12 : 0.22 + 0.3 * Math.max(0, -nz[1] * 0.6 + nz[0] * 0.4 + 0.4);
            const shade = blend(face, edge, Math.min(1, side * o.shading));
            ctx.fillStyle = paint(blend(shade, lit, glow * 0.28), o.faceOpacity);
            ctx.fill();
          }
          if (o.edgeStyle !== 'none' && o.edgeWidth > 0) {
            ctx.strokeStyle = stroke;
            ctx.stroke();
          }
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (!latest.current.paused) {
        if (Math.round(latest.current.gridSize) !== n) build(false);
        time += dt;
        step(dt);
        draw();
      }
      frame = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      if (still || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const local = (event: PointerEvent | MouseEvent) => {
      const rect = cv.getBoundingClientRect();
      return { x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * n, y: ((event.clientY - rect.top) / Math.max(1, rect.height)) * n };
    };
    const onMove = (event: PointerEvent) => {
      const p = local(event);
      const inside = p.x > -1 && p.y > -1 && p.x < n + 1 && p.y < n + 1;
      const now = performance.now();
      const dt = Math.max(8, now - pointer.at) / 1000;
      if (inside && pointer.inside) {
        pointer.vx = (p.x - pointer.x) / dt / n;
        pointer.vy = (p.y - pointer.y) / dt / n;
      }
      pointer.at = now;
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.inside = inside;
    };
    const onLeave = () => (pointer.inside = false);
    const onClick = (event: MouseEvent) => {
      if (!latest.current.rippleOnClick || still) return;
      const p = local(event);
      ripples.push({ x: p.x, y: p.y, t: 0 });
    };

    build(intro && !still);
    born = intro && !still ? 0 : -1;
    size();
    draw();
    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    el.addEventListener('click', onClick);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('click', onClick);
      probe.remove();
    };
  }, [intro]);

  return (
    <div ref={root} data-slot="cube-grid" aria-hidden className={cn('relative block aspect-square w-full max-w-full touch-pan-y', className)} style={style}>
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
    </div>
  );
}
