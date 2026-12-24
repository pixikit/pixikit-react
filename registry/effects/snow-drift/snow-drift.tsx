'use client';

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/utils';
import { clamp, createLoop, fitCanvas, lerp, reducedMotion, rgba, toRgb, trackPointer, watchVisible } from '@/lib/pixikit/pointer-field';

export type SnowDriftHandle = {
  /** Removes the snow lying around and every snowball. */
  clear: () => void;
};

export type SnowDriftProps = {
  /** CSS selector of the elements inside that catch snow on their top edge. */
  ledges?: string;
  /** Snow also gathers along the bottom edge. */
  ground?: boolean;
  /** How many flakes fall. */
  density?: number;
  /** Size of a flake, in pixels. */
  size?: number;
  /** How fast flakes fall. */
  speed?: number;
  /** Sideways push, negative to the left. */
  wind?: number;
  /** How much flakes sway on the way down. */
  sway?: number;
  /** Deepest the snow gets, in pixels. */
  depth?: number;
  /** How fast the snow piles up. */
  buildUp?: number;
  /** Share of the full depth already lying there at the start, 0 to 1. */
  startDepth?: number;
  /** Snow pushed along by the pointer rolls into a snowball you can grab, drag and throw. */
  snowball?: boolean;
  /** Largest radius of a snowball, in pixels. */
  snowballSize?: number;
  /** Balls stack on each other, and every three make a snowman. */
  snowman?: boolean;
  /** Clumps thrown up when the pointer ploughs the snow. */
  spray?: number;
  /** Colour of the falling flakes. */
  flakeColor?: string;
  /** Colour of the lying snow. */
  snowColor?: string;
  /** Colour of the shaded patches in the snow. */
  shadeColor?: string;
  /** How speckled the shaded patches are, 0 to 1. */
  grain?: number;
  /** Lets the pointer and touch plough the snow. */
  interactive?: boolean;
  /** Stops the snowfall and removes the snow. */
  disabled?: boolean;
  ref?: Ref<SnowDriftHandle>;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'relative isolate overflow-hidden data-[grab=over]:cursor-grab data-[grab=held]:cursor-grabbing data-[grab=over]:[&_*]:cursor-grab! data-[grab=held]:[&_*]:cursor-grabbing!',
  canvas: 'pointer-events-none absolute inset-0 z-10 block size-full',
};

type Flake = { x: number; y: number; fall: number; size: number; phase: number; turn: number; sprite: number; age: number };
type Clump = { x: number; y: number; vx: number; vy: number; r: number; age: number };
type Ledge = { el: Element | null; x: number; y: number; w: number; radius: number; max: number; seed: number; h: Float32Array };
type Ball = { x: number; y: number; fromX: number; vx: number; vy: number; area: number; turn: number; seed: number; on: Ledge | null; under: Ball | null; free: number; dress: number };

const STEP = 3;
const TILE_W = 640;
const TILE_H = 96;
const SPRITES = 6;
const MAX_BALLS = 24;
const MAX_CLUMPS = 160;
const PACKING = 0.2;
const COAL = '#2A2D36';
const CARROT = '#F07A2B';
const TWIG = '#8A6244';
const PARK = 180;
const TAU = Math.PI * 2;

const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const radiusOf = (b: Ball) => Math.sqrt(b.area / Math.PI);
const rootOf = (b: Ball): Ball => (b.under ? rootOf(b.under) : b);
const pop = (age: number, delay: number) => {
  const t = clamp((age - delay) / 0.35) - 1;
  return Math.max(0, 1 + 2.7 * t ** 3 + 1.7 * t ** 2);
};

