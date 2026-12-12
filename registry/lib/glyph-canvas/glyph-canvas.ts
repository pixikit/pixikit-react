export type Rgb = [number, number, number];

export type Pointer = { x: number; y: number; vx: number; vy: number; inside: boolean; down: boolean; touch: boolean };

export type Scene = {
  resize?: (w: number, h: number) => void;
  /** `dt` is zero while paused, `real` is the true frame time. */
  draw: (t: number, dt: number, real: number) => void;
  press?: (x: number, y: number) => void;
  release?: (x: number, y: number) => void;
};

export type Env = {
  ctx: CanvasRenderingContext2D;
  pointer: Pointer;
  host: HTMLElement;
  /** Device pixels per CSS pixel actually drawn. */
  scale: () => number;
  /** True when glyphs should be printed as ink on a light page. */
  ink: () => boolean;
  /** Any CSS colour as 0..255, re-read now and then so themes follow. */
  rgb: (value: string) => Rgb;
};

export type MountOptions = {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  read: () => { paused: boolean; quality: number; mode: string; backgroundColor: string; dpr?: number };
  make: (env: Env) => Scene;
};

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a || 1e-6));
  return t * t * (3 - 2 * t);
};

/** A repeatable 0..1 value for an integer. */
export function hash(n: number): number {
  let h = (n | 0) * 374761393 + 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const hash2 = (x: number, y: number) => hash(x * 73856093 ^ y * 19349663);

export function noise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm2(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise2(x, y);
    norm += amp;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.2;
    amp *= 0.5;
  }
  return sum / norm;
}

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let swatch: CanvasRenderingContext2D | null = null;

/** Any CSS colour, `var()` and `currentColor` included, as 0..255 `[r, g, b]` plus alpha 0..1. */
export function parseColor(value: string, host: Element): [number, number, number, number] {
  const probe = document.createElement('span');
  probe.style.color = value;
  probe.style.display = 'none';
  host.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  swatch ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!swatch) return [0, 0, 0, 1];
  swatch.clearRect(0, 0, 1, 1);
  swatch.fillStyle = computed || value;
  swatch.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = swatch.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

export const luma = (c: Rgb) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

/** Darkens pale colours so they print on a light page. */
export function inkOf(c: Rgb): Rgb {
  const l = luma(c);
  if (l <= 105) return c;
  const k = 105 / l;
  return [Math.round(c[0] * k), Math.round(c[1] * k), Math.round(c[2] * k)];
}

export const css = (c: Rgb, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

const toLin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const fromLin = (v: number) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));

