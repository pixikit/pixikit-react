'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { cn } from '@/lib/utils';

export type ScrollVelocityTextProps = {
  /** A ref to a custom scroll container. Leave it out to use the page. */
  scrollContainerRef?: RefObject<HTMLElement | null>;
  /** The rows. Each item is repeated across its row; strings, elements and icons all work. */
  texts?: ReactNode[];
  /** The base speed, in pixels per second. The direction flips for odd rows. */
  velocity?: number;
  /** The text colour of the rows. Follows the surrounding text when left out. */
  color?: string;
  /** The size of the row text. Numbers are pixels. */
  fontSize?: number | string;
  /** The weight of the row text. */
  fontWeight?: number | string;
  /** How far the rows lean into their motion at full speed, in degrees. */
  skewWithVelocity?: number;
  /** How much taller the rows stretch at full speed, as a fraction of their height. Negative squashes them. */
  scaleWithVelocity?: number;
  /** Lets people grab a row to scrub it, then throw it to glide on. */
  draggable?: boolean;
  /** Draws every other row as outlined text. */
  outlineAlternate?: boolean;
  /** Extra space between the repeated copies, in pixels. */
  gap?: number;
  /** The damping of the spring that smooths the scroll speed. */
  damping?: number;
  /** The stiffness of the spring that smooths the scroll speed. */
  stiffness?: number;
  /** How many copies of the text each row repeats. */
  numCopies?: number;
  /** Shown between the repeated copies, like a dot or a slash. Empty leaves a space. */
  separator?: ReactNode;
  /** Fades the rows out at the left and right edges. */
  fadeEdges?: boolean;
  /** Glides a row to a stop while the pointer is over it. */
  pauseOnHover?: boolean;
  /** The scroll speed range, in pixels per second, that maps to the multiplier range. */
  velocityMappingInput?: number[];
  /** The speed multiplier range the scroll speed maps to. */
  velocityMappingOutput?: number[];
  /** Extra class names for each row. */
  parallaxClassName?: string;
  /** Extra class names for the moving track of each row. */
  scrollerClassName?: string;
  /** Inline styles for each row. */
  parallaxStyle?: CSSProperties;
  /** Inline styles for the moving track of each row. */
  scrollerStyle?: CSSProperties;
  className?: string;
  style?: CSSProperties;
};

