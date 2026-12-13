export type Scope = 'container' | 'page';
export type PointerInfo = { x: number; y: number; cx: number; cy: number; touch: boolean };
export type PointerHandlers = {
  enter?: (p: PointerInfo) => void;
  move?: (p: PointerInfo) => void;
  down?: (p: PointerInfo) => void;
  up?: (p: PointerInfo) => void;
  leave?: () => void;
};

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function fitCanvas(el: HTMLCanvasElement, scope: Scope, maxDpr: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, Math.min(2, Math.max(0.5, maxDpr)));
  const w = scope === 'page' ? window.innerWidth : el.offsetWidth || 1;
  const h = scope === 'page' ? window.innerHeight : el.offsetHeight || 1;
  el.width = Math.max(1, Math.round(w * dpr));
  el.height = Math.max(1, Math.round(h * dpr));
  return { w, h, dpr };
}

export function trackPointer(el: HTMLElement, scope: Scope, h: PointerHandlers) {
  let inside = false;
  const local = (e: PointerEvent) => {
    const box = el.getBoundingClientRect();
    const k = scope === 'page' ? 1 : box.width / (el.offsetWidth || 1) || 1;
    const x = scope === 'page' ? e.clientX : (e.clientX - box.left) / k;
    const y = scope === 'page' ? e.clientY : (e.clientY - box.top) / k;
    const w = scope === 'page' ? window.innerWidth : el.offsetWidth;
    const ht = scope === 'page' ? window.innerHeight : el.offsetHeight;
    return { p: { x, y, cx: e.clientX, cy: e.clientY, touch: e.pointerType === 'touch' }, within: x >= 0 && y >= 0 && x <= w && y <= ht };
  };
  const out = () => {
    if (!inside) return;
    inside = false;
    h.leave?.();
  };
  const into = (p: PointerInfo) => {
    if (inside) return;
    inside = true;
    h.enter?.(p);
  };
  const onMove = (e: PointerEvent) => {
    const { p, within } = local(e);
    if (!within) return out();
    into(p);
    h.move?.(p);
  };
  const onDown = (e: PointerEvent) => {
    const { p, within } = local(e);
    if (!within) return;
    into(p);
    h.down?.(p);
  };
  const onUp = (e: PointerEvent) => {
    const { p } = local(e);
    h.up?.(p);
    if (e.pointerType === 'touch') out();
  };
  const onCancel = () => out();
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onCancel, { passive: true });
  document.documentElement.addEventListener('pointerleave', out);
  return () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    document.documentElement.removeEventListener('pointerleave', out);
  };
}

export function watchVisible(el: Element, scope: Scope, onChange: (visible: boolean) => void) {
  if (scope === 'page') return () => {};
  const io = new IntersectionObserver(([entry]) => onChange(entry.isIntersecting));
  io.observe(el);
  return () => io.disconnect();
}

/** Runs `tick` each frame while it returns true; sleeps otherwise and while hidden. */
export function createLoop(tick: (dt: number, now: number) => boolean) {
  let frame = 0;
  let last = 0;
  let visible = true;
  const run = (now: number) => {
    frame = 0;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (tick(dt, now) && visible) frame = requestAnimationFrame(run);
  };
  const wake = () => {
    if (frame || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(run);
  };
  const setVisible = (v: boolean) => {
    visible = v;
    if (v) wake();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  return { wake, setVisible, stop };
}

export type Ghost = { x: number; y: number; beat: boolean };

/** A wandering pointer for while the real one is away; `beat` pulses now and then. */
export function createAutoplay() {
  let idle = Infinity;
  let inside = false;
  let t = Math.random() * 50;
  let beatClock = 0;
  return {
    enter() {
      inside = true;
    },
    leave() {
      inside = false;
      idle = 0;
    },
    get active() {
      return !inside;
    },
    tick(dt: number, w: number, h: number, speed: number, idleDelay: number): Ghost | null {
      if (inside) return null;
      idle += dt;
      if (idle < idleDelay) return null;
      t += dt * speed;
      beatClock += dt * speed;
      let beat = false;
      if (beatClock > 3.4) {
        beatClock = 0;
        beat = true;
      }
      const x = w * (0.5 + 0.32 * Math.sin(t * 0.8 + Math.sin(t * 0.31) * 1.7) + 0.08 * Math.sin(t * 2.1));
      const y = h * (0.5 + 0.3 * Math.sin(t * 1.05 + 1.3 + Math.cos(t * 0.43) * 1.4) + 0.06 * Math.cos(t * 1.9));
      return { x, y, beat };
    },
  };
}

let probe: CanvasRenderingContext2D | null = null;

/** Any CSS colour to [r, g, b, a]; `currentColor` reads the element's colour. */
export function toRgb(css: string, el?: Element): [number, number, number, number] {
  if (!probe) {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    probe = c.getContext('2d', { willReadFrequently: true });
  }
  if (!probe) return [0, 0, 0, 1];
  const value = /currentcolor/i.test(css) && el ? getComputedStyle(el).color : css;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = '#000';
  probe.fillStyle = value;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return d[3] === 0 ? [0, 0, 0, 0] : [d[0], d[1], d[2], d[3] / 255];
}

export const rgba = (c: [number, number, number, number], a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${(c[3] * a).toFixed(3)})`;

/** Whether the page behind an element reads as dark. */
export function backdropIsDark(el: Element) {
  for (let n: Element | null = el; n; n = n.parentElement) {
    const c = toRgb(getComputedStyle(n).backgroundColor);
    if (c[3] > 0.5) return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < 128;
  }
  return document.documentElement.classList.contains('dark') || window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
