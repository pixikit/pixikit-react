'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import './soft-reveal.css';

export type SoftRevealProps = {
  /** The content to fade in. */
  children?: ReactNode;
  /** The scroll container that drives the fade, as a selector or an element; the page when not set. */
  container?: string | HTMLElement;
  /** How the content appears: a plain fade, out of focus, from washed-out gray, through fine grain, through mist, or block by block. */
  effect?: 'fade' | 'focus' | 'develop' | 'dissolve' | 'mist' | 'pixel';
  /** Extra blur the content starts from, in pixels; true adds 10. */
  blur?: boolean | number;
  /** Length of the fade, in seconds; values above 10 are read as milliseconds. */
  duration?: number;
  /** A GSAP-style ease name, such as 'power3.out', 'expo.out' or 'none'. */
  ease?: string;
  /** Wait before the fade starts, in seconds; values above 10 are read as milliseconds. */
  delay?: number;
  /** How far into the viewport the top of the content must be before it fades in, 0 to 1. */
  threshold?: number;
  /** The opacity the content starts from. */
  initialOpacity?: number;
  /** Fades each direct child in turn, this many seconds apart. */
  stagger?: number;
  /** Which child goes first when staggering. */
  staggerFrom?: 'start' | 'end' | 'center' | 'edges' | 'random';
  /** Fade in when the content scrolls into view, or right away. */
  trigger?: 'scroll' | 'mount';
  /** Fades in once; turn off to fade back out whenever the content scrolls back below the view. */
  once?: boolean;
  /** Fades the content back out as it scrolls off the top, and in again when it comes back. */
  exit?: boolean;
  /** Ties the fade to the scroll position instead of playing it; a number smooths it, in seconds. */
  scrub?: boolean | number;
  /** Fades the content out again this many seconds after it appears; 0 keeps it shown. */
  disappearAfter?: number;
  /** Length of the fade out, in seconds. */
  disappearDuration?: number;
  /** GSAP-style ease of the fade out. */
  disappearEase?: string;
  /** Called when the fade starts. */
  onStart?: () => void;
  /** Called when the fade finishes. */
  onComplete?: () => void;
  /** Called when the fade out finishes. */
  onDisappearanceComplete?: () => void;
  className?: string;
  style?: CSSProperties;
};

type Ease = (k: number) => number;

/** Reads a GSAP-style ease name: 'power3.out', 'expo.inOut', 'back.out(1.6)', 'elastic.out(1, 0.5)', 'bounce.out', 'none'. */
function parseEase(name: string): Ease {
  const found = name.trim().match(/^([a-z]+?)(\d)?(?:\.(inOut|in|out))?(?:\(([^)]*)\))?$/i);
  if (!found) return (k) => k;
  const kind = found[1].toLowerCase();
  const mode = found[3] ?? 'out';
  const args = (found[4] ?? '')
    .split(',')
    .map(Number)
    .filter((value) => !Number.isNaN(value));
  let base: Ease;
  if (kind === 'power') {
    const power = Number(found[2] ?? 1) + 1;
    base = (k) => k ** power;
  } else if (kind === 'expo') base = (k) => (k <= 0 ? 0 : 2 ** (10 * (k - 1)));
  else if (kind === 'circ') base = (k) => 1 - Math.sqrt(1 - k * k);
  else if (kind === 'sine') base = (k) => 1 - Math.cos((k * Math.PI) / 2);
  else if (kind === 'back') {
    const over = args[0] ?? 1.70158;
    base = (k) => k * k * ((over + 1) * k - over);
  } else if (kind === 'elastic') {
    const amplitude = Math.max(1, args[0] ?? 1);
    const period = args[1] ?? 0.3;
    const shift = (period / (2 * Math.PI)) * Math.asin(1 / amplitude);
    base = (k) => (k <= 0 || k >= 1 ? k : -(amplitude * 2 ** (10 * (k - 1)) * Math.sin(((k - 1 - shift) * 2 * Math.PI) / period)));
  } else if (kind === 'bounce') {
    const out: Ease = (k) => {
      if (k < 1 / 2.75) return 7.5625 * k * k;
      if (k < 2 / 2.75) return 7.5625 * (k - 1.5 / 2.75) ** 2 + 0.75;
      if (k < 2.5 / 2.75) return 7.5625 * (k - 2.25 / 2.75) ** 2 + 0.9375;
      return 7.5625 * (k - 2.625 / 2.75) ** 2 + 0.984375;
    };
    base = (k) => 1 - out(1 - k);
  } else return (k) => k;
  if (mode === 'in') return base;
  if (mode === 'out') return (k) => 1 - base(1 - k);
  return (k) => (k < 0.5 ? base(k * 2) / 2 : 1 - base((1 - k) * 2) / 2);
}

const clamp = (k: number) => Math.min(1, Math.max(0, k));

