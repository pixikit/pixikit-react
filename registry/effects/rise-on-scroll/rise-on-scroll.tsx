'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { cn } from '@/lib/utils';

export type RiseOnScrollProps = {
  /** The text to animate. Plain text is split into letters or words; anything else moves in as one piece. */
  children?: ReactNode;
  /** The text, when no children are given. */
  text?: string;
  /** A ref to the element that scrolls. Leave it out to use the page. */
  scrollContainerRef?: RefObject<HTMLElement | null>;
  /** How the pieces arrive: stretched up out of a slot, rolled in on a drum, gathered from random spots, pulled into focus, or growing in on a wave. */
  effect?: 'float' | 'flip' | 'scatter' | 'blur' | 'wave';
  /** Animate each letter on its own or each word as one piece. */
  splitBy?: 'chars' | 'words';
  /** Whether the pieces come in from below or from above. */
  direction?: 'up' | 'down';
  /** Which pieces go first. Random looks the same on every visit. */
  order?: 'start' | 'end' | 'center' | 'edges' | 'random';
  /** The colour the pieces start in before they settle into the text colour. */
  fromColor?: string;
  /** The length of each piece's move compared to the stagger. Higher values move the pieces more together. */
  animationDuration?: number;
  /** The easing: 'power1' to 'power4', 'sine', 'expo', 'circ', 'back' or 'elastic' with '.in', '.out' or '.inOut', or 'none'. */
  ease?: string;
  /** The delay between pieces. Higher values form the text one piece at a time. */
  stagger?: number;
  /** How far the pieces travel, as a percentage of their height. */
  distance?: number;
  /** How tall the pieces are stretched while they rise in the float effect. 1 keeps their shape. */
  stretch?: number;
  /** How long the pieces take to catch up with the scroll, in seconds. 0 ties them to it directly. */
  smoothing?: number;
  /** The scroll position where the animation starts, as "<element edge> <viewport edge>". */
  scrollStart?: string;
  /** The scroll position where the pieces settle. Text near the end of the page still settles fully. */
  scrollEnd?: string;
  /** Extra class names for the heading. */
  containerClassName?: string;
  /** Extra class names for the text. */
  textClassName?: string;
  className?: string;
  style?: CSSProperties;
};

/** Reads one side of a scroll position such as 'bottom', 'center', '20%' or 'bottom-=40%' as pixels of `size`. */
function edge(token: string, size: number): number {
  const match = /^(top|center|bottom|-?[\d.]+%|-?[\d.]+(?:px)?)?(?:([+-])=([\d.]+)(%|px)?)?$/.exec(token.trim());
  if (!match) return 0;
  const [, base = 'top', sign, amount, unit] = match;
  let at = base === 'top' ? 0 : base === 'center' ? size / 2 : base === 'bottom' ? size : base.endsWith('%') ? (parseFloat(base) / 100) * size : parseFloat(base);
  if (sign && amount) at += (sign === '-' ? -1 : 1) * (unit === '%' ? (parseFloat(amount) / 100) * size : parseFloat(amount));
  return at;
}

/** How far the scroll has run from `start` to `end`, 0 to 1. Each is '<element edge> <viewport edge>'. */
function scrollProgress(el: HTMLElement, scroller: HTMLElement | null | undefined, start: string, end: string): number {
  const rect = el.getBoundingClientRect();
  const frame = scroller ? scroller.getBoundingClientRect() : { top: 0, height: window.innerHeight };
  const view = scroller ? scroller.clientHeight * (frame.height / Math.max(scroller.offsetHeight, 1)) : frame.height;
  const gap = (spec: string) => {
    const [own = 'top', port = 'bottom'] = spec.trim().split(/\s+/);
    return frame.top + edge(port, view) - (rect.top + edge(own, rect.height));
  };
  const left = scroller ? scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop : document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
  const from = gap(start);
  const to = gap(end);
  let span = from - to;
  const short = -(to + Math.max(0, left));
  if (short > 0) span -= short;
  return span <= 0 ? (from >= 0 ? 1 : 0) : Math.min(1, Math.max(0, from / span));
}

