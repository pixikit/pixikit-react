'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type FlockCursorProps = {
  /** Fills its own box, or the whole page behind everything. */
  scope?: 'container' | 'page';
  /** Content the swarm flows behind, such as a hero with buttons. */
  children?: ReactNode;
  /** Number of particles in the swarm, up to 2000. */
  count?: number;
  /** Size of each particle, in pixels. */
  size?: number;
  /** Shape of each particle. */
  shape?: 'dot' | 'streak' | 'square';
  /** Colour of the particles; near black in light mode. */
  color?: string;
  /** Colour particles take on when they rush and when you click; the particle colour by default. */
  accentColor?: string;
  /** Radius of the swarm around the pointer, in pixels. */
  spread?: number;
  /** How lively the swarm churns and turns while the pointer rests. */
  speed?: number;
  /** How much the swarm curls into eddies and how long they keep turning, 0 (calm) to 1 (stormy). */
  swirl?: number;
  /** How far the swarm streams behind a fast pointer, 0 (tight) to 1 (a long trailing tail). */
  tail?: number;
  /** Motion blur on fast particles. */
  trail?: number;
  /** How restlessly the swarm folds and drifts on its own. */
  wander?: number;
  /** How much near particles grow and far ones shrink and fade, 0 (flat) to 1 (deep). */
  depth?: number;
  /** Elements inside the swarm that it pours around while hovered; an empty string turns this off. */
  targets?: string;
  /** What the swarm does while the pointer is away: drift around the area, wait in the middle, or fade out. */
  idle?: 'roam' | 'gather' | 'hide';
  /** What a click does: `burst` splashes the swarm outward in a curl, `pulse` sends a wave of light through it. */
  clickEffect?: 'burst' | 'pulse' | 'none';
  /** Hides the system cursor over the component and marks the pointer with a dot. */
  hideCursor?: boolean;
  /** Swirls the swarm in from across the area on mount. */
  intro?: boolean;
  /** Shows and animates the swarm. */
  enabled?: boolean;
  /** Uses near black particles by default and keeps them crisp, for light backgrounds. */
  lightMode?: boolean;
  /** Highest device pixel ratio drawn; capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
  /** A fill behind the swarm. */
  backgroundColor?: string;
  /** Overall opacity of the swarm, 0 to 1. */
  opacity?: number;
  /** How particles blend: auto adds light on dark backgrounds and paints plainly in light mode. */
  blendMode?: 'auto' | 'normal' | 'additive';
  /** Let the swarm follow the pointer; off, it keeps to its idle behaviour. */
  cursorInteraction?: boolean;
  /** How quickly the swarm catches up with the pointer; 0 follows at once. */
  follow?: number;
  /** Drive the swarm with pointer speed: it fades in as the pointer moves and out as it stops. */
  velocityActivation?: boolean;
  /** Pointer speed, in thousands of pixels per second, needed to reach full strength. */
  velocityScale?: number;
  /** Strength the swarm holds while the pointer rests, with velocityActivation. */
  idleStrength?: number;
  /** How quickly the swarm fades once the pointer stops, with velocityActivation. Lower values linger. */
  decay?: number;
  /** Seed for the particles' layout; 0 is random every time. */
  seed?: number;
  /** Snap particles to a pixel grid this many cells wide; 0 draws them freely. */
  resolution?: number;
  /** contract gathers particles around the pointer; expand keeps them in a ring around it. */
  flow?: 'contract' | 'expand';
  /** How much particle size varies, 0 (all alike) and up. */
  sizeSpread?: number;
  /** How much particles shrink towards the swarm's edge, 0 (not at all) and up. */
  falloff?: number;
  /** Shape of the falloff: low values keep the middle large, high values shrink only near the edge. */
  falloffCurve?: number;
};

const MAX = 2000;
const LAYERS = 4;