/** When each child starts, in steps: the whole run always spans count - 1 steps. */
function ranks(count: number, from: string) {
  const mid = (count - 1) / 2;
  const raw = Array.from({ length: count }, (_, i) => (from === 'end' ? count - 1 - i : from === 'center' ? Math.abs(i - mid) : from === 'edges' ? mid - Math.abs(i - mid) : i));
  if (from === 'random') {
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [raw[i], raw[j]] = [raw[j], raw[i]];
    }
  }
  const low = Math.min(...raw);
  const span = Math.max(...raw) - low || 1;
  return raw.map((value) => ((value - low) / span) * (count - 1));
}

function scroller(container: string | HTMLElement | undefined): HTMLElement | null {
  if (!container) return null;
  return typeof container === 'string' ? document.querySelector<HTMLElement>(container) : container;
}

const STEPS = 28;

/** Mask images that let more of the content through at each step: fine grain, blocks or soft patches. */
function grainMasks(kind: string, width: number, height: number) {
  const blocks = kind !== 'dissolve';
  const soft = kind === 'mist';
  const cell = soft ? 34 : 12;
  const cols = blocks ? Math.max(soft ? 4 : 2, Math.ceil(width / cell)) : 128;
  const rows = blocks ? Math.max(soft ? 3 : 2, Math.ceil(height / cell)) : 128;
  const small = document.createElement('canvas');
  small.width = cols;
  small.height = rows;
  const big = document.createElement('canvas');
  big.width = blocks ? cols * 8 : cols;
  big.height = blocks ? rows * 8 : rows;
  const ctx = small.getContext('2d');
  const out = big.getContext('2d');
  if (!ctx || !out) return [];
  const order = Float32Array.from({ length: cols * rows }, () => Math.random());
  const image = ctx.createImageData(cols, rows);
  const urls: string[] = [];
  for (let s = 0; s <= STEPS; s++) {
    const at = s / STEPS;
    for (let i = 0; i < order.length; i++) image.data[i * 4 + 3] = soft ? 255 * clamp((at * 1.45 - order[i]) / 0.45) : order[i] <= at ? 255 : 0;
    ctx.putImageData(image, 0, 0);
    out.clearRect(0, 0, big.width, big.height);
    out.imageSmoothingEnabled = soft;
    out.drawImage(small, 0, 0, big.width, big.height);
    urls.push(`url(${big.toDataURL()})`);
  }
  return urls;
}

