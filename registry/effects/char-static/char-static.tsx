'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type CharStaticProps = {
  /** Up to 8 colours that glitching letters light up in. Light mode darkens pale ones. */
  glitchColors?: string[];
  /** The colour of the letters at rest. */
  baseColor?: string;
  /** The characters to draw. Repeat one to make it appear more often. */
  characters?: string;
  /** The CSS font family for the letters. */
  fontFamily?: string;
  /** The size of the letters, in pixels. */
  fontSize?: number;
  /** The room around each letter relative to the font size. 0 packs them like lines of text. */
  spacing?: number;
  /** The share of the grid that shows a letter at rest, 0 to 1. Empty cells still flicker when they glitch. */
  density?: number;
  /** The opacity of the letters at rest, 0 to 1. */
  baseOpacity?: number;
  /** How often letters glitch, 0 (never) to 1 (constantly). */
  glitchAmount?: number;
  /** The tempo of the scrambling and glitches. 0 freezes the letters. */
  speed?: number;
  /** The strength of the soft waves of light that drift across the letters, 0 to 1. */
  flow?: number;
  /** Fades glitching letters in and out. When off they flicker on and off instantly. */
  smooth?: boolean;
  /** Lights up and scrambles the letters near the pointer, leaving a trail of glitches as it moves. */
  interactive?: boolean;
  /** The radius around the pointer that reacts, in pixels. */
  cursorRadius?: number;
  /** What a click does: `tear` rips a horizontal glitch through the rows, `burst` sends glitches outward. */
  clickEffect?: 'tear' | 'burst' | 'none';
  /** Fades the letters out toward the edges, 0 to 0.5. */
  edgeFade?: number;
  /** Clears the letters behind the middle of the container, 0 to 1. */
  centerFade?: number;
  /** Boots the letters in with a flicker on mount. */
  intro?: boolean;
  /** Switches the colours to dark ink for light backgrounds. */
  lightMode?: boolean;
  /** An opaque background behind the letters. Empty leaves the canvas transparent. */
  backgroundColor?: string;
  /** The highest device pixel ratio drawn; the screen's by default, capped at 2. */
  dpr?: number;
  className?: string;
  /** Inline styles for the container. */
  style?: CSSProperties;
};

type Cfg = Required<Omit<CharStaticProps, 'className' | 'style' | 'dpr'>> & { dpr?: number; paused: boolean };

type Pointer = { x: number; y: number; vx: number; vy: number; inside: boolean; down: boolean };

type Scene = {
  resize: (w: number, h: number) => void;
  draw: (t: number, dt: number) => void;
  press?: (x: number, y: number) => void;
  release?: (x: number, y: number) => void;
};

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let swatch: CanvasRenderingContext2D | null = null;

/** Any CSS colour, `var()` and `currentColor` included, as 0..255 `[r, g, b]`. */
function rgbOf(value: string, host: Element): [number, number, number] {
  const probe = document.createElement('span');
  probe.style.color = value;
  probe.style.display = 'none';
  host.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  swatch ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!swatch) return [0, 0, 0];
  swatch.clearRect(0, 0, 1, 1);
  swatch.fillStyle = '#000';
  swatch.fillStyle = computed || value;
  swatch.fillRect(0, 0, 1, 1);
  const [r, g, b] = swatch.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** A repeatable 0..1 value for an integer. */