/** A swarm of particles that eddies around the pointer, streams behind it and pours around what it hovers. */
export function FlockCursor({
  scope = 'container',
  children,
  count = 800,
  size = 2.6,
  shape = 'dot',
  color = '#ffffff',
  accentColor,
  spread = 90,
  speed = 1,
  swirl = 0.6,
  tail = 0.5,
  trail = 0.6,
  wander = 0.5,
  depth = 0.7,
  targets = 'a, button, [data-swarm-target]',
  idle = 'roam',
  clickEffect = 'burst',
  hideCursor = false,
  intro = true,
  enabled = true,
  lightMode = false,
  dpr: maxDpr = 2,
  className,
  style,
  backgroundColor = 'transparent',
  opacity = 1,
  blendMode = 'auto',
  cursorInteraction = true,
  follow = 0,
  velocityActivation = false,
  velocityScale = 1.6,
  idleStrength = 0,
  decay = 1.2,
  seed = 0,
  resolution = 0,
  flow = 'contract',
  sizeSpread = 1,
  falloff = 0,
  falloffCurve = 1,
}: FlockCursorProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = lightMode && color === '#ffffff' ? '#0a0a0a' : color;
  const wake = useRef(() => {});
  const latest = useRef({ ink, accent: accentColor ?? ink, size, shape, spread, speed, swirl, tail, trail, wander, depth, targets, idle, clickEffect, hideCursor, enabled, lightMode, opacity, blendMode, cursorInteraction, follow, velocityActivation, velocityScale, idleStrength, decay, resolution, flow, sizeSpread, falloff, falloffCurve });
  useEffect(() => {
    latest.current = { ink, accent: accentColor ?? ink, size, shape, spread, speed, swirl, tail, trail, wander, depth, targets, idle, clickEffect, hideCursor, enabled, lightMode, opacity, blendMode, cursorInteraction, follow, velocityActivation, velocityScale, idleStrength, decay, resolution, flow, sizeSpread, falloff, falloffCurve };
    wake.current();
  });
  const total = Math.max(1, Math.min(MAX, Math.round(count)));

  useEffect(() => {
    const host = root.current;
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!host || !el || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // per particle: anchor, drawn position, burst velocity, orbit radius, angle, depth, two random seeds
    const ax = new Float32Array(total);
    const ay = new Float32Array(total);
    const px = new Float32Array(total);
    const py = new Float32Array(total);
    const vx = new Float32Array(total);
    const vy = new Float32Array(total);
    const rad = new Float32Array(total);
    const ang = new Float32Array(total);
    const deep = new Float32Array(total);
    const s1 = new Float32Array(total);
    const s2 = new Float32Array(total);
    const hot = new Float32Array(total);
    const centre = { x: 0, y: 0 };
    const aim = { x: 0, y: 0 };
    let ring: { x: number; y: number; hw: number; hh: number } | null = null;
    let wave = -1;
    let w = 1;
    let h = 1;
    let dpr = 1;
    let inside = false;
    let shown = 0;
    let hollow = 1;
    let movedAt = -10;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let visible = true;
    let power = 1;
    let aimSpeed = 0;
    let movedT = 0;
    const rand = seed
      ? ((a: number) => () => {
          a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        })(Math.round(seed * 1e4))
      : Math.random;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, Math.min(2, Math.max(0.5, maxDpr)));
      w = host.offsetWidth || 1;
      h = host.offsetHeight || 1;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    };
    resize();
    centre.x = w * 0.5;
    centre.y = h * 0.5;
    for (let i = 0; i < total; i++) {
      rad[i] = rand();
      ang[i] = rand() * Math.PI * 2;
      deep[i] = rand();
      s1[i] = rand();
      s2[i] = rand();
      ax[i] = intro && !still ? rand() * w : centre.x;
      ay[i] = intro && !still ? rand() * h : centre.y;
      px[i] = ax[i];
      py[i] = ay[i];
    }

    const tick = (now: number) => {
      raf = 0;
      const p = latest.current;
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;
      clock += dt;
      const active = p.enabled && (inside || p.idle !== 'hide');
      shown += ((active ? 1 : 0) - shown) * (1 - Math.exp(-dt * 5));
      // a pointer that rests is idle too, so the flock sets off on its own
      const near = inside && p.cursorInteraction;
      const led = near && (clock - movedAt < 1.2 || p.idle !== 'roam' || ring !== null);
      hollow += ((led ? 0 : 1) - hollow) * (1 - Math.exp(-dt * (led ? 6 : 1.6)));
      aimSpeed *= Math.exp(-dt * 6);
      const goal = p.velocityActivation ? (near ? Math.max(p.idleStrength, Math.min(1, aimSpeed / (Math.max(0.1, p.velocityScale) * 1000))) : p.idleStrength) : 1;
      power += (goal - power) * (1 - Math.exp(-dt * (goal > power ? 12 : Math.max(0.1, p.decay) * 2)));
      if (led) {
        const catchUp = p.follow > 0 ? 1 - Math.exp(-dt * p.follow) : 1;
        centre.x += (aim.x - centre.x) * catchUp;
        centre.y += (aim.y - centre.y) * catchUp;
      } else if (p.idle === 'roam' && !still) {
        const t = clock * 0.6 * Math.max(0.2, p.speed);
        centre.x += (w * (0.5 + 0.3 * Math.sin(t) * (0.55 + 0.45 * Math.sin(t * 0.23))) - centre.x) * (1 - Math.exp(-dt * 1.6));
        centre.y += (h * (0.5 + 0.28 * Math.sin(t * 2 + 0.6) * (0.55 + 0.45 * Math.cos(t * 0.31))) - centre.y) * (1 - Math.exp(-dt * 1.6));
      } else {
        centre.x += (w / 2 - centre.x) * (1 - Math.exp(-dt * 2.5));
        centre.y += (h / 2 - centre.y) * (1 - Math.exp(-dt * 2.5));
      }
      if (wave >= 0 && (wave += dt * 520) > Math.max(w, h)) wave = -1;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = p.blendMode === 'auto' ? (p.lightMode ? 'source-over' : 'lighter') : p.blendMode === 'additive' ? 'lighter' : 'source-over';
      ctx.lineCap = 'round';
      const churn = Math.max(0, p.speed) * (still ? 0 : 1);
      const drag = Math.exp(-dt * (4.2 - 3 * Math.min(1, p.swirl)));
      const fold = 1 + 0.35 * p.wander * Math.sin(clock * 0.8);
      for (let layer = 0; layer < LAYERS * 2; layer++) {
        const rushing = layer >= LAYERS;
        const band = layer % LAYERS;
        const z = (band + 0.5) / LAYERS;
        const grow = 1 + p.depth * (z - 0.5) * 1.5;
        ctx.globalAlpha = shown * power * Math.min(1, Math.max(0, p.opacity)) * (1 - p.depth * (1 - z) * 0.65) * (p.lightMode ? 0.9 : 0.8);
        ctx.fillStyle = ctx.strokeStyle = rushing ? p.accent : p.ink;
        ctx.beginPath();
        const strokes = new Path2D();
        let thick = 0;
        let any = false;
        for (let i = band; i < total; i += LAYERS) {
          if (hot[i] > 0.5 !== rushing) continue;
          any = true;
          const cell = p.resolution > 0 ? w / p.resolution : 0;
          const x = cell ? Math.round(px[i] / cell) * cell : px[i];
          const y = cell ? Math.round(py[i] / cell) * cell : py[i];
          const edge = p.falloff > 0 ? Math.max(0.2, 1 - p.falloff * Math.pow(Math.min(1, Math.sqrt(rad[i])), Math.max(0.1, p.falloffCurve))) : 1;
          const s = Math.max(0.4, p.size * grow * edge * Math.max(0.1, 1 + (s2[i] - 0.5) * 0.8 * p.sizeSpread));
          const tx = px[i] - prevX[i];
          const ty = py[i] - prevY[i];
          const streak = Math.hypot(tx, ty);
          if (p.shape === 'streak' || (p.trail > 0 && streak > s * 0.9)) {
            const k = p.shape === 'streak' ? Math.max(1.6, p.trail * 2.8) : p.trail * 2.2;
            strokes.moveTo(x, y);
            strokes.lineTo(x - tx * k - (streak < 0.2 ? s : 0), y - ty * k);
            thick = Math.max(thick, s);
          } else if (p.shape === 'square') ctx.rect(x - s / 2, y - s / 2, s, s);
          else {
            ctx.moveTo(x + s / 2, y);
            ctx.arc(x, y, s / 2, 0, Math.PI * 2);
          }
        }
        if (!any) continue;
        ctx.fill();
        if (thick) {
          ctx.lineWidth = thick * 0.55;
          ctx.stroke(strokes);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      if (p.hideCursor && inside) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = p.ink;
        ctx.beginPath();
        ctx.arc(aim.x, aim.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // move every particle for the next frame
      for (let i = 0; i < total; i++) {
        prevX[i] = px[i];
        prevY[i] = py[i];
        const lag = 1 - Math.exp(-dt * 10 * Math.exp(-3 * Math.min(1, p.tail * 1.6) * s1[i]));
        const cx = ring ? ring.x : centre.x;
        const cy = ring ? ring.y : centre.y;
        ax[i] += (cx - ax[i]) * lag;
        ay[i] += (cy - ay[i]) * lag;
        const r = (p.flow === 'expand' ? 0.5 + 0.5 * Math.sqrt(rad[i]) : Math.sqrt(rad[i])) * (1 - hollow) + (0.55 + 0.45 * rad[i]) * hollow;
        ang[i] += dt * churn * (0.6 + 3.4 * p.swirl) * (0.6 + 0.6 * s2[i]) * (1.6 - 0.7 * r);
        const breathe = 1 + p.wander * 0.45 * Math.sin(clock * (0.6 + s1[i]) * churn + s2[i] * 6.28);
        let ox: number;
        let oy: number;
        if (ring) {
          ox = Math.cos(ang[i]) * (ring.hw + 10 + r * p.spread * 0.4) * breathe;
          oy = Math.sin(ang[i]) * (ring.hh + 10 + r * p.spread * 0.4) * breathe;
        } else {
          ox = Math.cos(ang[i]) * r * p.spread * breathe * fold;
          oy = Math.sin(ang[i]) * r * p.spread * breathe * (2 - fold) * (0.86 + 0.14 * Math.sin(clock * 0.5 * churn + r * 3));
        }
        vx[i] *= drag;
        vy[i] *= drag;
        px[i] += vx[i] * dt;
        py[i] += vy[i] * dt;
        const pull = 1 - Math.exp(-dt * (9 - 5 * Math.min(1, p.swirl)));
        px[i] += (ax[i] + ox - px[i]) * pull;
        py[i] += (ay[i] + oy - py[i]) * pull;
        const pace = Math.hypot(px[i] - prevX[i], py[i] - prevY[i]) / Math.max(dt, 0.001);
        const lit = wave >= 0 && Math.abs(Math.hypot(px[i] - pulseAt.x, py[i] - pulseAt.y) - wave) < 26 ? 1 : 0;
        hot[i] += ((pace > 420 || lit ? 1 : 0) - hot[i]) * (1 - Math.exp(-dt * 10));
      }
      if (visible && (shown > 0.004 || active) && !still) raf = requestAnimationFrame(tick);
    };
    const prevX = new Float32Array(px);
    const prevY = new Float32Array(py);
    const pulseAt = { x: 0, y: 0 };
    wake.current = () => {
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const local = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const k = box.width / (host.offsetWidth || 1) || 1;
      return { x: (event.clientX - box.left) / k, y: (event.clientY - box.top) / k, k, left: box.left, top: box.top };
    };
    const onMove = (event: PointerEvent) => {
      const { x, y, k, left, top } = local(event);
      inside = x >= 0 && y >= 0 && x <= w && y <= h;
      if (!inside) return (ring = null);
      if (Math.hypot(x - aim.x, y - aim.y) > 0.5) movedAt = clock;
      const gap = (event.timeStamp - movedT) / 1000;
      if (gap > 0 && gap < 0.5) aimSpeed += (Math.hypot(x - aim.x, y - aim.y) / gap - aimSpeed) * 0.4;
      movedT = event.timeStamp;
      aim.x = x;
      aim.y = y;
      const selector = latest.current.targets;
      let hit: Element | null = null;
      try {
        hit = selector && event.target instanceof Element ? event.target.closest(selector) : null;
      } catch {
        hit = null;
      }
      if (hit && host.contains(hit)) {
        const r = hit.getBoundingClientRect();
        ring = { x: (r.left + r.width / 2 - left) / k, y: (r.top + r.height / 2 - top) / k, hw: r.width / k / 2, hh: r.height / k / 2 };
      } else ring = null;
      wake.current();
    };
    const onDown = (event: PointerEvent) => {
      const p = latest.current;
      const { x, y } = local(event);
      if (still || !p.cursorInteraction || p.clickEffect === 'none' || x < 0 || y < 0 || x > w || y > h) return;
      if (p.clickEffect === 'pulse') {
        wave = 0;
        pulseAt.x = x;
        pulseAt.y = y;
      } else
        for (let i = 0; i < total; i++) {
          const dx = px[i] - x;
          const dy = py[i] - y;
          const d = Math.hypot(dx, dy) || 1;
          const kick = (260 + 520 * s2[i]) * Math.max(0.25, 1 - d / (p.spread * 3));
          vx[i] += (dx / d) * kick - (dy / d) * kick * 0.55;
          vy[i] += (dy / d) * kick + (dx / d) * kick * 0.55;
          hot[i] = 1;
        }
      wake.current();
    };
    const out = () => {
      inside = false;
      ring = null;
    };

    const ro = new ResizeObserver(resize);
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
    if (still) {
      shown = 1;
      tick(performance.now());
      tick(performance.now() + 16);
    } else wake.current();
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
  }, [total, intro, maxDpr, seed]);

  return (
    <div
      ref={root}
      data-slot="flock-cursor"
      className={cn('relative block min-h-60 w-full overflow-hidden', className)}
      style={{ ...(backgroundColor !== 'transparent' ? { backgroundColor } : null), ...style, ...(hideCursor ? { cursor: 'none' } : null), ...(scope === 'page' ? { position: 'fixed', inset: 0, zIndex: -1 } : null) }}
    >
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />
      {children !== undefined && children !== null ? <div style={{ position: 'relative' }}>{children}</div> : null}
    </div>
  );
}