/** Fades its content in on scroll or on mount. */
export function SoftReveal({
  children,
  container,
  effect = 'fade',
  blur = false,
  duration = 1,
  ease = 'power2.out',
  delay = 0,
  threshold = 0.1,
  initialOpacity = 0,
  stagger = 0,
  staggerFrom = 'start',
  trigger = 'scroll',
  once = true,
  exit = false,
  scrub = false,
  disappearAfter = 0,
  disappearDuration = 0.5,
  disappearEase = 'power2.in',
  onStart,
  onComplete,
  onDisappearanceComplete,
  className,
  style,
}: SoftRevealProps) {
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef({ onStart, onComplete, onDisappearanceComplete });

  useEffect(() => {
    latest.current = { onStart, onComplete, onDisappearanceComplete };
  });

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const targets = stagger > 0 && el.children.length ? (Array.from(el.children) as HTMLElement[]) : [el];
    const saved = targets.map((node) => node.style.cssText);
    const order = ranks(targets.length, staggerFrom);
    const first = Math.min(...order);
    const wait = delay > 10 ? delay / 1000 : delay;
    const offsets = order.map((rank) => wait + (rank - first) * stagger);
    const seconds = Math.max(0.01, duration > 10 ? duration / 1000 : duration);
    const total = Math.max(...offsets) + seconds;
    const scrubbed = scrub !== false && trigger === 'scroll';
    const leaves = exit;
    const curve = parseEase(ease);
    const fade = parseEase(disappearEase);
    const extra = blur === true ? 10 : blur || 0;
    const grain = effect === 'dissolve' || effect === 'pixel' || effect === 'mist';
    const masks = grain ? targets.map((node) => grainMasks(effect, node.offsetWidth, node.offsetHeight)) : [];

    const apply = (node: HTMLElement, k: number, gone: number) => {
      const e = curve(k);
      const rest = 1 - e;
      const filters: string[] = [];
      let soft = extra * rest;
      if (effect === 'focus') soft += 12 * rest;
      if (effect === 'mist') soft += 10 * rest;
      if (soft > 0.05) filters.push(`blur(${soft.toFixed(2)}px)`);
      if (effect === 'develop' && k < 1) {
        filters.push(`grayscale(${rest.toFixed(3)})`, `contrast(${(1 - 0.46 * rest).toFixed(3)})`, `brightness(${(1 + 0.3 * rest).toFixed(3)})`);
      }
      node.style.filter = filters.join(' ');
      node.style.transform = effect === 'focus' && k < 1 ? `scale(${(1 - 0.04 * rest).toFixed(4)})` : '';
      const lift = effect === 'focus' ? Math.min(1, e / 0.6) : effect === 'develop' ? Math.min(1, e * 2) : e;
      const shown = grain ? 1 : initialOpacity + (1 - initialOpacity) * lift;
      node.style.opacity = String(shown * (1 - fade(gone)));
      if (grain) {
        const urls = masks[targets.indexOf(node)] ?? [];
        const mask = k >= 1 || !urls.length ? '' : urls[Math.round(e * STEPS)];
        node.style.setProperty('-webkit-mask-image', mask);
        node.style.setProperty('mask-image', mask);
        node.style.setProperty('-webkit-mask-size', effect === 'dissolve' ? '128px 128px' : '100% 100%');
        node.style.setProperty('mask-size', effect === 'dissolve' ? '128px 128px' : '100% 100%');
      }
      node.style.willChange = k > 0 && k < 1 ? 'opacity, filter' : '';
    };

    let t = 0;
    let goal = 0;
    let dir = 0;
    let hidden = 0;
    let hiding = false;
    let started = false;
    let frame = 0;
    let last = 0;
    let timer = 0;
    const paint = () => targets.forEach((node, i) => apply(node, clamp((t - offsets[i]) / seconds), hidden));
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let busy = false;
      if (scrubbed) {
        const lag = typeof scrub === 'number' ? scrub : 0;
        t = lag > 0 ? t + (goal - t) * (1 - Math.exp(-dt / lag)) : goal;
        busy = Math.abs(goal - t) > 0.0005;
        if (!busy) t = goal;
      } else if (dir !== 0) {
        t = Math.min(total, Math.max(0, t + dir * dt));
        busy = true;
        if (dir > 0 && t >= total) {
          dir = 0;
          latest.current.onComplete?.();
          if (disappearAfter > 0) timer = window.setTimeout(() => ((hiding = true), wake()), disappearAfter * 1000);
        } else if (dir < 0 && t <= 0) dir = 0;
      }
      if (hiding) {
        hidden = Math.min(1, hidden + dt / Math.max(0.01, disappearDuration));
        busy = true;
        if (hidden >= 1) {
          hiding = false;
          latest.current.onDisappearanceComplete?.();
        }
      }
      paint();
      frame = busy || dir !== 0 || hiding ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const play = () => {
      window.clearTimeout(timer);
      if (!started) {
        started = true;
        latest.current.onStart?.();
      }
      hidden = 0;
      hiding = false;
      dir = 1;
      wake();
    };
    const rewind = () => {
      window.clearTimeout(timer);
      dir = -1;
      wake();
    };
    paint();

    const host = scroller(container);
    const view = () => {
      const box = host?.getBoundingClientRect();
      return { top: box ? box.top : 0, height: box ? box.height : window.innerHeight };
    };
    let io: IntersectionObserver | undefined;
    const onScroll = () => {
      const { top, height } = view();
      const rect = el.getBoundingClientRect();
      const line = top + height * (1 - threshold);
      goal = clamp((line - rect.top) / Math.max(1, height * 0.4)) * total;
      wake();
    };
    // A jump past the line fires no observer entry.
    const onPass = () => {
      if (!started || dir < 0 || t <= 0) return;
      const { top, height } = view();
      if (el.getBoundingClientRect().top >= top + height * (1 - threshold)) rewind();
    };
    if (trigger === 'mount') play();
    else if (scrubbed) {
      (host ?? window).addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      onScroll();
    } else {
      io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            play();
            if (once && !leaves) io?.disconnect();
          } else if (started) {
            const { top, height } = view();
            const below = entry.boundingClientRect.top >= top + height * (1 - threshold) - 1;
            if (below ? !once : leaves) rewind();
          }
        },
        { root: host, rootMargin: `-${leaves ? Math.round(clamp(threshold) * 100) : 0}% 0px -${Math.round(clamp(threshold) * 100)}% 0px` },
      );
      io.observe(el);
      if (!once) (host ?? window).addEventListener('scroll', onPass, { passive: true });
    }
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      io?.disconnect();
      (host ?? window).removeEventListener('scroll', onScroll);
      (host ?? window).removeEventListener('scroll', onPass);
      window.removeEventListener('resize', onScroll);
      targets.forEach((node, i) => (node.style.cssText = saved[i]));
    };
  }, [blur, container, delay, disappearAfter, disappearDuration, disappearEase, duration, ease, effect, exit, initialOpacity, once, scrub, stagger, staggerFrom, threshold, trigger]);

  return (
    <div ref={root} data-slot="soft-reveal" className={['pk-soft-reveal', className].filter(Boolean).join(' ')} style={style}>
      {children}
    </div>
  );
}
