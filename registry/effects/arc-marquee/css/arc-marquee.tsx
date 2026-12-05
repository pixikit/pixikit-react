'use client';

import { useEffect, useId, useRef, useState } from 'react';
import './arc-marquee.css';

export type ArcMarqueeProps = {
  /** The text that loops along the path; repeats are joined with a space. */
  marqueeText?: string;
  /** The path the text travels on; circle closes the loop into a ring sized by the text, so a longer line or bigger letters make a bigger ring. */
  shape?: 'arc' | 'wave' | 'circle' | 'line';
  /** The colour of the text, or of its outline when outline is on. */
  color?: string;
  /** A mark placed between repeats, such as ✦ or /. */
  separator?: string;
  /** The colour of the separator; empty matches the text. */
  separatorColor?: string;
  /** Which way the text travels; on a circle, right turns clockwise. A drag flips it to the way it was thrown. */
  direction?: 'left' | 'right';
  /** How fast the text travels; 0 keeps it still until dragged or scrolled. */
  speed?: number;
  /** How much page scrolling speeds the loop up for a moment; 0 turns it off. */
  scrollBoost?: number;
  /** How far the path bends: the dip of the arc (negative arches up) or the height of the wave. Circle and line ignore it. */
  curveAmount?: number;
  /** The letter size in pixels for a 1440px wide loop; the whole loop scales with its container. */
  fontSize?: number;
  /** The weight of the letters. */
  fontWeight?: number | string;
  /** Extra space between letters in pixels, measured like fontSize. */
  letterSpacing?: number;
  /** How much of each side fades out, 0 to 1. */
  edgeFade?: number;
  /** Draw the letters as outlines instead of solid text. */
  outline?: boolean;
  /** Let people drag the text and fling it; it glides back to its normal speed afterwards. */
  interactive?: boolean;
  /** Ease the text to a stop while the pointer is over it. */
  pauseOnHover?: boolean;
  className?: string;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-arc-marquee',
  svg: 'pk-arc-marquee__svg',
  text: 'pk-arc-marquee__text',
};

const QUERY = '(prefers-reduced-motion: reduce)';
const WIDTH = 1440;