/** Falling snow that piles up on the elements inside it, and rolls into snowballs under the pointer. */
export function SnowDrift({
  ledges = '[data-ledge]',
  ground = true,
  density = 1,
  size = 4,
  speed = 1,
  wind = 0.2,
  sway = 1,
  depth = 28,
  buildUp = 1,
  startDepth = 0,
  snowball = true,
  snowballSize = 44,
  snowman = true,
  spray = 1,
  flakeColor = '#A9C4EA',
  snowColor = '#FFFFFF',
  shadeColor = '#D9E6F9',
  grain = 0.6,
  interactive = true,
  disabled = false,
  ref,
  children,
  className,
  style,
}: SnowDriftProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ ledges, ground, density, size, speed, wind, sway, depth, buildUp, startDepth, snowball, snowballSize, snowman, spray, flakeColor, snowColor, shadeColor, grain, interactive, disabled });
  const api = useRef({ clear: () => {}, wake: () => {} });
  useEffect(() => {
    latest.current = { ledges, ground, density, size, speed, wind, sway, depth, buildUp, startDepth, snowball, snowballSize, snowman, spray, flakeColor, snowColor, shadeColor, grain, interactive, disabled };
    api.current.wake();
  });
  useImperativeHandle(ref, () => ({ clear: () => api.current.clear() }));

  useEffect(() => {
    const host = root.current;
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!host || !el || !ctx) return;
    const still = reducedMotion();
    let w = 1;
    let h = 1;
    let dpr = 1;
    let clock = 0;
    let scanned = -1;
    let scannedFor = '';
    let piles: Ledge[] = [];
    let flakes: Flake[] = [];
    let clumps: Clump[] = [];
    let balls: Ball[] = [];
    let loose = 0;
    let sprayOwed = 0;
    let paintKey = '';
    let sprites: HTMLCanvasElement[] = [];
    let texture: CanvasPattern | null = null;
    let snow = '';
    let clumpFill = '';
    let edge = '';
    let shadeSoft = '';
    let shadeNone = '';
    let last: { x: number; y: number; t: number } | null = null;
    let pushed: { ball: Ball; t: number; inside: boolean } | null = null;
    let held: { ball: Ball; dx: number; dy: number; x: number; y: number } | null = null;
    let swallowClick = false;

    const paint = () => {
      const p = latest.current;
      const key = [p.flakeColor, p.snowColor, p.shadeColor, p.grain, dpr].join('|');
      if (key === paintKey) return;
      paintKey = key;
      const flake = toRgb(p.flakeColor, host);
      const shade = toRgb(p.shadeColor, host);
      snow = rgba(toRgb(p.snowColor, host));
      clumpFill = rgba([(flake[0] + shade[0]) / 2, (flake[1] + shade[1]) / 2, (flake[2] + shade[2]) / 2, 1]);
      edge = rgba(shade, 0.9);
      shadeSoft = rgba(shade, 0.95);
      shadeNone = rgba(shade, 0);
      sprites = Array.from({ length: SPRITES }, (_, i) => {
        const c = document.createElement('canvas');
        c.width = c.height = 32;
        const g = c.getContext('2d');
        if (!g) return c;
        g.fillStyle = rgba(flake);
        g.translate(16, 16);
        g.beginPath();
        g.ellipse(-2, 0, 10 + (i % 3), 6 + (i % 2) * 2, 0.4 * i, 0, TAU);
        g.fill();
        g.beginPath();
        g.ellipse(4, 3 - i, 6, 5 + (i % 3), 0.9 * i, 0, TAU);
        g.fill();
        return c;
      });
      const tile = document.createElement('canvas');
      tile.width = Math.round(TILE_W * dpr);
      tile.height = Math.round(TILE_H * dpr);
      const g = tile.getContext('2d');
      if (!g) return;
      const img = g.createImageData(tile.width, tile.height);
      for (let y = 0; y < tile.height; y++) {
        const v = (y / tile.height) * TAU;
        for (let x = 0; x < tile.width; x++) {
          const u = (x / tile.width) * TAU;
          const n = 0.5 + 0.24 * Math.sin(3 * u + 0.8 * Math.sin(v)) + 0.18 * Math.sin(5 * u + v + 1.7) + 0.12 * Math.sin(11 * u - v + 0.6);
          const patch = 0.85 * smooth(0.36, 1.05, n);
          const a = clamp(patch + (Math.random() - 0.5) * p.grain * 5 * patch * (1.15 - patch));
          const i = (y * tile.width + x) * 4;
          img.data[i] = shade[0];
          img.data[i + 1] = shade[1];
          img.data[i + 2] = shade[2];
          img.data[i + 3] = a * shade[3] * 255;
        }
      }
      g.putImageData(img, 0, 0);
      texture = ctx.createPattern(tile, 'repeat');
      texture?.setTransform(new DOMMatrix().scale(1 / dpr));
    };

    const restDepth = (s: Ledge, i: number) => {
      const x = i * STEP;
      return s.max * (0.84 + 0.09 * Math.sin(x * 0.019 + s.seed) + 0.07 * Math.sin(x * 0.047 + s.seed * 2.3));
    };
    const taper = (s: Ledge, x: number) => {
      if (!s.el) return 1;
      const near = clamp(Math.min(x, s.w - x) / Math.min(Math.max(s.radius, 16), s.w / 2));
      return Math.sqrt(1 - (1 - near) ** 2);
    };
    const drop = (s: Ledge, x: number) => {
      const d = Math.min(x, s.w - x);
      if (!s.el || d >= s.radius) return 0;
      return Math.min(s.radius * 0.35, s.radius - Math.sqrt(Math.max(0, s.radius ** 2 - (s.radius - d) ** 2)));
    };
    const snowAt = (s: Ledge, x: number) => s.h[Math.round(clamp((x - s.x) / STEP, 0, s.h.length - 1))] * taper(s, x - s.x);

    const place = (s: Ledge, x: number, y: number, width: number) => {
      s.x = x;
      s.y = y;
      const n = Math.max(2, Math.round(width / STEP) + 1);
      s.w = width;
      if (n === s.h.length) return;
      const old = s.h;
      const next = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const at = (i / (n - 1)) * (old.length - 1);
        const j = Math.floor(at);
        next[i] = lerp(old[j], old[Math.min(old.length - 1, j + 1)], at - j);
      }
      s.h = next;
    };
    const lay = (el: Element | null, x: number, y: number, width: number, radius: number, max: number): Ledge => {
      const s: Ledge = { el, x, y, w: width, radius, max, seed: Math.random() * 20, h: new Float32Array(Math.max(2, Math.round(width / STEP) + 1)) };
      const share = still ? 1 : clamp(latest.current.startDepth);
      for (let i = 0; i < s.h.length; i++) s.h[i] = restDepth(s, i) * share;
      return s;
    };

    const scan = () => {
      const p = latest.current;
      const box = el.getBoundingClientRect();
      const k = box.width / (el.offsetWidth || 1) || 1;
      if (clock - scanned > 0.5 || scanned < 0 || scannedFor !== p.ledges) {
        scanned = clock;
        scannedFor = p.ledges;
        const found = Array.from(host.querySelectorAll(p.ledges));
        const kept = piles.filter((s) => (s.el ? found.includes(s.el) : p.ground));
        for (const item of found) {
          if (kept.some((s) => s.el === item)) continue;
          const r = item.getBoundingClientRect();
          if (r.width < 8) continue;
          const radius = parseFloat(getComputedStyle(item).borderTopLeftRadius) || 0;
          kept.push(lay(item, (r.left - box.left) / k, (r.top - box.top) / k, r.width / k, Math.min(radius, r.height / k / 2), Math.min(p.depth, (r.height / k) * 0.5)));
        }
        if (p.ground && !kept.some((s) => !s.el)) kept.push(lay(null, 0, h, w, 0, p.depth));
        piles = kept;
        for (const b of balls) if (b.on && !piles.includes(b.on)) b.on = null;
      }
      for (const s of piles) {
        if (!s.el) {
          s.max = p.depth;
          place(s, 0, h, w);
          continue;
        }
        const r = s.el.getBoundingClientRect();
        s.max = Math.min(p.depth, (r.height / k) * 0.5);
        place(s, (r.left - box.left) / k, (r.top - box.top) / k, r.width / k);
      }
    };

    const newFlake = (anywhere: boolean): Flake => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      fall: 0.65 + Math.random() * 0.7,
      size: 0.6 + Math.random() * 0.75,
      phase: Math.random() * TAU,
      turn: (Math.random() - 0.5) * 2,
      sprite: Math.floor(Math.random() * SPRITES),
      age: 0,
    });

    const toss = (x: number, y: number, push: number, power: number) => {
      if (clumps.length >= MAX_CLUMPS) clumps.shift();
      clumps.push({ x, y, vx: push + (Math.random() - 0.5) * 160 * power, vy: -(50 + Math.random() * 170) * power, r: 1 + Math.random() ** 2 * 3.6, age: 0 });
    };

    const heap = (s: Ledge, x: number, area: number, width: number) => {
      const reach = Math.max(1, Math.round(width / STEP));
      const mid = Math.round((x - s.x) / STEP);
      let total = 0;
      for (let i = -reach; i <= reach; i++) total += 1 + Math.cos((i / reach) * Math.PI);
      for (let i = -reach; i <= reach; i++) {
        const j = mid + i;
        if (j < 0 || j >= s.h.length) continue;
        s.h[j] = Math.min(s.max * 1.7, s.h[j] + ((1 + Math.cos((i / reach) * Math.PI)) / total) * (area / STEP));
      }
    };

    /** Takes a share of the snow between two points and returns its area. */
    const scoop = (s: Ledge, from: number, to: number, pad: number, share: number) => {
      const a = Math.max(0, Math.floor((Math.min(from, to) - pad - s.x) / STEP));
      const b = Math.min(s.h.length - 1, Math.ceil((Math.max(from, to) + pad - s.x) / STEP));
      let area = 0;
      for (let i = a; i <= b; i++) {
        const take = s.h[i] * share;
        s.h[i] -= take;
        area += take * STEP;
      }
      return area;
    };

    const grow = (b: Ball, area: number) => {
      b.area = Math.min(Math.PI * latest.current.snowballSize ** 2, b.area + area * PACKING);
    };

    const riderOf = (b: Ball) => balls.find((other) => other.under === b);
    const stackFrom = (b: Ball): Ball[] => {
      const rider = riderOf(b);
      return rider ? [b, ...stackFrom(rider)] : [b];
    };
    const remove = (b: Ball) => {
      const rider = riderOf(b);
      if (rider) rider.under = null;
      balls = balls.filter((other) => other !== b);
    };

    const canStack = (b: Ball, t: Ball) => {
      const root = rootOf(t);
      return latest.current.snowman && root !== b && !!root.on && !riderOf(t);
    };
    const stack = (b: Ball, t: Ball) => {
      b.under = t;
      b.on = null;
      b.vx = b.vy = 0;
      for (let i = 0; i < 5; i++) toss(b.x + (Math.random() - 0.5) * radiusOf(b), (b.y + t.y) / 2, 0, 0.5);
    };
    const knock = (b: Ball, t: Ball) => {
      for (const part of stackFrom(t)) {
        part.under = null;
        part.free = 0.7;
        part.vx = b.vx * 0.45 + (Math.random() - 0.5) * 120;
        if (part.on) continue;
        part.vy = -120 - Math.random() * 160;
      }
      shatter(b, null);
    };

    const shatter = (b: Ball, s: Ledge | null) => {
      if (held?.ball === b) held = null;
      const r = radiusOf(b);
      const n = Math.round((8 + r * 0.8) * Math.max(0.4, latest.current.spray));
      for (let i = 0; i < n; i++) toss(b.x + (Math.random() - 0.5) * r * 1.6, b.y + Math.random() * r * 0.6, b.vx * 0.4, 1.1);
      if (s) heap(s, b.x, b.area * 0.7, r * 2.2);
      remove(b);
    };

    const plough = (x0: number, x1: number, y: number, vx: number, now: number) => {
      const p = latest.current;
      const dir = Math.sign(x1 - x0);
      if (!dir) return;
      for (const b of balls) {
        const r = radiusOf(b);
        if (!b.on || riderOf(b) || y > b.on.y + 12 || (b.x - x0) * dir < -r - 2) continue;
        const push = pushed?.ball === b && now - pushed.t < PARK ? pushed : null;
        const highest = push ? b.on.y - Math.max(r * 2, b.on.max * 1.2) - 14 : Math.min(b.y - r * 0.2, b.on.y - snowAt(b.on, x1) - 14);
        if (y < highest) continue;
        // A parked ball lets the pointer onto it and only comes along once the pointer passes its middle.
        const inside = push ? push.inside : true;
        const lead = inside ? -r * 0.35 : Math.max(r * 0.6, Math.sqrt(Math.max(0, r * r - (y - b.y) ** 2)) - 3);
        if ((x1 + dir * lead - b.x) * dir <= 0) continue;
        b.x = x1 + dir * lead;
        b.vx = 0;
        pushed = { ball: b, t: now, inside };
      }
      for (const s of piles) {
        if (Math.max(x0, x1) < s.x - 4 || Math.min(x0, x1) > s.x + s.w + 4) continue;
        const top = s.y - snowAt(s, x1);
        if (y < top - 14 || y > s.y + 12) continue;
        const area = scoop(s, x0, x1, 5, 0.92);
        if (area < 1) continue;
        heap(s, x1 + dir * 16, area * 0.12, 12);
        sprayOwed += (area / 110) * p.spray;
        while (sprayOwed >= 1) {
          sprayOwed--;
          toss(lerp(x0, x1, Math.random()), s.y - Math.random() * s.max, clamp(vx, -400, 400) * 0.25, 0.8);
        }
        if (!p.snowball) continue;
        const mine = balls.find((b) => b.on === s && !riderOf(b) && Math.abs(b.x - x1) < radiusOf(b) + 26);
        if (mine) grow(mine, area);
        else {
          loose += area;
          if (loose > 260) {
            if (balls.length >= MAX_BALLS) {
              const spare = balls.find((b) => !b.under && !riderOf(b));
              if (!spare) continue;
              shatter(spare, spare.on);
            }
            const ball: Ball = { x: x1 + dir * 9, y: 0, fromX: x1 + dir * 9, vx: 0, vy: 0, area: 30, turn: 0, seed: Math.random() * 9, on: s, under: null, free: 0, dress: 0 };
            grow(ball, loose);
            ball.y = s.y - radiusOf(ball);
            balls.push(ball);
            pushed = { ball, t: now, inside: false };
            loose = 0;
          }
        }
      }
    };

    const ballAt = (x: number, y: number, slack: number) => {
      let best: Ball | undefined;
      let near = slack;
      for (const b of balls) {
        const gap = Math.hypot(x - b.x, y - b.y) - radiusOf(b);
        if (gap >= near) continue;
        near = gap;
        best = b;
      }
      return best;
    };

    const carry = (dt: number) => {
      if (!held || !dt) return;
      const b = held.ball;
      const r = radiusOf(b);
      const follow = 1 - Math.exp(-dt * 32);
      const x = lerp(b.x, clamp(held.x + held.dx, r, w - r), follow);
      const y = lerp(b.y, clamp(held.y + held.dy, r, h - r * 0.8), follow);
      b.vx = lerp(b.vx, (x - b.x) / dt, 0.35);
      b.vy = lerp(b.vy, (y - b.y) / dt, 0.35);
      b.turn += (x - b.x) / r / 3;
      b.x = b.fromX = x;
      b.y = y;
    };
    const release = () => {
      if (!held) return;
      const b = held.ball;
      b.vx = clamp(b.vx, -1800, 1800);
      b.vy = clamp(b.vy, -1500, 1500);
      held = null;
      if (Math.hypot(b.vx, b.vy) > 650) {
        b.free = 0.15;
        return;
      }
      const r = radiusOf(b);
      const seat = balls.find((t) => {
        const q = radiusOf(t);
        return t !== b && canStack(b, t) && b.y < t.y && Math.abs(b.x - t.x) < (r + q) * 0.5 && Math.hypot(b.x - t.x, b.y - t.y) < (r + q) * 1.25;
      });
      if (seat) stack(b, seat);
    };

    const bounce = (b: Ball) => {
      const r = radiusOf(b);
      const x = clamp(b.x, r, Math.max(r, w - r));
      if (x === b.x) return;
      b.x = x;
      b.vx *= -0.4;
    };
    const rollBall = (b: Ball, dt: number) => {
      const s = b.on;
      const before = radiusOf(b);
      if (s) {
        b.x += b.vx * dt;
        bounce(b);
        b.vx *= Math.exp(-dt * (2.4 + snowAt(s, b.x) * 0.05));
        if (Math.abs(b.vx) < 2) b.vx = 0;
        const moved = b.x - b.fromX;
        if (Math.abs(moved) > 0.05) {
          grow(b, scoop(s, b.fromX, b.x, before * 0.4, clamp(Math.abs(moved) / (before * 0.8), 0, 0.9)));
          b.turn += moved / before;
        }
        b.fromX = b.x;
        const r = radiusOf(b);
        b.y = lerp(b.y, s.y - snowAt(s, b.x) * 0.4 - r + 1, 1 - Math.exp(-dt * 16));
        const off = !!s.el && (b.x < s.x || b.x > s.x + s.w);
        if (off) {
          b.on = null;
          b.vx = clamp(b.vx || moved / Math.max(dt, 0.008), -260, 260) || (b.x < s.x ? -40 : 40);
          b.vy = 0;
        }
        return;
      }
      const was = b.y + before;
      b.free = Math.max(0, b.free - dt);
      b.vy += 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      bounce(b);
      b.turn += (b.vx * dt) / before;
      b.fromX = b.x;
      for (const t of b.free ? [] : balls) {
        const q = radiusOf(t);
        if (t === b || !rootOf(t).on || Math.hypot(b.x - t.x, b.y - t.y) > (before + q) * 0.9) continue;
        if (latest.current.snowman && Math.hypot(b.vx, b.vy) > 760) knock(b, t);
        else if (b.vy > 0 && b.y < t.y - q * 0.35 && Math.abs(b.x - t.x) < q * 0.8 && canStack(b, t)) stack(b, t);
        else continue;
        return;
      }
      for (const t of piles) {
        if (b.x < t.x || b.x > t.x + t.w) continue;
        const line = t.y - snowAt(t, b.x) * 0.4;
        if ((t.el && was > line + 2) || b.y + before < line) continue;
        if (b.vy > 560) shatter(b, t);
        else {
          b.on = t;
          b.y = line - before;
          b.vy = 0;
        }
        return;
      }
      if (b.y - before > h) remove(b);
    };

    const ride = (b: Ball, dt: number) => {
      const rider = riderOf(b);
      if (!rider) return;
      const ease = 1 - Math.exp(-dt * 24);
      rider.x = lerp(rider.x, b.x, ease);
      rider.y = lerp(rider.y, b.y - (radiusOf(b) + radiusOf(rider)) * 0.82, ease);
      rider.fromX = rider.x;
      rider.vx = b.vx;
      rider.vy = b.vy;
      ride(rider, dt);
    };
    const dressUp = (b: Ball, dt: number) => {
      const parts = stackFrom(b);
      for (let i = 0; i < parts.length; i++) {
        const [base, body, head] = parts.slice(i, i + 3);
        // A finished snowman keeps its three balls when more are added above or below it.
        if (!head || body.dress || head.dress || !latest.current.snowman) {
          base.dress = 0;
          continue;
        }
        if (!base.dress) for (let n = 0; n < 16; n++) toss(body.x + (Math.random() - 0.5) * 60, head.y + Math.random() * 50, 0, 1);
        base.dress += dt;
        body.dress = head.dress = 0;
        i += 2;
      }
    };

    const settle = (s: Ledge, dt: number) => {
      const rate = 1 - Math.exp((-dt * latest.current.buildUp) / 20);
      const n = s.h.length;
      for (let i = 0; i < n; i++) {
        const gap = restDepth(s, i) - s.h[i];
        s.h[i] += gap > 0 ? gap * rate : gap * dt * 0.05;
      }
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 1; i < n; i++) {
          const over = Math.abs(s.h[i] - s.h[i - 1]) - STEP * 0.75;
          if (over <= 0) continue;
          const move = Math.sign(s.h[i] - s.h[i - 1]) * over * 0.3;
          s.h[i] -= move;
          s.h[i - 1] += move;
        }
      }
    };

    const drawPile = (s: Ledge) => {
      const n = s.h.length;
      const gap = s.w / (n - 1);
      ctx.save();
      ctx.translate(s.x, s.y);
      const top = (i: number) => drop(s, i * gap) - s.h[i] * taper(s, i * gap);
      const contour = () => {
        ctx.moveTo(0, top(0));
        for (let i = 1; i < n; i++) {
          const x = i * gap;
          const y = top(i);
          const px = x - gap;
          const py = top(i - 1);
          ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
        }
        ctx.lineTo(s.w, top(n - 1));
      };
      ctx.beginPath();
      contour();
      for (let i = n - 1; i >= 0; i--) {
        const x = i * gap;
        const lip = s.el ? Math.min(s.h[i] * 0.22, 5) * (0.55 + 0.45 * Math.sin(x * 0.024 + s.seed)) : 2;
        ctx.lineTo(x, drop(s, x) + lip);
      }
      ctx.closePath();
      ctx.fillStyle = snow;
      ctx.fill();
      if (texture) {
        ctx.fillStyle = texture;
        ctx.fill();
      }
      ctx.beginPath();
      contour();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    };

    const drawBall = (b: Ball) => {
      const r = radiusOf(b);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.beginPath();
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU;
        const q = r * (1 + 0.022 * Math.sin(3 * (a - b.turn) + b.seed) + 0.014 * Math.sin(7 * (a - b.turn)));
        ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      ctx.closePath();
      ctx.fillStyle = snow;
      ctx.fill();
      ctx.save();
      ctx.clip();
      const light = ctx.createRadialGradient(-r * 0.4, -r * 0.4, r * 0.75, -r * 0.2, -r * 0.2, r * 1.35);
      light.addColorStop(0, shadeNone);
      light.addColorStop(1, shadeSoft);
      ctx.fillStyle = light;
      ctx.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
      if (texture) {
        ctx.rotate(b.turn);
        ctx.globalAlpha = 0.55;
        ctx.translate(b.seed * 40, 0);
        ctx.fillStyle = texture;
        ctx.fillRect(-r * 1.1 - b.seed * 40, -r * 1.1, r * 2.2, r * 2.2);
      }
      ctx.restore();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    };

    const drawOutfit = (body: Ball, head: Ball, age: number) => {
      const dot = (x: number, y: number, r: number) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      };
      const r = radiusOf(head);
      ctx.save();
      ctx.translate(head.x, head.y);
      ctx.fillStyle = COAL;
      dot(-r * 0.32, -r * 0.2, r * 0.11 * pop(age, 0.25));
      dot(r * 0.32, -r * 0.2, r * 0.11 * pop(age, 0.4));
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (0.78 - i * 0.14);
        dot(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.06 * pop(age, 1 + i * 0.07));
      }
      const nose = pop(age, 0.7);
      if (nose) {
        ctx.fillStyle = CARROT;
        ctx.strokeStyle = CARROT;
        ctx.lineJoin = 'round';
        ctx.lineWidth = r * 0.08;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.08);
        ctx.lineTo(r * 0.8 * nose, r * 0.1);
        ctx.lineTo(0, r * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      const q = radiusOf(body);
      ctx.save();
      ctx.translate(body.x, body.y);
      ctx.fillStyle = COAL;
      for (let i = 0; i < 3; i++) dot(0, q * (-0.28 + i * 0.38), q * 0.085 * pop(age, 1.45 + i * 0.12));
      ctx.strokeStyle = TWIG;
      ctx.lineCap = 'round';
      const wave = Math.sin(clock * 9) * 0.35 * Math.exp(-Math.max(0, age - 2.2) * 0.9) + Math.sin(clock * 1.6) * 0.04;
      for (const side of [-1, 1]) {
        const long = q * 1.15 * pop(age, side < 0 ? 1.9 : 2.05);
        if (!long) continue;
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(q * 0.84, -q * 0.2);
        ctx.rotate(-0.55 + (side > 0 ? wave : wave * 0.15));
        ctx.lineWidth = Math.max(1.5, q * 0.1);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(long * 0.5, long * 0.08, long, 0);
        ctx.stroke();
        ctx.lineWidth = Math.max(1.2, q * 0.065);
        ctx.beginPath();
        ctx.moveTo(long * 0.62, long * 0.03);
        ctx.lineTo(long * 0.86, -long * 0.24);
        ctx.moveTo(long * 0.7, long * 0.03);
        ctx.lineTo(long * 0.94, long * 0.22);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    };

    const loop = createLoop((dt) => {
      const p = latest.current;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      if (p.disabled) {
        piles = [];
        flakes = [];
        clumps = [];
        balls = [];
        held = null;
        delete host.dataset.grab;
        scanned = -1;
        return false;
      }
      clock += dt;
      paint();
      scan();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const want = Math.round(Math.min(900, ((w * h) / 7000) * p.density));
      if (flakes.length > want) flakes.length = want;
      while (flakes.length < want) flakes.push(newFlake(true));
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!still) {
          const was = f.y;
          f.age += dt;
          f.y += 46 * p.speed * f.fall * dt;
          f.x += (p.wind * 60 * f.fall + Math.sin(clock * 0.9 + f.phase) * 14 * p.sway) * dt;
          if (f.x < -10) f.x += w + 20;
          else if (f.x > w + 10) f.x -= w + 20;
          let landed = f.y > h + 10;
          for (const s of piles) {
            if (f.x < s.x || f.x > s.x + s.w) continue;
            const line = s.y - snowAt(s, f.x);
            if (was <= line + 1 && f.y >= line) landed = true;
          }
          if (landed) {
            flakes[i] = newFlake(false);
            continue;
          }
        }
        const fadeOut = p.ground ? 1 : 1 - smooth(h * 0.78, h, f.y);
        const alpha = smooth(-8, 36, f.y) * fadeOut * (still ? 1 : clamp(f.age * 1.5));
        if (alpha <= 0.01) continue;
        const d = p.size * f.size * 1.5;
        const a = f.phase + (still ? 0 : clock * f.turn);
        const cos = Math.cos(a) * dpr;
        const sin = Math.sin(a) * dpr;
        ctx.globalAlpha = alpha;
        ctx.setTransform(cos, sin, -sin, cos, f.x * dpr, f.y * dpr);
        ctx.drawImage(sprites[f.sprite], -d / 2, -d / 2, d, d);
      }
      ctx.globalAlpha = 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!still) {
        for (const s of piles) settle(s, dt);
        carry(dt);
        for (const b of [...balls]) if (held?.ball !== b && !b.under) rollBall(b, dt);
        for (const b of balls) {
          if (b.under) continue;
          ride(b, dt);
          dressUp(b, dt);
        }
        const grab = held ? 'held' : p.interactive && last && ballAt(last.x, last.y, 8) ? 'over' : undefined;
        if (host.dataset.grab !== grab) {
          if (grab) host.dataset.grab = grab;
          else delete host.dataset.grab;
        }
        for (let i = 0; i < balls.length; i++) {
          for (let j = balls.length - 1; j > i; j--) {
            const a = balls[i];
            const b = balls[j];
            const reach = radiusOf(a) + radiusOf(b);
            if (!a.on || a.on !== b.on || Math.abs(a.x - b.x) > reach * 0.8) continue;
            const fixed = riderOf(a) ? a : riderOf(b) ? b : null;
            if (fixed) {
              const other = fixed === a ? b : a;
              if (riderOf(other)) continue;
              other.x = fixed.x + (other.x < fixed.x ? -1 : 1) * reach * 0.8;
              other.vx = 0;
              continue;
            }
            a.area = Math.min(Math.PI * p.snowballSize ** 2, a.area + b.area);
            a.vx = Math.abs(a.vx) > Math.abs(b.vx) ? a.vx : b.vx;
            balls.splice(j, 1);
          }
        }
      }
      for (const s of piles) drawPile(s);
      for (const b of balls) {
        if (b.under) continue;
        const parts = stackFrom(b);
        parts.forEach(drawBall);
        parts.forEach((part, i) => part.dress && drawOutfit(parts[i + 1], parts[i + 2], part.dress));
      }

      ctx.fillStyle = clumpFill;
      clumps = clumps.filter((c) => {
        c.age += dt;
        c.vy += 620 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        const under = c.vy > 0 && piles.some((s) => c.x >= s.x && c.x <= s.x + s.w && c.y >= s.y - snowAt(s, c.x) && c.y - c.vy * dt <= s.y + 1);
        if (under || c.age > 1.6 || c.y > h + 10) return false;
        ctx.globalAlpha = 1 - smooth(1, 1.6, c.age);
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.r, c.r * 0.85, c.vx, 0, TAU);
        ctx.fill();
        return true;
      });
      ctx.globalAlpha = 1;
      return !still;
    });

    api.current = {
      clear: () => {
        for (const s of piles) s.h.fill(0);
        held = null;
        balls = [];
        clumps = [];
        loop.wake();
      },
      wake: () => loop.wake(),
    };

    const fit = () => {
      ({ w, h, dpr } = fitCanvas(el, 'container', 2));
      if (still) flakes = [];
    };
    fit();
    const ro = new ResizeObserver(() => {
      fit();
      loop.wake();
    });
    ro.observe(el);
    const themeWatch = new MutationObserver(() => {
      paintKey = '';
      loop.wake();
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    const unwatch = watchVisible(el, 'container', (v) => loop.setVisible(v));
    const stop = trackPointer(el, 'container', {
      enter: (q) => {
        last = { x: q.x, y: q.y, t: performance.now() };
      },
      move: (q) => {
        const p = latest.current;
        const now = performance.now();
        const from = last ?? { x: q.x, y: q.y, t: now };
        last = { x: q.x, y: q.y, t: now };
        if (still || !p.interactive || p.disabled) return;
        if (held) return;
        plough(from.x, q.x, q.y, (q.x - from.x) / Math.max(0.008, (now - from.t) / 1000), now);
      },
      up: release,
      leave: () => {
        last = null;
      },
    });
    const point = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const k = box.width / (el.offsetWidth || 1) || 1;
      return { x: (e.clientX - box.left) / k, y: (e.clientY - box.top) / k };
    };
    const onDown = (e: PointerEvent) => {
      const p = latest.current;
      swallowClick = false;
      if (still || !p.interactive || p.disabled || e.button !== 0) return;
      const { x, y } = point(e);
      const b = ballAt(x, y, e.pointerType === 'touch' ? 18 : 10);
      if (!b) return;
      held = { ball: b, dx: b.x - x, dy: b.y - y, x, y };
      b.on = null;
      b.under = null;
      b.vx = b.vy = 0;
      swallowClick = true;
      host.setPointerCapture(e.pointerId);
    };
    // The ball stays in hand while the pointer is outside the area.
    const onDrag = (e: PointerEvent) => {
      if (held) Object.assign(held, point(e));
    };
    const keepHold = (e: Event) => {
      if (held && e.cancelable) e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
    };
    host.addEventListener('pointerdown', onDown, { capture: true });
    host.addEventListener('pointermove', onDrag);
    host.addEventListener('pointercancel', release);
    host.addEventListener('mousedown', keepHold, { capture: true });
    host.addEventListener('touchstart', keepHold, { capture: true, passive: false });
    host.addEventListener('click', onClick, { capture: true });
    loop.wake();
    return () => {
      loop.stop();
      ro.disconnect();
      themeWatch.disconnect();
      unwatch();
      stop();
      host.removeEventListener('pointerdown', onDown, { capture: true });
      host.removeEventListener('pointermove', onDrag);
      host.removeEventListener('pointercancel', release);
      host.removeEventListener('mousedown', keepHold, { capture: true });
      host.removeEventListener('touchstart', keepHold, { capture: true });
      host.removeEventListener('click', onClick, { capture: true });
    };
  }, []);

  return (
    <div ref={root} data-slot="snow-drift" className={cn(S.root, className)} style={style}>
      {children}
      <canvas ref={canvas} aria-hidden className={S.canvas} />
    </div>
  );
}
