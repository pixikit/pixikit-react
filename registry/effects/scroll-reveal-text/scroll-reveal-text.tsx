'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { cn } from '@/lib/utils';

export type ScrollRevealTextProps = {
  /** The text to reveal. Plain text is split into words, characters or lines; anything else is revealed as one piece. */
  children?: ReactNode;
  /** The text, when no children are given. */
  text?: string;
  /** A ref to the element that scrolls. Leave it out to use the page. */
  scrollContainerRef?: RefObject<HTMLElement | null>;
  /** An accent each piece lights up to while it is being revealed. Empty for no highlight. */
  highlightColor?: string;
  /** Scrub ties the reveal to the scroll position; enter plays it once when the text scrolls into view. */
  mode?: 'scrub' | 'enter';
  /** What each step of the reveal is. Lines regroup on resize. */
  splitBy?: 'words' | 'chars' | 'lines';
  /** How each piece appears: brightens in place, slides up from behind its baseline, stands up from flat, or pops up from small. */
  effect?: 'fade' | 'rise' | 'flip' | 'scale';
  /** The spacing between pieces. Higher values reveal them one at a time instead of in a soft wave. In enter mode it is in seconds. */
  stagger?: number;
  /** How long each piece takes to appear in enter mode, in seconds. */
  duration?: number;
  /** How long the reveal takes to catch up with the scroll, in seconds. 0 ties it to the scroll directly. */
  smoothing?: number;
  /** Starts each piece out of focus and sharpens it as it appears. */
  enableBlur?: boolean;
  /** How blurred the pieces start, in pixels. */
  blurStrength?: number;
  /** The opacity of the pieces before they are revealed, 0 to 1. */
  baseOpacity?: number;
  /** The tilt of the whole block before it levels out, in degrees. */
  baseRotation?: number;
  /** How far below its place each piece starts, in pixels. */
  baseOffset?: number;
  /** The scroll position where the block finishes leveling out in scrub mode, as "<element edge> <viewport edge>". */
  rotationEnd?: string;
  /** The scroll position where every piece is fully revealed in scrub mode. Text near the end of the page still finishes. */
  wordAnimationEnd?: string;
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

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** A paragraph that reveals word by word as it scrolls into view: each piece sharpens and brightens while the block levels out. */
export function ScrollRevealText({
  children,
  text = 'Good ideas rarely arrive all at once. They come into focus one word at a time, the way a room does when your eyes adjust to the dark.',
  scrollContainerRef,
  highlightColor = '',
  mode = 'scrub',
  splitBy = 'words',
  effect = 'fade',
  stagger = 0.05,
  duration = 0.8,
  smoothing = 0,
  enableBlur = true,
  blurStrength = 4,
  baseOpacity = 0.1,
  baseRotation = 3,
  baseOffset = 0,
  rotationEnd = 'bottom bottom',
  wordAnimationEnd = 'bottom bottom',
  containerClassName = '',
  textClassName = '',
  className,
  style,
}: ScrollRevealTextProps) {
  const root = useRef<HTMLHeadingElement>(null);
  const live = useRef({ highlightColor, effect, stagger, duration, smoothing, enableBlur, blurStrength, baseOpacity, baseRotation, baseOffset, rotationEnd, wordAnimationEnd });
  useEffect(() => {
    live.current = { highlightColor, effect, stagger, duration, smoothing, enableBlur, blurStrength, baseOpacity, baseRotation, baseOffset, rotationEnd, wordAnimationEnd };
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
    let group = pieces.map((_, i) => i);
    let count = n;
    let frame = 0;
    let last = 0;
    let shown = 0;
    let turn = 0;
    let entered = -1;
    let clock = 0;
    let visible = false;

    const regroup = () => {
      if (splitBy !== 'lines') return;
      let line = -1;
      let top = NaN;
      group = pieces.map((p) => {
        if (p.offsetTop !== top) {
          top = p.offsetTop;
          line++;
        }
        return line;
      });
      count = line + 1;
    };

    const paint = (progress: (index: number) => number, level: number) => {
      const o = live.current;
      for (let i = 0; i < n; i++) {
        const p = progress(group[i]);
        const e = 1 - (1 - p) ** 2;
        const style = pieces[i].style;
        style.opacity = String(o.baseOpacity + (1 - o.baseOpacity) * e);
        style.filter = o.enableBlur && p < 1 ? `blur(${(1 - e) * o.blurStrength}px)` : '';
        let transform = o.baseOffset ? `translateY(${(1 - e) * o.baseOffset}px)` : '';
        if (o.effect === 'rise') transform += ` translateY(${(1 - e) * 100}%)`;
        else if (o.effect === 'flip') transform += ` perspective(600px) rotateX(${(1 - e) * -90}deg)`;
        else if (o.effect === 'scale') transform += ` scale(${0.3 + 0.7 * e})`;
        style.transform = transform;
        style.color = o.highlightColor && p > 0 && p < 1 ? `color-mix(in oklab, ${o.highlightColor} ${Math.round(Math.sin(Math.PI * p) * 100)}%, currentColor)` : '';
      }
      el.style.transform = o.baseRotation ? `rotate(${(1 - level) * o.baseRotation}deg)` : '';
    };

    const tick = (now: number) => {
      const o = live.current;
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      clock += dt;
      if (mode === 'enter') {
        if (entered < 0) {
          paint(() => 0, 0);
          frame = 0;
          return;
        } else {
          const t = clock - entered;
          paint((g) => clamp01((t - g * o.stagger) / Math.max(o.duration, 0.01)), clamp01(t / Math.max(o.duration, 0.01)));
          if (t > (count - 1) * o.stagger + o.duration) {
            frame = 0;
            return;
          }
        }
      } else {
        const goal = scrollProgress(el, scroller, 'top bottom', o.wordAnimationEnd);
        const level = scrollProgress(el, scroller, 'top bottom', o.rotationEnd);
        const rate = o.smoothing > 0 ? 1 - Math.pow(0.01, dt / o.smoothing) : 1;
        shown += (goal - shown) * rate;
        turn += (level - turn) * rate;
        const gap = o.stagger * 2;
        const total = 1 + gap * Math.max(0, count - 1);
        paint((g) => clamp01(shown * total - g * gap), turn);
        if (Math.abs(goal - shown) < 0.0005 && Math.abs(level - turn) < 0.0005) {
          frame = 0;
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame || still) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    regroup();
    if (still) paint(() => 1, 1);
    else {
      paint(() => 0, 0);
      wake();
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && mode === 'enter' && entered < 0) entered = clock;
      if (visible) wake();
    });
    io.observe(el);
    const target: HTMLElement | Window = scroller ?? window;
    const onScroll = () => wake();
    target.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    const ro = new ResizeObserver(() => {
      regroup();
      wake();
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      target.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [plain, mode, splitBy, scrollContainerRef]);

  const clipped = effect === 'rise';
  const piece = (value: ReactNode, key: number) =>
    clipped ? (
      <span key={key} className="inline-block overflow-hidden align-bottom">
        <span data-piece="" className="inline-block will-change-[opacity,filter,transform]">
          {value}
        </span>
      </span>
    ) : (
      <span key={key} data-piece="" className="inline-block will-change-[opacity,filter,transform]">
        {value}
      </span>
    );

  return (
    <h2 data-slot="scroll-reveal-text" ref={root} className={cn('m-0 block origin-[0%_50%] text-[clamp(1.6rem,4vw,3rem)] font-semibold leading-normal', className) + (containerClassName ? ` ${containerClassName}` : '')} style={style}>
      {plain !== null ? <span className="sr-only">{plain}</span> : null}
      <span aria-hidden={plain !== null ? true : undefined} className={'block' + (textClassName ? ` ${textClassName}` : '')}>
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