function toLab(c: Rgb): Rgb {
  const r = toLin(c[0]);
  const g = toLin(c[1]);
  const b = toLin(c[2]);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

function fromLab(c: Rgb): Rgb {
  const l = Math.pow(c[0] + 0.3963377774 * c[1] + 0.2158037573 * c[2], 3);
  const m = Math.pow(c[0] - 0.1055613458 * c[1] - 0.0638541728 * c[2], 3);
  const s = Math.pow(c[0] - 0.0894841775 * c[1] - 1.291485548 * c[2], 3);
  const cl = (v: number) => Math.max(0, Math.min(255, fromLin(Math.max(0, Math.min(1, v)))));
  return [cl(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), cl(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), cl(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}

/** Blends two colours in OKLab. */
export function mixLab(a: Rgb, b: Rgb, t: number): Rgb {
  const x = toLab(a);
  const y = toLab(b);
  return fromLab([mix(x[0], y[0], t), mix(x[1], y[1], t), mix(x[2], y[2], t)]);
}

/** `n` colours spread evenly over the stops. */
export function rampOf(stops: Rgb[], n: number): Rgb[] {
  const out: Rgb[] = [];
  const last = stops.length - 1;
  for (let i = 0; i < n; i++) {
    const p = last <= 0 ? 0 : (i / (n - 1)) * last;
    const k = Math.min(Math.floor(p), last - 1);
    out.push(last <= 0 ? stops[0] : mixLab(stops[k], stops[k + 1], p - k));
  }
  return out;
}

/** Shapes drawn as crisp vectors; any other character uses the font. */
export const SHAPES = '·•●+×○◎◉□■◇◆△▲';

export function drawGlyph(ctx: CanvasRenderingContext2D, ch: string, x: number, y: number, size: number, weight = 1) {
  const r = size * 0.32;
  const line = Math.max(0.6, size * 0.09 * weight);
  if (!SHAPES.includes(ch)) {
    ctx.fillText(ch, x, y);
    return;
  }
  ctx.lineWidth = line;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ch === '·' || ch === '•' || ch === '●') {
    ctx.arc(x, y, ch === '·' ? r * 0.28 * weight : ch === '•' ? r * 0.5 * weight : r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (ch === '+') (ctx.moveTo(x - r, y), ctx.lineTo(x + r, y), ctx.moveTo(x, y - r), ctx.lineTo(x, y + r));
  else if (ch === '×') (ctx.moveTo(x - r * 0.8, y - r * 0.8), ctx.lineTo(x + r * 0.8, y + r * 0.8), ctx.moveTo(x + r * 0.8, y - r * 0.8), ctx.lineTo(x - r * 0.8, y + r * 0.8));
  else if (ch === '○') ctx.arc(x, y, r, 0, Math.PI * 2);
  else if (ch === '◎') (ctx.arc(x, y, r, 0, Math.PI * 2), ctx.moveTo(x + r * 0.5, y), ctx.arc(x, y, r * 0.5, 0, Math.PI * 2));
  else if (ch === '◉') {
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    return;
  } else if (ch === '□' || ch === '■') {
    ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
    if (ch === '■') return ctx.fill();
  } else if (ch === '◇' || ch === '◆') {
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    if (ch === '◆') return ctx.fill();
  } else {
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y + r * 0.8);
    ctx.lineTo(x - r, y + r * 0.8);
    ctx.closePath();
    if (ch === '▲') return ctx.fill();
  }
  ctx.stroke();
}

const inkCache = new Map<string, string[]>();

/** Orders characters from least to most ink so any string works as a brightness ramp. */
export function sortByInk(chars: string[], font: string): string[] {
  const key = `${font}|${chars.join('')}`;
  const hit = inkCache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 28;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  let out = chars;
  if (ctx) {
    const score = (ch: string) => {
      ctx.clearRect(0, 0, 28, 28);
      ctx.fillStyle = ctx.strokeStyle = '#000';
      ctx.font = `20px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawGlyph(ctx, ch, 14, 14, 20);
      const d = ctx.getImageData(0, 0, 28, 28).data;
      let sum = 0;
      for (let i = 3; i < d.length; i += 4) sum += d[i];
      return sum;
    };
    const scored = chars.map((ch) => [ch, ch === ' ' ? 0 : score(ch)] as const);
    out = scored.sort((a, b) => a[1] - b[1]).map((s) => s[0]);
  }
  inkCache.set(key, out);
  return out;
}

export type PainterOptions = {
  chars: string[];
  fontFamily: string;
  fontWeight?: string | number;
  size: number;
  scale: number;
  palette: Rgb[];
  weight?: number;
  mirror?: boolean;
};

export type Painter = {
  chars: string[];
  levels: number;
  /** Draws character `ci` in palette colour `pi`, centred on (x, y) in CSS pixels. */
  put: (ctx: CanvasRenderingContext2D, ci: number, pi: number, x: number, y: number, alpha: number, zoom?: number) => void;
  sig: string;
};

export function makePainter(o: PainterOptions): Painter {
  const n = o.chars.length;
  const levels = o.palette.length;
  const bw = Math.ceil(o.size * 1.1 * o.scale) + 2;
  const bh = Math.ceil(o.size * 1.3 * o.scale) + 2;
  const atlas = document.createElement('canvas');
  atlas.width = Math.max(1, n * bw);
  atlas.height = Math.max(1, levels * bh);
  const a = atlas.getContext('2d');
  if (a) {
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    a.font = `${o.fontWeight ?? 400} ${o.size * o.scale * 0.95}px ${o.fontFamily}`;
    for (let p = 0; p < levels; p++) {
      const c = o.palette[p];
      a.fillStyle = a.strokeStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
      for (let i = 0; i < n; i++) {
        a.save();
        a.translate(i * bw + bw / 2, p * bh + bh / 2);
        if (o.mirror) a.scale(-1, 1);
        drawGlyph(a, o.chars[i], 0, 0, o.size * o.scale, o.weight ?? 1);
        a.restore();
      }
    }
  }
  const w = bw / o.scale;
  const h = bh / o.scale;
  return {
    chars: o.chars,
    levels,
    sig: '',
    put(ctx, ci, pi, x, y, alpha, zoom = 1) {
      if (alpha <= 0.01 || ci < 0 || ci >= n) return;
      const pl = pi < 0 ? 0 : pi >= levels ? levels - 1 : pi | 0;
      ctx.globalAlpha = alpha > 1 ? 1 : alpha;
      const dw = w * zoom;
      const dh = h * zoom;
      ctx.drawImage(atlas, ci * bw, pl * bh, bw, bh, Math.round((x - dw / 2) * o.scale) / o.scale, Math.round((y - dh / 2) * o.scale) / o.scale, dw, dh);
    },
  };
}

/** Keeps one painter and rebuilds it only when something it depends on changed. */
export function painterCache() {
  let sig = '';
  let held: Painter | null = null;
  return (o: PainterOptions): Painter => {
    const next = [o.chars.join(''), o.fontFamily, o.fontWeight, o.size, o.scale.toFixed(3), o.weight, o.mirror, o.palette.map((c) => c.map((v) => v | 0).join(',')).join(';')].join('|');
    if (!held || next !== sig) {
      held = makePainter(o);
      sig = next;
    }
    return held;
  };
}

/** Fades the drawn frame out toward the edges; `amount` 0..1. */
export function fadeEdges(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  if (amount <= 0) return;
  const k = Math.min(amount, 1) * 0.5;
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

/** Soft light around everything bright, drawn from two blurred downscales. */
export function makeBloom() {
  const small = document.createElement('canvas');
  const tiny = document.createElement('canvas');
  return (ctx: CanvasRenderingContext2D, amount: number, additive: boolean) => {
    if (amount <= 0.01) return;
    const cv = ctx.canvas;
    const w = cv.width;
    const h = cv.height;
    const sw = Math.max(1, Math.ceil(w / 4));
    const sh = Math.max(1, Math.ceil(h / 4));
    if (small.width !== sw || small.height !== sh) {
      small.width = sw;
      small.height = sh;
      tiny.width = Math.max(1, Math.ceil(sw / 2));
      tiny.height = Math.max(1, Math.ceil(sh / 2));
    }
    const s = small.getContext('2d');
    const t = tiny.getContext('2d');
    if (!s || !t) return;
    s.clearRect(0, 0, sw, sh);
    s.drawImage(cv, 0, 0, sw, sh);
    t.clearRect(0, 0, tiny.width, tiny.height);
    t.drawImage(small, 0, 0, tiny.width, tiny.height);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.globalCompositeOperation = additive ? 'lighter' : 'source-over';
    ctx.globalAlpha = Math.min(1, amount * 0.7);
    ctx.drawImage(small, 0, 0, w, h);
    ctx.globalAlpha = Math.min(1, amount * 0.9);
    ctx.drawImage(tiny, 0, 0, w, h);
    ctx.restore();
  };
}

/** A value left at the default follows the chosen preset. */
export function applyPreset<T extends { preset: string }>(raw: T, presets: Record<string, Record<string, unknown>>, base: string): T {
  const next = presets[raw.preset];
  if (!next || raw.preset === base) return raw;
  const first = presets[base];
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) if (JSON.stringify(out[key]) === JSON.stringify(first[key])) out[key] = next[key];
  return out as unknown as T;
}

/** Light pages print ink, dark pages glow. `auto` reads the background. */
function pageIsDark(host: HTMLElement, background: string): boolean {
  if (background && background !== 'transparent') {
    const [r, g, b, a] = parseColor(background, host);
    if (a > 0.5) return luma([r, g, b]) < 140;
  }
  for (let el: HTMLElement | null = host.parentElement; el; el = el.parentElement) {
    const bg = getComputedStyle(el).backgroundColor;
    const m = bg.match(/[\d.]+/g);
    if (m && m.length >= 3 && (m.length < 4 || Number(m[3]) > 0.5)) return luma([Number(m[0]), Number(m[1]), Number(m[2])]) < 140;
  }
  const root = document.documentElement;
  if (root.classList.contains('dark') || root.dataset.theme === 'dark') return true;
  if (root.classList.contains('light') || root.dataset.theme === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Sizes the canvas to its box, runs the scene while visible, and returns the cleanup. */
export function mountGlyphCanvas({ host, canvas, read, make }: MountOptions): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const pointer: Pointer = { x: -9999, y: -9999, vx: 0, vy: 0, inside: false, down: false, touch: false };
  const still = reducedMotion();
  const colors = new Map<string, { at: number; rgb: Rgb }>();
  let inkNow = false;
  let inkAt = -1e9;
  const env: Env = {
    ctx,
    pointer,
    host,
    scale: () => ratio,
    ink: () => {
      const now = performance.now();
      if (now - inkAt > 400) {
        inkAt = now;
        const { mode, backgroundColor } = read();
        inkNow = mode === 'ink' ? true : mode === 'glow' ? false : !pageIsDark(host, backgroundColor);
      }
      return inkNow;
    },
    rgb: (value) => {
      const now = performance.now();
      const hit = colors.get(value);
      if (hit && now - hit.at < 500) return hit.rgb;
      const [r, g, b] = parseColor(value, host);
      const rgb: Rgb = [r, g, b];
      colors.set(value, { at: now, rgb });
      return rgb;
    },
  };
  const scene = make(env);
  let frame = 0;
  let visible = false;
  let last = 0;
  let elapsed = 0;
  let w = 0;
  let h = 0;
  let ratio = 1;
  let adapt = 1;
  let slow = 0;
  let px = 0;
  let py = 0;
  let seen = false;

  const target = () => Math.min(window.devicePixelRatio || 1, read().dpr ?? 2) * Math.min(Math.max(read().quality, 0.25), 1) * adapt;
  const measure = () => {
    w = host.clientWidth;
    h = host.clientHeight;
    ratio = target();
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    scene.resize?.(w, h);
  };
  const paint = (dt: number, real: number) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    scene.draw(elapsed, dt, real);
  };
  const loop = (now: number) => {
    const real = Math.min((now - last) / 1000, 0.05);
    last = now;
    const paused = read().paused;
    const dt = paused ? 0 : real;
    if (real > 0.032) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow > 40 && adapt > 0.55) {
      adapt -= 0.15;
      slow = 0;
      measure();
    }
    if (Math.abs(target() - ratio) > 0.01 && slow === 0) measure();
    elapsed += dt;
    if (real > 0) {
      const tracked = pointer.inside && seen;
      const k = tracked ? 0.45 : 1;
      pointer.vx += ((tracked ? (pointer.x - px) / real : 0) - pointer.vx) * k;
      pointer.vy += ((tracked ? (pointer.y - py) / real : 0) - pointer.vy) * k;
      px = pointer.x;
      py = pointer.y;
      seen = pointer.inside;
    }
    paint(dt, real);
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
    const r = canvas.getBoundingClientRect();
    const sx = r.width / (canvas.offsetWidth || 1) || 1;
    const sy = r.height / (canvas.offsetHeight || 1) || 1;
    pointer.x = (event.clientX - r.left) / sx;
    pointer.y = (event.clientY - r.top) / sy;
    pointer.touch = event.pointerType === 'touch';
    pointer.inside = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= w && pointer.y <= h;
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
    if (pointer.touch) pointer.inside = false;
  };

  measure();
  if (still) {
    for (let i = 0; i < 120; i++) {
      elapsed += 1 / 30;
      paint(1 / 30, 1 / 30);
    }
  } else paint(0, 0);
  const ro = new ResizeObserver(() => {
    measure();
    paint(0, 0);
  });
  ro.observe(host);
  const io =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          run();
        });
  if (io) io.observe(host);
  else {
    visible = true;
    run();
  }
  window.addEventListener('pointermove', locate, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onLeave, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    io?.disconnect();
    window.removeEventListener('pointermove', locate);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onLeave);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
  };
}