/** Text that loops along an arc, a wave, a line or a ring, and can be dragged and flung. */
export function ArcMarquee({
  marqueeText = '',
  shape = 'arc',
  color = 'currentColor',
  separator = '',
  separatorColor = '',
  direction = 'left',
  speed = 2,
  scrollBoost = 0,
  curveAmount = 400,
  fontSize = 96,
  fontWeight = 700,
  letterSpacing = 0,
  edgeFade = 0,
  outline = false,
  interactive = true,
  pauseOnHover = false,
  className,
}: ArcMarqueeProps) {
  const id = `pk-curve-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const svg = useRef<SVGSVGElement>(null);
  const measure = useRef<SVGTextElement>(null);
  const path = useRef<SVGPathElement>(null);
  const run = useRef<SVGTextPathElement>(null);
  const turn = useRef<SVGGElement>(null);
  const [fit, setFit] = useState({ spacing: 0, count: 0, ring: 0 });
  const unit = `${marqueeText.trim()} `;
  const mark = separator ? `${separator} ` : '';

  const pad = fontSize * 1.15;
  const bend = Math.abs(curveAmount);
  const ring = fit.ring || fontSize * 3;
  let height = pad + fontSize * 0.45;
  let d = `M-100,${pad} L${WIDTH + 100},${pad}`;
  if (shape === 'arc') {
    const top = curveAmount < 0 ? pad + bend / 2 : pad;
    height = pad + bend / 2 + fontSize * 0.45;
    d = `M-100,${top} Q${WIDTH / 2},${top + curveAmount} ${WIDTH + 100},${top}`;
  } else if (shape === 'wave') {
    const mid = pad + bend / 4;
    height = pad + bend / 2 + fontSize * 0.45;
    d = `M-360,${mid} Q0,${mid - curveAmount / 2} 360,${mid} T1080,${mid} T1800,${mid}`;
  } else if (shape === 'circle') {
    height = (ring + pad) * 2;
    const cy = ring + pad;
    d = `M${WIDTH / 2},${cy - ring} a${ring},${ring} 0 1,1 0,${ring * 2} a${ring},${ring} 0 1,1 0,${-ring * 2}`;
  }

  // One repeat is measured, then enough of them are laid out to cover the path.
  useEffect(() => {
    const probe = measure.current;
    const line = path.current;
    if (!probe || !line) return;
    let live = true;
    const size = () => {
      if (!live) return;
      const spacing = probe.getComputedTextLength();
      if (!spacing) return;
      const length = line.getTotalLength();
      if (shape === 'circle') {
        // The ring is as long as the text, repeated only when it would be too tight to read.
        const count = Math.max(1, Math.ceil((fontSize * 3 * Math.PI) / spacing));
        setFit({ spacing, count, ring: (spacing * count) / (Math.PI * 2) });
      } else setFit({ spacing, count: Math.ceil(length / spacing) + 2, ring: 0 });
    };
    size();
    document.fonts?.ready.then(size);
    return () => {
      live = false;
    };
  }, [unit, mark, d, shape, fontSize, fontWeight, letterSpacing]);

  useEffect(() => {
    const box = svg.current;
    const line = run.current;
    const wheel = turn.current;
    if (!box || !line || !wheel || !fit.spacing) return;
    const still = window.matchMedia(QUERY).matches;
    const circle = shape === 'circle';
    const cy = ring + pad;
    let way = direction === 'right' ? 1 : -1;
    let offset = 0;
    let velocity = still ? 0 : speed * 60 * way;
    let hovered = false;
    let dragging = false;
    let grip = 0;
    let gripTime = 0;
    let visible = false;
    let frame = 0;
    let last = 0;
    let scrollY = window.scrollY;

    const draw = () => {
      if (circle) wheel.setAttribute('transform', `rotate(${((offset / ring) * 180) / Math.PI} ${WIDTH / 2} ${cy})`);
      else {
        const wrapped = ((offset % fit.spacing) + fit.spacing) % fit.spacing;
        line.setAttribute('startOffset', `${wrapped - fit.spacing}`);
      }
    };
    const cruise = () => (still || (hovered && pauseOnHover) ? 0 : speed * 60 * way);
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragging) {
        velocity += (cruise() - velocity) * (1 - Math.exp(-dt * 2.5));
        offset += velocity * dt;
      }
      draw();
      const resting = !dragging && Math.abs(velocity) < 0.5 && cruise() === 0;
      frame = visible && !resting ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    // The pointer in the drawing's own units: distance along the line, or arc length around the ring.
    const reading = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      const scale = WIDTH / Math.max(1, rect.width);
      const x = (event.clientX - rect.left) * scale;
      if (!circle) return x;
      const y = (event.clientY - rect.top) * scale;
      return Math.atan2(y - cy, x - WIDTH / 2) * ring;
    };

    const onDown = (event: PointerEvent) => {
      if (!interactive) return;
      dragging = true;
      grip = reading(event);
      gripTime = performance.now();
      velocity = 0;
      box.setPointerCapture(event.pointerId);
      box.style.cursor = 'grabbing';
      wake();
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      const at = reading(event);
      let delta = at - grip;
      const lap = Math.PI * 2 * ring;
      if (circle && delta > lap / 2) delta -= lap;
      if (circle && delta < -lap / 2) delta += lap;
      offset += delta;
      velocity = velocity * 0.5 + (delta / (Math.max(1, now - gripTime) / 1000)) * 0.5;
      grip = at;
      gripTime = now;
      draw();
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      box.style.cursor = '';
      if (Math.abs(velocity) > 20) way = velocity > 0 ? 1 : -1;
      wake();
    };
    const onEnter = () => {
      hovered = true;
      wake();
    };
    const onLeave = () => {
      hovered = false;
      wake();
    };
    const onScroll = () => {
      const delta = window.scrollY - scrollY;
      scrollY = window.scrollY;
      if (!scrollBoost || still) return;
      velocity += way * Math.abs(delta) * scrollBoost * 6;
      wake();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    io.observe(box);
    draw();
    box.addEventListener('pointerdown', onDown);
    box.addEventListener('pointermove', onMove);
    box.addEventListener('pointerup', onUp);
    box.addEventListener('pointercancel', onUp);
    box.addEventListener('pointerenter', onEnter);
    box.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      box.removeEventListener('pointerdown', onDown);
      box.removeEventListener('pointermove', onMove);
      box.removeEventListener('pointerup', onUp);
      box.removeEventListener('pointercancel', onUp);
      box.removeEventListener('pointerenter', onEnter);
      box.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll);
    };
  }, [fit, shape, direction, speed, scrollBoost, interactive, pauseOnHover, ring, pad]);

  const fade = Math.min(1, Math.max(0, edgeFade)) * 50;
  const mask = fade ? `linear-gradient(to right, transparent, #000 ${fade}%, #000 ${100 - fade}%, transparent)` : undefined;
  const paint = outline
    ? { fill: 'none', stroke: color, strokeWidth: Math.max(1, fontSize / 48) }
    : { fill: color };
  const type = { fontSize, fontWeight, letterSpacing };

  return (
    <div data-slot="arc-marquee" className={cn(cls.root, className)}>
      <svg
        ref={svg}
        role="img"
        aria-label={marqueeText}
        viewBox={`0 0 ${WIDTH} ${Math.ceil(height)}`}
        className={cls.svg}
        style={{ maskImage: mask, WebkitMaskImage: mask, cursor: interactive ? 'grab' : undefined, touchAction: interactive ? 'pan-y' : undefined }}
      >
        <text ref={measure} className={cls.text} style={{ fontSize, fontWeight, letterSpacing }} visibility="hidden" aria-hidden="true">
          {unit}
          {mark}
        </text>
        <defs>
          <path ref={path} id={id} d={d} fill="none" />
        </defs>
        <g ref={turn} aria-hidden="true">
          <text className={cls.text} style={type} {...paint}>
            <textPath ref={run} href={`#${id}`} startOffset={shape === 'circle' ? 0 : -fit.spacing}>
              {Array.from({ length: fit.count }, (_, i) => (
                <tspan key={i}>
                  {unit}
                  {mark && (
                    <tspan fill={outline ? 'none' : separatorColor || color} stroke={outline ? separatorColor || color : undefined}>
                      {mark}
                    </tspan>
                  )}
                </tspan>
              ))}
            </textPath>
          </text>
        </g>
      </svg>
    </div>
  );
}
