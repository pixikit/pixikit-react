'use client';

import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ElementType, type PointerEvent, type Ref } from 'react';
import { cn } from '@/lib/utils';

export type SpotlightTextHandle = {
  /** Bring the whole text to full brightness. */
  lightsOn: () => void;
  /** Go back to the spotlight. */
  lightsOff: () => void;
};

export type SpotlightTextProps = {
  /** The words drawn in outline. */
  text?: string;
  /** How far the spotlight reaches from the pointer, in pixels. */
  radius?: number;
  /** The outline of the letters. */
  strokeColor?: string;
  /** The ink the spotlight reveals. `currentColor` follows the text colour. */
  fillColor?: string;
  /** The letters' size: a number in pixels or any CSS length. It shrinks to fit a narrower container. */
  fontSize?: number | string;
  /** Any CSS font-family; `inherit` keeps the page font. */
  fontFamily?: string;
  /** The letters' weight, 100 to 900. */
  fontWeight?: number;
  /** The letters rise into place as the text scrolls into view. */
  riseOnScroll?: boolean;
  className?: string;
  /** The element the text renders in. */
  as?: 'div' | 'p' | 'span' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  /** Space between letters as a CSS length. */
  letterSpacing?: string;
  /** Line height as a multiple of the size. */
  lineHeight?: number;
  /** Text alignment. */
  align?: 'left' | 'center' | 'right';
  /** A CSS width such as 20ch; the text wraps inside it instead of staying on one line. Empty keeps one line. */
  maxWidth?: string;
  /** The text colour the ink follows when fillColor is currentColor; empty inherits. */
  color?: string;
  /** A glow colour around the lit letters; empty adds none. */
  tint?: string;
  /** How visible the text is outside the spotlight, from 0 (outline only) to 1. */
  baseOpacity?: number;
  /** How soft the spotlight edge is, from 0 (hard) to 1. */
  softness?: number;
  /** How slowly the light fades out when the pointer leaves, from 0 to 1. */
  trail?: number;
  /** How tightly the light follows the pointer, from 0 (lazy) to 1 (immediate). */
  follow?: number;
  /** What the light does without a pointer: wander across the text, rest at its centre, or stay off. */
  idle?: 'none' | 'drift' | 'center';
  /** How fast the light wanders when idle is drift. */
  driftSpeed?: number;
  /** Clicking switches the lights on, bringing the whole text to full brightness; clicking again returns to the spotlight. */
  clickToReveal?: boolean;
  /** Let the pointer move the light. */
  interactive?: boolean;
  ref?: Ref<SpotlightTextHandle>;
};

const QUERY = '(prefers-reduced-motion: reduce)';