function hash(n: number): number {
  let h = (n | 0) * 374761393 + 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Fades the drawn frame out toward the edges; `amount` 0..1. */
function fadeEdges(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, reach = 0.5) {
  if (amount <= 0) return;
  const k = Math.min(amount, 1) * reach;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  for (const horizontal of [true, false]) {
    const g = horizontal ? ctx.createLinearGradient(0, 0, w, 0) : ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(k, '#000');
    g.addColorStop(1 - k, '#000');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/** Sizes the canvas to its box, runs the scene while visible, and returns the cleanup. */
function mountCanvas(
  box: HTMLElement,
  cv: HTMLCanvasElement,
  make: (ctx: CanvasRenderingContext2D, pointer: Pointer) => Scene,
  state: () => { paused: boolean; dpr?: number },
): () => void {
  const ctx = cv.getContext('2d');
  if (!ctx) return () => {};
  const pointer: Pointer = { x: -9999, y: -9999, vx: 0, vy: 0, inside: false, down: false };
  const scene = make(ctx, pointer);
  const still = reducedMotion();
  let frame = 0;
  let visible = false;
  let last = 0;
  let elapsed = still ? 6 : 0;
  let w = 0;
  let h = 0;
  let ratio = 0;
  let px = 0;
  let py = 0;
  let seen = false;

  const measure = () => {
    w = box.clientWidth;
    h = box.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, Math.max(state().dpr || 2, 0.5), 2);
    const dpr = ratio;
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.resize(w, h);
  };
  const paint = (dt: number) => {
    ctx.clearRect(0, 0, w, h);
    scene.draw(elapsed, dt);
  };
  const loop = (now: number) => {
    const now_ = state();
    if (Math.min(window.devicePixelRatio || 1, Math.max(now_.dpr || 2, 0.5), 2) !== ratio) measure();
    const dt = now_.paused ? 0 : Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;
    if (dt > 0) {
      const tracked = pointer.inside && seen;
      const k = tracked ? 0.45 : 1;
      pointer.vx += ((tracked ? (pointer.x - px) / dt : 0) - pointer.vx) * k;
      pointer.vy += ((tracked ? (pointer.y - py) / dt : 0) - pointer.vy) * k;
      px = pointer.x;
      py = pointer.y;
      seen = pointer.inside;
    }
    paint(dt);
    frame = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (still || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };

  // Layout pixels, so an ancestor transform does not skew the pointer.
  const locate = (event: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    const sx = r.width / (cv.offsetWidth || 1) || 1;
    const sy = r.height / (cv.offsetHeight || 1) || 1;
    const x = (event.clientX - r.left) / sx;
    const y = (event.clientY - r.top) / sy;
    pointer.x = x;
    pointer.y = y;
    pointer.inside = x >= 0 && y >= 0 && x <= w && y <= h;
  };
  const onLeave = () => {
    pointer.inside = false;
    pointer.down = false;
  };
  const onDown = (event: PointerEvent) => {
    locate(event);
    if (!pointer.inside) return;
    pointer.down = true;
    scene.press?.(pointer.x, pointer.y);
  };
  const onUp = (event: PointerEvent) => {
    locate(event);
    if (pointer.down) scene.release?.(pointer.x, pointer.y);
    pointer.down = false;
  };

  measure();
  paint(0);
  const ro = new ResizeObserver(() => {
    measure();
    paint(0);
  });
  ro.observe(box);
  const io =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          run();
        });
  if (io) io.observe(box);
  else {
    visible = true;
    run();
  }
  window.addEventListener('pointermove', locate, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    io?.disconnect();
    window.removeEventListener('pointermove', locate);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
  };
}

function makeLetterGlitch(
  ctx: CanvasRenderingContext2D,
  pointer: Pointer,
  host: HTMLElement,
  read: () => Cfg,
): Scene {
  const first = read();
  const ink = (rgb: [number, number, number]): [number, number, number] => {
    if (!first.lightMode) return rgb;
    const light = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
    if (light < 110) return rgb;
    const spread = Math.max(...rgb) - Math.min(...rgb);
    return spread < 40 ? [24, 24, 27] : [Math.round(rgb[0] * 0.45), Math.round(rgb[1] * 0.45), Math.round(rgb[2] * 0.45)];
  };
  const base = ink(rgbOf(first.baseColor, host));
  const tints = (first.glitchColors.length ? first.glitchColors : [first.baseColor]).slice(0, 8).map((value) => {
    const [r, g, b] = ink(rgbOf(value, host));
    return `rgb(${r},${g},${b})`;
  });
  const baseCss = `rgb(${base[0]},${base[1]},${base[2]})`;
  const glyphs = Array.from(first.characters || 'A');
  const size = Math.max(6, first.fontSize);
  const cellW = size * 0.6 * (1 + Math.max(first.spacing, 0));
  const cellH = size * (1.05 + Math.max(first.spacing, 0));
  const tears = new Map<number, { shift: number; life: number }>();
  const bursts: { x: number; y: number; r: number }[] = [];
  let w = 0;
  let h = 0;
  let cols = 0;
  let rows = 0;
  let n = 0;
  let glyph = new Uint16Array(0);
  let shown = new Uint8Array(0);
  let life = new Float32Array(0);
  let tint = new Uint8Array(0);
  let boot = new Float32Array(0);
  let owedScramble = 0;
  let owedGlitch = 0;
  const pick = () => Math.floor(Math.random() * glyphs.length);
  const light = (i: number, amount = 1) => {
    if (i < 0 || i >= n) return;
    life[i] = Math.max(life[i], amount);
    tint[i] = Math.floor(Math.random() * tints.length);
    glyph[i] = pick();
  };
  const run = (row: number, col: number, length: number) => {
    const colour = Math.floor(Math.random() * tints.length);
    for (let k = 0; k < length; k++) {
      const c = col + k;
      if (c < 0 || c >= cols || Math.random() < 0.18) continue;
      const i = row * cols + c;
      life[i] = 0.6 + Math.random() * 0.4;
      tint[i] = colour;
      glyph[i] = pick();
    }
  };

  return {
    resize: (width, height) => {
      w = width;
      h = height;
      cols = Math.ceil(w / cellW) + 1;
      rows = Math.ceil(h / cellH) + 1;
      n = cols * rows;
      glyph = new Uint16Array(n);
      shown = new Uint8Array(n);
      life = new Float32Array(n);
      tint = new Uint8Array(n);
      boot = new Float32Array(n);
      const density = clamp01(read().density);
      for (let i = 0; i < n; i++) {
        glyph[i] = pick();
        shown[i] = hash(i * 7 + 3) < density ? 1 : 0;
        boot[i] = hash(i * 13 + 1) * 1.1;
      }
    },
    press: (x, y) => {
      const c = read();
      if (c.clickEffect === 'burst') bursts.push({ x, y, r: 0 });
      if (c.clickEffect !== 'tear') return;
      const row = Math.floor(y / cellH);
      for (let k = 0; k < 6; k++) {
        const at = row + Math.round((Math.random() - 0.5) * 9);
        if (at < 0 || at >= rows) continue;
        tears.set(at, { shift: (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 70), life: 0.3 + Math.random() * 0.25 });
        run(at, Math.floor(Math.random() * cols * 0.5), Math.floor(cols * (0.3 + Math.random() * 0.5)));
      }
    },
    draw: (t, dt) => {
      const c = read();
      const tempo = dt * Math.max(c.speed, 0);
      // Slow background scramble.
      owedScramble += n * 0.22 * tempo;
      while (owedScramble >= 1) {
        owedScramble--;
        glyph[Math.floor(Math.random() * n)] = pick();
      }
      // Glitch runs: a short stretch of one row lights up at once.
      owedGlitch += (n / 1400) * 16 * clamp01(c.glitchAmount) * tempo;
      while (owedGlitch >= 1) {
        owedGlitch--;
        const single = Math.random() < 0.45;
        run(Math.floor(Math.random() * rows), Math.floor(Math.random() * cols), single ? 1 : 3 + Math.floor(Math.random() * 12));
      }
      const on = pointer.inside && c.interactive;
      const reach = Math.max(c.cursorRadius, 1);
      const moving = Math.hypot(pointer.vx, pointer.vy);
      if (on && tempo > 0) {
        // The trail: letters near a moving pointer glitch.
        let sparks = Math.min(8, (moving / 90) * dt * 60 * 0.5);
        while (sparks > Math.random()) {
          sparks--;
          const a = Math.random() * Math.PI * 2;
          const d = Math.random() * reach * 0.45;
          const col = Math.floor((pointer.x + Math.cos(a) * d) / cellW);
          const row = Math.floor((pointer.y + Math.sin(a) * d) / cellH);
          if (col >= 0 && col < cols && row >= 0 && row < rows) run(row, col, 1 + Math.floor(Math.random() * 5));
        }
      }
      for (let b = bursts.length - 1; b >= 0; b--) {
        const burst = bursts[b];
        burst.r += 520 * dt;
        const count = Math.floor((burst.r / cellW) * 1.2);
        for (let k = 0; k < count; k++) {
          if (Math.random() > 0.2) continue;
          const a = Math.random() * Math.PI * 2;
          const col = Math.floor((burst.x + Math.cos(a) * burst.r) / cellW);
          const row = Math.floor((burst.y + Math.sin(a) * burst.r) / cellH);
          if (col >= 0 && col < cols && row >= 0 && row < rows) light(row * cols + col, 1 - burst.r / 700);
        }
        if (burst.r > 700) bursts.splice(b, 1);
      }
      tears.forEach((tear, row) => {
        tear.life -= dt;
        if (tear.life <= 0) tears.delete(row);
      });

      if (c.backgroundColor && c.backgroundColor !== 'transparent') {
        ctx.fillStyle = c.backgroundColor;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.font = `${size}px ${c.fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fadeOut = c.smooth ? dt * 1.6 : dt * 2.4;
      const scramble = tempo * 9;
      for (let row = 0; row < rows; row++) {
        const tear = tears.get(row);
        const shift = tear ? tear.shift * Math.min(1, tear.life * 6) : 0;
        const y = row * cellH + cellH / 2;
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col;
          const x = col * cellW + cellW / 2 + shift;
          let near = 0;
          if (on) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < reach * reach) {
              near = 1 - Math.sqrt(d2) / reach;
              near *= near;
              if (Math.random() < near * scramble) glyph[i] = pick();
            }
          }
          let lit = life[i];
          if (lit > 0) {
            if (Math.random() < scramble * 0.5) glyph[i] = pick();
            life[i] = Math.max(0, lit - fadeOut);
            lit = c.smooth ? Math.min(1, lit * 1.6) : 1;
          }
          let rest = shown[i] ? c.baseOpacity : 0;
          if (c.flow > 0 && rest > 0) {
            const wave = Math.sin(x * 0.006 + t * 0.5) * Math.sin(y * 0.009 - t * 0.37) + Math.sin((x + y) * 0.004 + t * 0.23);
            rest *= 1 + c.flow * 0.9 * wave;
          }
          rest += near * 0.7;
          if (c.intro && t < 1.6) {
            const k = t - boot[i];
            rest = k < 0 ? 0 : k < 0.12 ? Math.max(rest, 0.8) : rest;
            if (k < 0) lit = 0;
          }
          if (lit > 0.02) {
            ctx.globalAlpha = Math.min(1, Math.max(lit, rest));
            ctx.fillStyle = tints[tint[i]] ?? baseCss;
          } else if (rest > 0.01) {
            ctx.globalAlpha = Math.min(1, rest);
            ctx.fillStyle = baseCss;
          } else continue;
          ctx.fillText(glyphs[glyph[i]] ?? '', x, y);
        }
      }
      ctx.globalAlpha = 1;
      fadeEdges(ctx, w, h, c.edgeFade > 0 ? 1 : 0, Math.min(Math.max(c.edgeFade, 0), 0.5));
      if (c.centerFade > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.translate(w / 2, h / 2);
        ctx.scale(1, h / w);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);
        g.addColorStop(0, `rgba(0,0,0,${clamp01(c.centerFade)})`);
        g.addColorStop(0.45, `rgba(0,0,0,${clamp01(c.centerFade) * 0.8})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-w, -w, w * 2, w * 2);
        ctx.restore();
      }
    },
  };
}