/** Rows of repeated text that drift in alternating directions and speed up, lean and stretch with the scroll. */
export function ScrollVelocityText({
  scrollContainerRef,
  texts = [],
  velocity = 100,
  color,
  fontSize,
  fontWeight,
  skewWithVelocity = 0,
  scaleWithVelocity = 0,
  draggable = false,
  outlineAlternate = false,
  gap = 0,
  damping = 50,
  stiffness = 400,
  numCopies = 6,
  separator = '',
  fadeEdges = false,
  pauseOnHover = false,
  velocityMappingInput = [0, 1000],
  velocityMappingOutput = [0, 5],
  parallaxClassName = 'parallax',
  scrollerClassName = 'scroller',
  parallaxStyle,
  scrollerStyle,
  className,
  style,
}: ScrollVelocityTextProps) {
  const root = useRef<HTMLDivElement>(null);
  const live = useRef({ velocity, skewWithVelocity, scaleWithVelocity, draggable, damping, stiffness, pauseOnHover, velocityMappingInput, velocityMappingOutput });
  useEffect(() => {
    live.current = { velocity, skewWithVelocity, scaleWithVelocity, draggable, damping, stiffness, pauseOnHover, velocityMappingInput, velocityMappingOutput };
  });
  const copies = Math.max(2, Math.min(40, Math.round(numCopies)));

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const rows = Array.from(el.querySelectorAll<HTMLElement>('[data-row]'));
    const tracks = rows.map((row) => row.querySelector<HTMLElement>('[data-track]'));
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scroller = scrollContainerRef?.current;
    const n = rows.length;
    const x = new Float32Array(n);
    const fling = new Float32Array(n);
    const pace = new Float32Array(n).fill(1);
    const way = new Float32Array(n).fill(1);
    let widths = new Float32Array(n);
    let frame = 0;
    let visible = false;
    let last = 0;
    let lastScroll = scroller ? scroller.scrollTop : window.scrollY;
    let speed = 0;
    let rate = 0;
    let hover = -1;
    let drag: { row: number; x: number; t: number } | null = null;

    const measure = () => {
      widths = Float32Array.from(tracks, (track) => track?.querySelector<HTMLElement>('[data-copy]')?.offsetWidth ?? 0);
    };

    const tick = (now: number) => {
      const o = live.current;
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      const at = scroller ? scroller.scrollTop : window.scrollY;
      const measured = dt > 0 ? (at - lastScroll) / dt : 0;
      lastScroll = at;
      rate += (o.stiffness * (measured - speed) - o.damping * rate) * dt;
      speed += rate * dt;
      const [inLo = 0, inHi = 1000] = o.velocityMappingInput;
      const [outLo = 0, outHi = 5] = o.velocityMappingOutput;
      const boost = outLo + (outHi - outLo) * Math.min(1, Math.max(0, (Math.abs(speed) - inLo) / Math.max(inHi - inLo, 1)));
      for (let i = 0; i < n; i++) {
        const track = tracks[i];
        const width = widths[i];
        if (!track || width <= 0) continue;
        if (Math.abs(speed) > 4) way[i] = speed < 0 ? -1 : 1;
        pace[i] += ((o.pauseOnHover && hover === i ? 0 : 1) - pace[i]) * (1 - Math.pow(0.004, dt));
        const base = (i % 2 === 0 ? 1 : -1) * o.velocity * way[i];
        let moved = 0;
        if (drag?.row !== i) {
          moved = base * (1 + boost) * pace[i] * dt + fling[i] * dt;
          fling[i] *= Math.pow(0.08, dt);
          x[i] += moved;
        }
        x[i] = ((x[i] % width) - width) % width;
        const drive = Math.min(1, (boost / Math.max(outHi, 0.001)) + Math.abs(fling[i]) / 2500);
        const lean = o.skewWithVelocity * drive * (base + fling[i] < 0 ? 1 : -1);
        track.style.transform = `translate3d(${x[i]}px, 0, 0) skewX(${lean}deg) scaleY(${1 + o.scaleWithVelocity * drive})`;
      }
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (still || !visible) return;
      last = performance.now();
      lastScroll = scroller ? scroller.scrollTop : window.scrollY;
      frame = requestAnimationFrame(tick);
    };

    measure();
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(el);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure).catch(() => {});
    const scale = () => el.offsetWidth / Math.max(el.getBoundingClientRect().width, 1);
    const onDown = (event: PointerEvent) => {
      if (!live.current.draggable) return;
      const row = rows.indexOf(event.currentTarget as HTMLElement);
      if (row < 0) return;
      drag = { row, x: event.clientX, t: performance.now() };
      fling[row] = 0;
      rows[row].setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!drag) return;
      const now = performance.now();
      const dx = (event.clientX - drag.x) * scale();
      x[drag.row] += dx;
      fling[drag.row] = fling[drag.row] * 0.6 + (dx / Math.max((now - drag.t) / 1000, 0.001)) * 0.4;
      drag.x = event.clientX;
      drag.t = now;
    };
    const onUp = () => {
      if (drag) fling[drag.row] = 0;
      drag = null;
    };
    const onEnter = (event: PointerEvent) => {
      hover = rows.indexOf(event.currentTarget as HTMLElement);
    };
    const onLeave = () => {
      hover = -1;
    };
    rows.forEach((row) => {
      row.addEventListener('pointerdown', onDown);
      row.addEventListener('pointermove', onMove);
      row.addEventListener('pointerup', onUp);
      row.addEventListener('pointercancel', onUp);
      row.addEventListener('pointerenter', onEnter);
      row.addEventListener('pointerleave', onLeave);
    });
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      rows.forEach((row) => {
        row.removeEventListener('pointerdown', onDown);
        row.removeEventListener('pointermove', onMove);
        row.removeEventListener('pointerup', onUp);
        row.removeEventListener('pointercancel', onUp);
        row.removeEventListener('pointerenter', onEnter);
        row.removeEventListener('pointerleave', onLeave);
      });
    };
  }, [texts.length, copies, scrollContainerRef, fontSize, fontWeight, gap]);

  const fade = fadeEdges ? 'linear-gradient(to right, transparent, #000 6%, #000 94%, transparent)' : undefined;

  return (
    <div data-slot="scroll-velocity-text" ref={root} className="block w-full min-w-0 overflow-hidden text-[clamp(2rem,6vw,5rem)] font-bold leading-none tracking-[-0.02em]" style={{ color, fontSize, fontWeight, ...style }}>
      {texts.map((item, row) => (
        <div
          key={row}
          data-row=""
          className={'relative select-none overflow-hidden' + (parallaxClassName ? ` ${parallaxClassName}` : '')}
          style={{ maskImage: fade, WebkitMaskImage: fade, cursor: draggable ? 'grab' : undefined, touchAction: draggable ? 'pan-y' : undefined, ...parallaxStyle }}
        >
          <div data-track="" className={'flex w-max whitespace-nowrap will-change-transform' + (scrollerClassName ? ` ${scrollerClassName}` : '')} style={scrollerStyle}>
            {Array.from({ length: copies }, (_, i) => (
              <span
                key={i}
                data-copy=""
                aria-hidden={i > 0 ? true : undefined}
                className={cn('shrink-0', className)}
                style={{
                  paddingInline: gap / 2,
                  ...(outlineAlternate && row % 2 === 1 ? { WebkitTextFillColor: 'transparent', WebkitTextStroke: '1px currentColor' } : null),
                }}
              >
                {item}
                <span className="inline-block" style={{ paddingInlineStart: gap / 2 }}>
                  {separator ? <>{'\u00A0'}{separator}{'\u00A0'}</> : '\u00A0'}
                </span>
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