/** Outlined text that fills with ink under a spotlight that follows the pointer. */
export function SpotlightText({
  text: textProp = 'Spotlight',
  radius = 160,
  strokeColor = 'var(--muted-foreground)',
  fillColor = 'currentColor',
  fontSize = 160,
  fontFamily = 'inherit',
  fontWeight = 700,
  riseOnScroll = false,
  className,
  as = 'div',
  letterSpacing = '-0.03em',
  lineHeight = 1.1,
  align = 'center',
  maxWidth = '',
  color = '',
  tint = '',
  baseOpacity = 0,
  softness = 0.6,
  trail = 0.5,
  follow = 1,
  idle = 'none',
  driftSpeed = 1,
  clickToReveal = false,
  interactive = true,
  ref,
}: SpotlightTextProps) {
  const Tag = as as ElementType;
  const [lit, setLit] = useState(false);
  const spot = useRef({ hover: false, tx: 0, ty: 0, cx: 0, cy: 0, follow: 1, idle: 'none', draw: () => {}, wake: () => {} });
  useImperativeHandle(ref, () => ({ lightsOn: () => setLit(true), lightsOff: () => setLit(false) }), []);
  const text = textProp || 'Spotlight';
  const root = useRef<HTMLElement>(null);
  const rise = useRef<HTMLSpanElement>(null);
  const outline = useRef<HTMLSpanElement>(null);
  const ink = useRef<HTMLSpanElement>(null);

  // The spot rides CSS variables, so following the pointer never re-renders.
  const move = (event: PointerEvent<HTMLElement>) => {
    const box = ink.current?.getBoundingClientRect();
    const s = spot.current;
    if (!interactive || !box || !root.current) return;
    s.tx = event.clientX - box.left;
    s.ty = event.clientY - box.top;
    if (s.follow >= 1) {
      s.cx = s.tx;
      s.cy = s.ty;
      s.draw();
    } else s.wake();
  };
  const enter = () => {
    if (!interactive) return;
    spot.current.hover = true;
    root.current?.style.setProperty('--spot-on', '1');
  };
  const leave = () => {
    if (!interactive) return;
    spot.current.hover = false;
    root.current?.style.setProperty('--spot-on', spot.current.idle === 'none' ? '0' : '1');
    spot.current.wake();
  };

  // Idle wandering and the lazy follow run on one frame loop.
  useEffect(() => {
    const el = root.current;
    const target = ink.current;
    if (!el || !target) return;
    const s = spot.current;
    s.follow = follow;
    s.idle = idle;
    const reduced = window.matchMedia(QUERY).matches;
    const wander = idle === 'drift' && !reduced;
    const k = follow >= 1 ? 1 : 0.03 + follow * 0.3;
    let frame = 0;
    let last = 0;
    let t = 0;
    s.draw = () => {
      el.style.setProperty('--spot-x', `${s.cx}px`);
      el.style.setProperty('--spot-y', `${s.cy}px`);
    };
    const tick = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const w = target.offsetWidth;
      const h = target.offsetHeight;
      if (!s.hover && idle !== 'none') {
        if (wander) {
          t += dt * driftSpeed;
          s.tx = w * (0.5 + 0.4 * Math.sin(t * 0.7));
          s.ty = h * (0.5 + 0.3 * Math.sin(t * 1.1 + 1));
        } else {
          s.tx = w / 2;
          s.ty = h / 2;
        }
      }
      const f = k >= 1 ? 1 : 1 - Math.pow(1 - k, dt * 60);
      const dx = s.tx - s.cx;
      const dy = s.ty - s.cy;
      s.cx += dx * f;
      s.cy += dy * f;
      s.draw();
      if (s.hover || wander || Math.abs(dx) + Math.abs(dy) > 0.4) frame = requestAnimationFrame(tick);
    };
    s.wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    if (idle !== 'none') {
      s.cx = target.offsetWidth / 2;
      s.cy = target.offsetHeight / 2;
      if (!s.hover) el.style.setProperty('--spot-on', '1');
      s.wake();
    } else if (!s.hover) el.style.setProperty('--spot-on', '0');
    return () => {
      cancelAnimationFrame(frame);
      s.wake = () => {};
    };
  }, [idle, follow, driftSpeed]);

  // Shrinks the letters when the line is wider than the container.
  useEffect(() => {
    const box = root.current;
    const line = outline.current;
    if (!box || !line) return;
    let live = true;
    const fit = () => {
      box.style.setProperty('--pk-spotlight-text-fit', '1');
      const natural = line.scrollWidth;
      const room = box.clientWidth;
      const k = natural > room && natural > 0 ? room / natural : 1;
      box.style.setProperty('--pk-spotlight-text-fit', k.toFixed(4));
    };
    fit();
    document.fonts?.ready.then(() => live && fit());
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [text, fontSize, fontFamily, fontWeight]);

  useEffect(() => {
    const box = root.current;
    const el = rise.current;
    if (!riseOnScroll || !box || !el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    // From the moment the top edge enters the viewport until it is a quarter of the viewport up.
    const update = () => {
      frame = 0;
      const top = box.getBoundingClientRect().top;
      const vh = window.innerHeight || 1;
      const p = Math.min(1, Math.max(0, (vh - top) / (vh * 0.25)));
      el.style.transform = `translateY(${((1 - p) * 30).toFixed(2)}%)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const listen = (on: boolean) => {
      if (on) {
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
      } else {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      listen(entry.isIntersecting);
      if (entry.isIntersecting) onScroll();
    });
    update();
    io.observe(box);
    return () => {
      io.disconnect();
      listen(false);
      cancelAnimationFrame(frame);
      el.style.transform = '';
    };
  }, [riseOnScroll]);

  const edge = Math.min(100, 15 + 100 * Math.min(1, Math.max(0, softness)));
  const mask = lit ? 'none' : `radial-gradient(circle ${radius}px at var(--spot-x, 50%) var(--spot-y, 50%), #000 0%, rgb(0 0 0 / 0.55) ${(edge * 0.6).toFixed(1)}%, transparent ${edge.toFixed(1)}%)`;
  const wrap = maxWidth !== '';

  return (
    <Tag
      ref={root}
      data-slot="spotlight-text"
      data-lit={lit ? '' : undefined}
      onPointerMove={move}
      onPointerEnter={enter}
      onPointerLeave={leave}
      onClick={clickToReveal ? () => setLit((on) => !on) : undefined}
      className={cn(
        'relative w-full overflow-hidden select-none text-[length:calc(var(--pk-spotlight-text-size)*var(--pk-spotlight-text-fit,1))]',
        className,
      )}
      style={
        {
          '--pk-spotlight-text-size': typeof fontSize === 'number' ? `${fontSize}px` : fontSize || '160px',
          fontFamily: fontFamily && fontFamily !== 'inherit' ? fontFamily : undefined,
          color: color || undefined,
          maxWidth: wrap ? maxWidth : undefined,
          marginLeft: wrap && align !== 'left' ? 'auto' : undefined,
          marginRight: wrap && align === 'center' ? 'auto' : undefined,
          cursor: clickToReveal ? 'pointer' : undefined,
        } as CSSProperties
      }
    >
      <span
        ref={rise}
        className="relative block whitespace-nowrap text-center leading-[1.1] tracking-[-0.03em] will-change-transform"
        style={{ fontWeight, letterSpacing, lineHeight, textAlign: align, whiteSpace: wrap ? 'normal' : undefined }}
      >
        <span
          ref={outline}
          className="block"
          style={{ color: baseOpacity > 0 ? `color-mix(in srgb, ${fillColor} ${Math.round(baseOpacity * 100)}%, transparent)` : 'transparent', WebkitTextStroke: `1px ${strokeColor}` }}
        >
          {text}
        </span>
        <span
          ref={ink}
          aria-hidden
          data-static={idle === 'none' && !clickToReveal ? '' : undefined}
          className="absolute inset-0 block transition-opacity duration-300 ease-out [@media(hover:none)]:data-[static]:hidden"
          style={
            {
              color: fillColor,
              WebkitTextStroke: `1px ${fillColor}`,
              opacity: lit ? 1 : 'var(--spot-on, 0)',
              transitionDuration: `${(trail * 0.6).toFixed(2)}s`,
              textShadow: tint ? `0 0 0.25em ${tint}` : undefined,
              WebkitMaskImage: mask,
              maskImage: mask,
            } as CSSProperties
          }
        >
          {text}
        </span>
      </span>
    </Tag>
  );
}
