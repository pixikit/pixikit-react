'use client';

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/utils';

export type SilkTrailHandle = {
  /** Twirl the head of the ribbons in a small loop, throwing a curl down their length. */
  flick: () => void;
  /** Gather the ribbons back into the pointer. */
  reset: () => void;
};

export type SilkTrailProps = {
  /** Where the ribbons follow the pointer: the nearest positioned parent, or the whole page. */
  scope?: 'container' | 'page';
  /** One ribbon is drawn for each colour, from back to front; any CSS colours. */
  colors?: string[];
  /** Width along each ribbon: `lens` swells in the middle, `comet` is widest at the pointer, `even` stays level. */
  shape?: 'lens' | 'comet' | 'even';
  /** Width of each ribbon at its widest, in pixels. */
  thickness?: number;
  /** How far the ribbons trail behind the pointer; higher values leave longer, lazier trails. */
  length?: number;
  /** Space between the ribbons, in pixels. */
  spread?: number;
  /** How tightly the ribbons chase the pointer, 0 to 1. */
  stiffness?: number;
  /** How far the ribbons overshoot and swing back when the pointer stops or turns, 0 to 1. */
  bounce?: number;
  /** A wave that rolls along each ribbon, 0 to 1. */
  wave?: number;
  /** Blurs the ribbon edges into soft light trails, 0 to 1. */
  softness?: number;
  /** Opacity of the ribbons. */
  opacity?: number;
  /** Fades each ribbon out toward its tail. */
  fade?: boolean;
  /** Colour behind the ribbons; transparent by default. */
  backgroundColor?: string;
  /** Highest device pixel ratio drawn; capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
  /** How much each ribbon narrows towards its tail, 0 to 1. */
  taper?: number;
  /** Degrees the ribbons twist along their length; where they turn edge-on they narrow to a line. */
  twist?: number;
  /** Degrees per second the twist keeps turning. */
  spin?: number;
  /** Darkens the ribbons where they twist away from view, 0 to 1. */
  shade?: number;
  /** The colour each ribbon shows on its back where it twists over; empty darkens the front colour. */
  backColors?: string[];
  /** Seconds the head of the ribbons takes to catch up with the pointer; 0 follows at once. */
  follow?: number;
  /** Clicking twirls the head in a small loop, throwing a curl down the ribbons. The direction alternates with each click. */
  flick?: boolean;
  /** Until the pointer arrives, and again after it rests, an invisible hand keeps the ribbons flowing. */
  autoplay?: boolean;
  /** How fast the invisible hand moves. */
  autoplaySpeed?: number;
  /** Seconds the pointer rests before the invisible hand takes over. */
  idleDelay?: number;
  /** Let the pointer and touch lead the ribbons. */
  interactive?: boolean;
  /** Freezes the ribbons. */
  paused?: boolean;
  /** Content shown in the same area, under the ribbons. */
  children?: ReactNode;
  ref?: Ref<SilkTrailHandle>;
};

const NODES = 22;

type Ribbon = { x: Float32Array; y: Float32Array; vx: number; vy: number };