/** A wall of dim monospace letters that scramble, glitch in coloured runs, light up near the pointer and tear on a click. */
export function CharStatic({
  glitchColors = ['#ffffff', '#61dca3'],
  baseColor = '#ffffff',
  characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$&*()-_+=/[]{};:<>.,0123456789',
  fontFamily = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  fontSize = 14,
  spacing = 0.6,
  density = 0.9,
  baseOpacity = 0.16,
  glitchAmount = 0.5,
  speed = 1,
  flow = 0.5,
  smooth = true,
  interactive = true,
  cursorRadius = 140,
  clickEffect = 'tear',
  edgeFade = 0,
  centerFade = 0,
  intro = true,
  lightMode = false,
  backgroundColor = '',
  dpr,
  className,
  style,
}: CharStaticProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg: Cfg = {
    glitchColors, baseColor, characters, fontFamily, fontSize, spacing, density, baseOpacity, glitchAmount, speed, flow, smooth,
    interactive, cursorRadius, clickEffect, edgeFade, centerFade, intro, lightMode, backgroundColor, dpr, paused: false,
  };
  const live = useRef(cfg);
  const palette = glitchColors.join('|');

  useEffect(() => {
    live.current = cfg;
  });

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    return mountCanvas(el, cv, (ctx, pointer) => makeLetterGlitch(ctx, pointer, el, () => live.current), () => live.current);
  }, [palette, baseColor, characters, fontSize, spacing, density, lightMode]);

  return (
    <div ref={box} aria-hidden data-slot="char-static" className={cn('pointer-events-none relative block h-80 w-full', className)} style={style}>
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
    </div>
  );
}