/** Reads ease names such as 'power3.out', 'back.inOut(2)', 'elastic.out(1, 0.45)' or 'none'. */
function parseEase(name: string): (t: number) => number {
  const match = /^([a-z]+)(\d)?(?:\.(inOut|in|out))?(?:\(([^)]*)\))?$/i.exec(name.trim());
  if (!match) return (t) => 1 - (1 - t) ** 3;
  const [, family, digit, mode = 'out', args = ''] = match;
  const nums = args.split(',').map(Number).filter((v) => Number.isFinite(v));
  let rise: (t: number) => number;
  switch (family.toLowerCase()) {
    case 'none':
    case 'linear':
      return (t) => t;
    case 'power': {
      const power = Number(digit ?? 1) + 1;
      rise = (t) => t ** power;
      break;
    }
    case 'sine':
      rise = (t) => 1 - Math.cos((t * Math.PI) / 2);
      break;
    case 'expo':
      rise = (t) => (t === 0 ? 0 : 2 ** (10 * (t - 1)));
      break;
    case 'circ':
      rise = (t) => 1 - Math.sqrt(1 - t * t);
      break;
    case 'back': {
      const swing = nums[0] ?? 1.70158;
      rise = (t) => t * t * ((swing + 1) * t - swing);
      break;
    }
    case 'elastic': {
      const amp = Math.max(1, nums[0] ?? 1);
      const period = nums[1] ?? 0.3;
      const shift = (period / (2 * Math.PI)) * Math.asin(1 / amp);
      rise = (t) => (t === 0 || t === 1 ? t : -amp * 2 ** (10 * (t - 1)) * Math.sin(((t - 1 - shift) * 2 * Math.PI) / period));
      break;
    }
    default:
      rise = (t) => t ** 3;
  }
  if (mode === 'in') return rise;
  if (mode === 'out') return (t) => 1 - rise(1 - t);
  return (t) => (t < 0.5 ? rise(t * 2) / 2 : 1 - rise((1 - t) * 2) / 2);
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const noise = (i: number, salt: number) => ((Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453) % 1 + 1) % 1;