/** Silk ribbons that stream behind the pointer and fold back into it when it stops. */
export function SilkTrail({
  scope = 'container',
  colors = ['#3847ff', '#7c84ff', '#c7cbff'],
  shape = 'lens',
  thickness = 30,
  length = 1.4,
  spread = 18,
  stiffness = 0.5,
  bounce = 0.5,
  wave = 0,
  softness = 0,
  opacity = 1,
  fade = false,
  backgroundColor = 'transparent',
  dpr: maxDpr = 2,
  className,
  style,
  taper = 0,
  twist = 0,
  spin = 0,
  shade = 0,
  backColors = [],
  follow: headFollow = 0,
  flick = false,
  autoplay = false,
  autoplaySpeed = 1,
  idleDelay = 1.5,
  interactive = true,
  paused = false,
  children,
  ref,
}: SilkTrailProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef({ flick: () => {}, reset: () => {}, wake: () => {} });
  useImperativeHandle(ref, () => ({ flick: () => api.current.flick(), reset: () => api.current.reset() }), []);
  const latest = useRef({ colors, shape, thickness, length, spread, stiffness, bounce, wave, softness, opacity, fade, taper, twist, spin, shade, backColors, headFollow, flick, autoplay, autoplaySpeed, idleDelay, interactive, paused });
  useEffect(() => {
    latest.current = { colors, shape, thickness, length, spread, stiffness, bounce, wave, softness, opacity, fade, taper, twist, spin, shade, backColors, headFollow, flick, autoplay, autoplaySpeed, idleDelay, interactive, paused };
    api.current.wake();
  });
  const count = Math.max(1, colors.length);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ribbons: Ribbon[] = Array.from({ length: count }, () => ({ x: new Float32Array(NODES), y: new Float32Array(NODES), vx: 0, vy: 0 }));
    const aim = { x: 0, y: 0 };
    const dir = { x: 1, y: 0 };
    let w = 1;
    let h = 1;
    let dpr = 1;
    let inside = false;
    let entered = false;
    let frame = 0;
    let last = 0;
    let clock = 0;
    let flow = 0;
    let visible = true;
    const head = { x: 0, y: 0 };
    let moveAt = -99;
    let spun = 0;
    let twirl = -1;
    let twirlSide = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, Math.min(2, Math.max(0.5, maxDpr)));
      w = scope === 'page' ? window.innerWidth : el.offsetWidth || 1;
      h = scope === 'page' ? window.innerHeight : el.offsetHeight || 1;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    };

    const place = (x: number, y: number) => {
      for (const r of ribbons) {
        r.x.fill(x);
        r.y.fill(y);
        r.vx = r.vy = 0;
      }
    };

    const draw = () => {
      const p = latest.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.filter = p.softness > 0 ? `blur(${(p.softness * p.thickness * 0.35).toFixed(1)}px)` : 'none';
      ctx.globalAlpha = Math.min(1, Math.max(0, p.opacity));
      let energy = 0;
      ribbons.forEach((r, j) => {
        let run = 0;
        for (let i = 1; i < NODES; i++) run += Math.hypot(r.x[i] - r.x[i - 1], r.y[i] - r.y[i - 1]);
        energy += run;
        if (run < 1.5) return;
        const swell = Math.min(1, run / (p.thickness * 2.2));
        const left: number[] = [];
        const right: number[] = [];
        const faces: number[] = [];
        const twisted = p.twist !== 0 || p.spin !== 0;
        for (let i = 0; i < NODES; i++) {
          const t = i / (NODES - 1);
          const a = Math.max(0, i - 1);
          const b = Math.min(NODES - 1, i + 1);
          let nx = -(r.y[b] - r.y[a]);
          let ny = r.x[b] - r.x[a];
          const n = Math.hypot(nx, ny) || 1;
          nx /= n;
          ny /= n;
          const profile = (p.shape === 'lens' ? Math.sin(Math.PI * t) : p.shape === 'comet' ? (1 - t) ** 0.8 * Math.min(1, t * 14) : Math.min(1, t * 9, (1 - t) * 9)) * (1 - Math.min(1, Math.max(0, p.taper)) * t);
          const turn = ((p.twist * t + spun) * Math.PI) / 180;
          faces.push(Math.cos(turn));
          const half = (p.thickness / 2) * profile * swell * (twisted ? Math.max(0.08, Math.abs(Math.cos(turn))) : 1);
          const roll = p.wave > 0 ? Math.sin(t * 9 - clock * 5 + j) * p.wave * p.thickness * 0.7 * Math.sin(Math.PI * t) : 0;
          const cx = r.x[i] + nx * roll;
          const cy = r.y[i] + ny * roll;
          left.push(cx + nx * half, cy + ny * half);
          right.push(cx - nx * half, cy - ny * half);
        }
        const color = p.colors[j % p.colors.length] ?? '#3847ff';
        if (p.fade) {
          const g = ctx.createLinearGradient(r.x[0], r.y[0], r.x[NODES - 1], r.y[NODES - 1]);
          g.addColorStop(0, color);
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
        } else ctx.fillStyle = color;
        if (twisted || p.shade > 0 || p.backColors.length) {
          const back = p.backColors[j % Math.max(1, p.backColors.length)];
          for (let i = 0; i < NODES - 1; i++) {
            const c = (faces[i] + faces[i + 1]) / 2;
            ctx.beginPath();
            ctx.moveTo(left[i * 2], left[i * 2 + 1]);
            ctx.lineTo(left[i * 2 + 2], left[i * 2 + 3]);
            ctx.lineTo(right[i * 2 + 2], right[i * 2 + 3]);
            ctx.lineTo(right[i * 2], right[i * 2 + 1]);
            ctx.closePath();
            if (c < 0 && back) {
              const keep: string | CanvasGradient | CanvasPattern = ctx.fillStyle;
              ctx.fillStyle = back;
              ctx.fill();
              ctx.fillStyle = keep;
            } else ctx.fill();
            if (p.shade > 0) {
              const keep: string | CanvasGradient | CanvasPattern = ctx.fillStyle;
              ctx.fillStyle = `rgba(0,0,0,${(Math.min(1, p.shade) * (1 - Math.abs(c)) * 0.55 + (c < 0 && !back ? Math.min(1, p.shade) * 0.25 : 0)).toFixed(3)})`;
              ctx.fill();
              ctx.fillStyle = keep;
            }
          }
        } else {
          ctx.beginPath();
          ctx.moveTo(left[0], left[1]);
          for (let i = 2; i < left.length; i += 2) ctx.lineTo(left[i], left[i + 1]);
          for (let i = right.length - 2; i >= 0; i -= 2) ctx.lineTo(right[i], right[i + 1]);
          ctx.closePath();
          ctx.fill();
        }
      });
      ctx.filter = 'none';
      return energy;
    };

    const step = (dt: number) => {
      const p = latest.current;
      const k = 60 + 520 * Math.min(1, Math.max(0, p.stiffness)) ** 1.4;
      const damping = 2 * (1 - 0.68 * Math.min(1, Math.max(0, p.bounce))) * Math.sqrt(k);
      const rate = NODES / (0.2 * Math.max(0.1, p.length));
      const mid = (count - 1) / 2;
      let moving = 0;
      const catchUp = p.headFollow > 0 ? 1 - Math.exp(-dt / p.headFollow) : 1;
      head.x += (aim.x - head.x) * catchUp;
      head.y += (aim.y - head.y) * catchUp;
      let hx = head.x;
      let hy = head.y;
      if (twirl >= 0) {
        const u = twirl / 0.7;
        const a = u * Math.PI * 2 * twirlSide;
        const radius = 46 * Math.sin(Math.PI * Math.min(1, u));
        hx += Math.sin(a) * radius;
        hy += (1 - Math.cos(a)) * radius * twirlSide;
        twirl += dt;
        if (twirl > 0.7) twirl = -1;
      }
      ribbons.forEach((r, j) => {
        const side = (j - mid) * p.spread * flow;
        const tx = hx - dir.y * side * 0.35;
        const ty = hy + dir.x * side * 0.35;
        r.vx += ((tx - r.x[0]) * k - r.vx * damping) * dt;
        r.vy += ((ty - r.y[0]) * k - r.vy * damping) * dt;
        r.x[0] += r.vx * dt;
        r.y[0] += r.vy * dt;
        moving += Math.abs(r.vx) + Math.abs(r.vy);
        const follow = 1 - Math.exp(-dt * rate * (1 - 0.12 * j));
        const gap = (side * 0.65) / (NODES - 1);
        for (let i = 1; i < NODES; i++) {
          r.x[i] += (r.x[i - 1] - dir.y * gap - r.x[i]) * follow;
          r.y[i] += (r.y[i - 1] + dir.x * gap - r.y[i]) * follow;
        }
      });
      flow += (Math.min(1, moving / (count * 260)) - flow) * (1 - Math.exp(-dt * 9));
      return moving;
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min((now - last) / 1000, 0.033);
      last = now;
      const p = latest.current;
      if (p.paused) return;
      clock += dt;
      spun += p.spin * dt;
      if (p.autoplay && !still && (!inside || clock - moveAt > p.idleDelay)) {
        const t = clock * 1.8 * Math.max(0.1, p.autoplaySpeed);
        const x = w * (0.5 + 0.34 * Math.sin(t));
        const y = h * (0.5 + 0.28 * Math.sin(t * 1.37 + 1));
        const d = Math.hypot(x - aim.x, y - aim.y);
        if (d > 0.5) {
          dir.x += ((x - aim.x) / d - dir.x) * 0.25;
          dir.y += ((y - aim.y) / d - dir.y) * 0.25;
        }
        if (!entered) {
          entered = true;
          place(x, y);
          head.x = x;
          head.y = y;
        }
        aim.x = x;
        aim.y = y;
      }
      let moving = 0;
      for (let s = 0; s < 2; s++) moving = step(dt / 2);
      const energy = draw();
      if (visible && (moving > 0.5 || energy > 2 || (p.autoplay && !still) || p.spin !== 0 || twirl >= 0)) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      if (!latest.current.interactive) return;
      const box = el.getBoundingClientRect();
      const k = scope === 'page' ? 1 : box.width / (el.offsetWidth || 1) || 1;
      const x = scope === 'page' ? event.clientX : (event.clientX - box.left) / k;
      const y = scope === 'page' ? event.clientY : (event.clientY - box.top) / k;
      const within = x >= 0 && y >= 0 && x <= w && y <= h;
      if (!within) {
        inside = false;
        return;
      }
      if (!inside) {
        inside = true;
        if (entered) place(x, y);
        entered = true;
      } else {
        const dx = x - aim.x;
        const dy = y - aim.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.5) {
          dir.x += (dx / d - dir.x) * 0.25;
          dir.y += (dy / d - dir.y) * 0.25;
        }
      }
      aim.x = x;
      aim.y = y;
      moveAt = clock;
      if (still) return;
      wake();
    };
    const onDown = (event: PointerEvent) => {
      onMove(event);
      if (latest.current.flick && latest.current.interactive && !still) api.current.flick();
    };
    const onLeave = () => (inside = false);

    api.current = {
      flick: () => {
        twirl = 0;
        twirlSide = -twirlSide;
        wake();
      },
      reset: () => {
        place(aim.x, aim.y);
        head.x = aim.x;
        head.y = aim.y;
        wake();
      },
      wake,
    };
    resize();
    if (autoplay && !still) wake();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    io.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('resize', resize);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('resize', resize);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      api.current.wake = () => {};
    };
  }, [scope, count, maxDpr, autoplay]);

  return (
    <>
      {children}
      <canvas
        ref={canvas}
        aria-hidden
        data-slot="silk-trail"
        className={cn('pointer-events-none absolute inset-0 z-10 block size-full', className)}
        style={{ background: backgroundColor, ...style, ...(scope === 'page' ? { position: 'fixed', zIndex: 50 } : null) }}
      />
    </>
  );
}
