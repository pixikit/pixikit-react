'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import './enter-motion.css';

export type EnterMotionProps = {
  /** The content to animate. */
  children?: ReactNode;
  /** The scroll container that drives the animation, as a selector or an element; the page when not set. */
  container?: string | HTMLElement;
  /** How far the content travels into place, in pixels. */
  distance?: number;
  /** The axis the content travels along. */
  direction?: 'vertical' | 'horizontal';
  /** Comes in from the opposite side: from above, or from the left. */
  reverse?: boolean;
  /** Length of the animation, in seconds. */
  duration?: number;
  /** A GSAP-style ease name, such as 'expo.out', 'back.out(1.7)' or 'elastic.out(1, 0.3)'. */
  ease?: string;
  /** The opacity the content starts from. */
  initialOpacity?: number;
  /** Fades the content in; turn off to keep it fully opaque while it moves. */
  animateOpacity?: boolean;
  /** The scale the content starts from. */
  scale?: number;
  /** The blur the content starts from, in pixels; it comes into focus as it lands. */
  blur?: number;
  /** The rotation the content starts from, in degrees. */
  rotate?: number;
  /** Tips the content back in 3D, in degrees, so it flips up into place. */
  tilt?: number;
  /** Reveals the content behind a soft moving edge instead of all at once. */
  wipe?: 'none' | 'up' | 'down' | 'left' | 'right' | 'center';
  /** How far into the viewport the top of the content must be before it animates, 0 to 1. */
  threshold?: number;
  /** Wait before the animation starts, in seconds. */
  delay?: number;
  /** Animates each direct child in turn, this many seconds apart. */
  stagger?: number;
  /** Which child goes first when staggering. */
  staggerFrom?: 'start' | 'end' | 'center' | 'edges' | 'random';
  /** Animate when the content scrolls into view, or right away. */
  trigger?: 'scroll' | 'mount';
  /** Plays once; turn off to replay on every entry and reverse on the way out. */
  once?: boolean;
  /** Ties the animation to the scroll position; a number smooths it, in seconds. */
  scrub?: boolean | number;
  /** Hides the content again this many seconds after it appears; 0 keeps it shown. */
  disappearAfter?: number;
  /** Length of the hide animation, in seconds. */
  disappearDuration?: number;
  /** GSAP-style ease of the hide animation. */
  disappearEase?: string;
  /** Called when the animation starts. */
  onStart?: () => void;
  /** Called when the animation finishes. */
  onComplete?: () => void;
  /** Called when the hide animation finishes. */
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

const WIPES: Record<string, string> = { up: 'to top', down: 'to bottom', left: 'to left', right: 'to right' };

/** Animates its content into place on scroll or on mount. */
export function EnterMotion({
  children,
  container,
  distance = 100,
  direction = 'vertical',
  reverse = false,
  duration = 0.8,
  ease = 'power3.out',
  initialOpacity = 0,
  animateOpacity = true,
  scale = 1,
  blur = 0,
  rotate = 0,
  tilt = 0,
  wipe = 'none',
  threshold = 0.1,
  delay = 0,
  stagger = 0,
  staggerFrom = 'start',
  trigger = 'scroll',
  once = true,
  scrub = false,
  disappearAfter = 0,
  disappearDuration = 0.5,
  disappearEase = 'power3.in',
  onStart,
  onComplete,
  onDisappearanceComplete,
  className,
  style,
}: EnterMotionProps) {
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
    const offsets = order.map((rank) => delay + (rank - first) * stagger);
    const seconds = Math.max(0.01, duration);
    const total = Math.max(...offsets) + seconds;
    const scrubbed = scrub !== false && trigger === 'scroll';
    const leaves = false;
    const curve = parseEase(ease);
    const fade = parseEase(disappearEase);
    const side = reverse ? -1 : 1;

    const apply = (node: HTMLElement, k: number, gone: number) => {
      const e = curve(k);
      const rest = 1 - e;
      const g = fade(gone);
      const move = (rest - g) * distance * side;
      const size = (scale + (1 - scale) * e) * (1 - 0.2 * g);
      const parts = [
        tilt ? 'perspective(900px)' : '',
        direction === 'horizontal' ? `translate3d(${move.toFixed(2)}px, 0, 0)` : `translate3d(0, ${move.toFixed(2)}px, 0)`,
        rotate ? `rotate(${(rotate * rest * side).toFixed(2)}deg)` : '',
        tilt ? `rotateX(${(-tilt * rest).toFixed(2)}deg)` : '',
        size !== 1 ? `scale(${size.toFixed(4)})` : '',
      ];
      node.style.transform = k >= 1 && g <= 0 ? '' : parts.filter(Boolean).join(' ');
      const shown = animateOpacity ? initialOpacity + (1 - initialOpacity) * e : 1;
      node.style.opacity = String(shown * (1 - g));
      node.style.filter = blur > 0 && k < 1 ? `blur(${(blur * rest).toFixed(2)}px)` : '';
      if (wipe !== 'none') {
        const edge = e * 140;
        const mask =
          k >= 1
            ? ''
            : wipe === 'center'
              ? `radial-gradient(ellipse farthest-corner at center, #000 ${edge - 40}%, transparent ${edge}%)`
              : `linear-gradient(${WIPES[wipe]}, #000 ${edge - 40}%, transparent ${edge}%)`;
        node.style.setProperty('-webkit-mask-image', mask);
        node.style.setProperty('mask-image', mask);
      }
      node.style.willChange = k > 0 && k < 1 ? 'transform, opacity' : '';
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
  }, [animateOpacity, blur, container, delay, direction, disappearAfter, disappearDuration, disappearEase, distance, duration, ease, initialOpacity, once, reverse, rotate, scale, scrub, stagger, staggerFrom, threshold, tilt, trigger, wipe]);

  return (
    <div ref={root} data-slot="enter-motion" className={['pk-enter-motion', className].filter(Boolean).join(' ')} style={style}>
      {children}
    </div>
  );
}