/** A heading whose letters float up into place as it scrolls into view, stretched and staggered, tied to the scroll position. */
export function RiseOnScroll({
  children,
  text = 'Float into view',
  scrollContainerRef,
  effect = 'float',
  splitBy = 'chars',
  direction = 'up',
  order = 'start',
  fromColor = 'currentColor',
  animationDuration = 1,
  ease = 'back.inOut(2)',
  stagger = 0.03,
  distance = 120,
  stretch = 2.3,
  smoothing = 0,
  scrollStart = 'center bottom+=50%',
  scrollEnd = 'bottom bottom-=40%',
  containerClassName = '',
  textClassName = '',
  className,
  style,
}: RiseOnScrollProps) {
  const root = useRef<HTMLHeadingElement>(null);
  const live = useRef({ effect, direction, order, fromColor, animationDuration, ease, stagger, distance, stretch, smoothing, scrollStart, scrollEnd });
  useEffect(() => {
    live.current = { effect, direction, order, fromColor, animationDuration, ease, stagger, distance, stretch, smoothing, scrollStart, scrollEnd };
  });
  const content = children ?? text;
  const plain = typeof content === 'string' ? content : null;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const pieces = Array.from(el.querySelectorAll<HTMLElement>('[data-piece]'));
    const n = pieces.length;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scroller = scrollContainerRef?.current;
    let frame = 0;
    let last = 0;
    let shown = 0;

    const paint = (level: number) => {
      const o = live.current;
      const easing = parseEase(o.ease);
      const mid = (n - 1) / 2;
      const span = Math.max(o.animationDuration, 0.01);
      const total = span + o.stagger * Math.max(0, n - 1);
      const way = o.direction === 'down' ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const rank = o.order === 'end' ? n - 1 - i : o.order === 'center' ? Math.abs(i - mid) : o.order === 'edges' ? mid - Math.abs(i - mid) : o.order === 'random' ? noise(i, 1) * (n - 1) : i;
        const raw = clamp01((level * total - rank * o.stagger) / span);
        const p = easing(raw);
        const away = 1 - p;
        const style = pieces[i].style;
        let transform = '';
        let opacity = clamp01(raw * 3);
        let filter = '';
        if (o.effect === 'float') {
          transform = `translateY(${away * o.distance * way}%) scale(${1 - 0.3 * away}, ${1 + (o.stretch - 1) * away})`;
        } else if (o.effect === 'flip') {
          transform = `perspective(800px) translateY(${away * o.distance * 0.5 * way}%) rotateX(${away * -100 * way}deg)`;
        } else if (o.effect === 'scatter') {
          transform = `translate(${(noise(i, 2) - 0.5) * 2 * o.distance * away}%, ${(noise(i, 3) - 0.5) * 2 * o.distance * away}%) rotate(${(noise(i, 4) - 0.5) * 140 * away}deg) scale(${1 - 0.5 * away})`;
        } else if (o.effect === 'blur') {
          transform = `translateY(${away * o.distance * 0.25 * way}%) scale(${1 + 0.25 * away})`;
          filter = away > 0.001 ? `blur(${away * 14}px)` : '';
          opacity = clamp01(raw * 1.5);
        } else {
          const swell = Math.sin(Math.PI * clamp01(raw));
          transform = `translateY(${(away * o.distance * 0.4 - swell * o.distance * 0.2) * way}%) scale(${0.5 + 0.5 * p})`;
          opacity = clamp01(raw * 1.2);
        }
        style.transform = transform;
        style.opacity = String(opacity);
        style.filter = filter;
        style.color = o.fromColor && o.fromColor !== 'currentColor' && raw < 1 ? `color-mix(in oklab, ${o.fromColor} ${Math.round((1 - raw) * 100)}%, currentColor)` : '';
      }
    };

    const tick = (now: number) => {
      const o = live.current;
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      const goal = scrollProgress(el, scroller, o.scrollStart, o.scrollEnd);
      shown += (goal - shown) * (o.smoothing > 0 ? 1 - Math.pow(0.01, dt / o.smoothing) : 1);
      paint(shown);
      frame = Math.abs(goal - shown) < 0.0005 ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame || still) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    if (still) paint(1);
    else wake();
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    const io = new IntersectionObserver(wake);
    io.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      target.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
    };
  }, [plain, splitBy, scrollContainerRef]);

  const origin = direction === 'down' ? '50% 100%' : '50% 0%';
  const piece = (value: ReactNode, key: number) => (
    <span key={key} data-piece="" className="inline-block will-change-[opacity,transform]" style={{ transformOrigin: origin }}>
      {value}
    </span>
  );

  return (
    <h2 data-slot="rise-on-scroll" ref={root} className={cn('m-0 block overflow-hidden text-[clamp(1.6rem,8vw,10rem)] font-black leading-[1.5]', className) + (containerClassName ? ` ${containerClassName}` : '')} style={style}>
      {plain !== null ? <span className="sr-only">{plain}</span> : null}
      <span aria-hidden={plain !== null ? true : undefined} className={'inline-block text-center' + (textClassName ? ` ${textClassName}` : '')}>
        {plain === null
          ? piece(content, 0)
          : plain.split(/(\s+)/).map((token, i) =>
              /^\s+$/.test(token) ? (
                token
              ) : splitBy === 'chars' ? (
                <span key={i} className="inline-block whitespace-nowrap">
                  {Array.from(token).map((ch, c) => piece(ch, c))}
                </span>
              ) : (
                piece(token, i)
              ),
            )}
      </span>
    </h2>
  );
}
