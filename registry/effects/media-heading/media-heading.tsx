'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type ElementType } from 'react';
import { cn } from '@/lib/utils';

export type MediaHeadingProps = {
  /** The heading. */
  text?: string;
  /** The element the heading renders as. */
  tag?: string;
  /** Whether the source behind the letters is an image or a looping muted video. Videos stay paused for reduced motion. */
  mediaType?: 'image' | 'video';
  /** The image or video URL. Without one, a built-in gradient shows through. */
  src?: string;
  /** A poster frame used while a video loads. */
  poster?: string;
  /** The entrance: words rise into place, letters grow in one after another, the letters draw together while the heading comes into focus, a wipe sweeps across, or the block fades up. */
  reveal?: 'rise' | 'scale' | 'blur' | 'wipe' | 'fade' | 'none';
  /** When the entrance runs. */
  trigger?: 'view' | 'mount' | 'hover';
  /** The entrance duration, in seconds. */
  duration?: number;
  /** The delay between words for the rise reveal, in seconds. The scale reveal steps letter by letter at a third of it. */
  stagger?: number;
  /** Dims and desaturates the media except for a pool of light that follows the pointer, or wanders without one. */
  spotlight?: boolean;
  /** The radius of the spotlight, in pixels. */
  spotlightRadius?: number;
  /** Draws a thin stroke around every letter. It shows before the entrance, so the media fills the outlines as it arrives. */
  outline?: boolean;
  /** The colour of the outline. Empty follows the surrounding text. */
  outlineColor?: string;
  /** The thickness of the outline, in pixels. */
  outlineWidth?: number;
  /** How far the media is zoomed past the heading. The overscan is what parallax moves into. */
  fillScale?: number;
  /** How far the media slides under the letters as the pointer moves, in pixels. */
  parallax?: number;
  /** The size of the slow idle motion, in pixels. 0 holds the media still. */
  drift?: number;
  /** Extra zoom the media eases into while the pointer is over the heading. 0.1 is 10% closer. */
  hoverZoom?: number;
  /** The brightness of the media. */
  brightness?: number;
  /** The saturation of the media. */
  saturation?: number;
  /** Renders the media in black and white. */
  grayscale?: boolean;
  /** Colours the media in one colour while keeping its light and shadow, like a duotone print. */
  tint?: string;
  /** The text alignment. */
  align?: 'left' | 'center' | 'right';
  /** The font weight. */
  weight?: number;
  /** The letter spacing, in em. */
  tracking?: number;
  /** The line height. */
  lineHeight?: number;
  /** The type size as a share of the container width, so the heading stays responsive. */
  textScale?: number;
  className?: string;
  style?: CSSProperties;
};

type Glyph = { ch: string; x: number; y: number; w: number; word: number };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** A heading whose letters are windows onto an image or video that drifts, follows the pointer and arrives with a reveal. */
export function MediaHeading({
  text = 'Designed in the details',
  tag = 'h2',
  mediaType = 'image',
  src = '',
  poster = '',
  reveal = 'rise',
  trigger = 'view',
  duration = 1.1,
  stagger = 0.09,
  spotlight = false,
  spotlightRadius = 160,
  outline = false,
  outlineColor = '',
  outlineWidth = 1,
  fillScale = 1.25,
  parallax = 26,
  drift = 18,
  hoverZoom = 0,
  brightness = 1,
  saturation = 1,
  grayscale = false,
  tint = '',
  align = 'center',
  weight = 700,
  tracking = -0.03,
  lineHeight = 1.06,
  textScale = 0.115,
  className,
  style,
}: MediaHeadingProps) {
  const root = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [glyphs, setGlyphs] = useState<Glyph[]>([]);
  const [box, setBox] = useState<[number, number]>([0, 0]);
  const live = useRef({ reveal, duration, stagger, spotlight, spotlightRadius, parallax, drift, hoverZoom, fillScale });
  useEffect(() => {
    live.current = { reveal, duration, stagger, spotlight, spotlightRadius, parallax, drift, hoverZoom, fillScale };
  });
  const words = text.split(/\s+/).filter(Boolean);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const read = () => {
      const next: Glyph[] = [];
      el.querySelectorAll<HTMLElement>('[data-word]').forEach((word, w) => {
        const probe = word.querySelector<HTMLElement>('[data-base]');
        const base = probe ? probe.offsetTop : word.offsetTop + word.offsetHeight * 0.8;
        word.querySelectorAll<HTMLElement>('[data-char]').forEach((span) => {
          next.push({ ch: span.textContent ?? '', x: span.offsetLeft, y: base, w: span.offsetWidth, word: w });
        });
      });
      setGlyphs(next);
      setBox([el.offsetWidth, el.offsetHeight]);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    document.fonts?.ready.then(read).catch(() => {});
    return () => ro.disconnect();
  }, [text, weight, tracking, lineHeight, textScale, align]);

  useEffect(() => {
    const el = root.current;
    const frame = frameRef.current;
    if (!el || !frame || !glyphs.length) return;
    const letters = Array.from(el.querySelectorAll<SVGTextElement>('[data-glyph]'));
    const media = el.querySelector<HTMLElement>('[data-media]');
    const shade = el.querySelector<HTMLElement>('[data-shade]');
    const fill = el.querySelector<HTMLElement>('[data-fill]');
    if (!media || !fill) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const video = media.querySelector('video');
    if (video && still) video.pause();
    const size = parseFloat(getComputedStyle(frame).fontSize) || 48;
    let raf = 0;
    let visible = false;
    let last = 0;
    let clock = 0;
    let started = still ? -1e3 : trigger === 'mount' ? 0 : Infinity;
    let pointer: [number, number] | null = null;
    let hover = false;
    const shift = [0, 0];
    const light = [0.5, 0.5];
    let zoom = 0;

    const stage = (at: number) => {
      const o = live.current;
      const t = at - 0;
      const whole = easeOut(clamp01(t / Math.max(o.duration, 0.01)));
      for (let i = 0; i < letters.length; i++) {
        const g = glyphs[i];
        let transform = '';
        if (o.reveal === 'rise') {
          const p = easeOut(clamp01((t - g.word * o.stagger) / Math.max(o.duration, 0.01)));
          const cx = g.x + g.w / 2;
          transform = `translate(0 ${(1 - p) * size * 0.9}) translate(${cx} ${g.y}) scale(1 ${Math.max(0.001, p)}) translate(${-cx} ${-g.y})`;
        } else if (o.reveal === 'scale') {
          const p = easeOut(clamp01((t - i * (o.stagger / 3)) / Math.max(o.duration * 0.7, 0.01)));
          const cx = g.x + g.w / 2;
          const cy = g.y - size * 0.35;
          transform = `translate(${cx} ${cy}) scale(${Math.max(0.001, p)}) translate(${-cx} ${-cy})`;
        } else if (o.reveal === 'blur') {
          const mid = box[0] / 2;
          transform = `translate(${(g.x + g.w / 2 - mid) * 0.35 * (1 - whole)} 0)`;
        }
        letters[i].setAttribute('transform', transform);
      }
      fill.style.opacity = o.reveal === 'fade' || o.reveal === 'blur' || o.reveal === 'rise' ? String(whole) : '1';
      fill.style.filter = o.reveal === 'blur' ? `blur(${(1 - whole) * 14}px)` : '';
      fill.style.clipPath = o.reveal === 'wipe' ? `inset(0 ${(1 - whole) * 100}% 0 0)` : '';
    };

    const tick = (now: number) => {
      const o = live.current;
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      clock += dt;
      if (started !== Infinity) stage(o.reveal === 'none' ? 1e3 : clock - started);
      else stage(o.reveal === 'none' ? 1e3 : 0);
      const rect = frame.getBoundingClientRect();
      let nx = 0;
      let ny = 0;
      let lx = 0.5 + Math.sin(clock * 0.45) * 0.36;
      let ly = 0.5 + Math.sin(clock * 0.7) * 0.3;
      if (pointer) {
        nx = clamp01((pointer[0] - rect.left) / Math.max(rect.width, 1)) - 0.5;
        ny = clamp01((pointer[1] - rect.top) / Math.max(rect.height, 1)) - 0.5;
        if (hover) {
          lx = nx + 0.5;
          ly = ny + 0.5;
        }
      }
      const ease = 1 - Math.pow(0.01, dt);
      shift[0] += (-nx * 2 * o.parallax + Math.sin(clock * 0.35) * o.drift - shift[0]) * ease;
      shift[1] += (-ny * 2 * o.parallax + Math.cos(clock * 0.27) * o.drift * 0.6 - shift[1]) * ease;
      zoom += ((hover ? o.hoverZoom : 0) - zoom) * ease;
      light[0] += (lx - light[0]) * ease;
      light[1] += (ly - light[1]) * ease;
      media.style.transform = `translate(${shift[0]}px, ${shift[1]}px) scale(${o.fillScale + zoom})`;
      if (shade) {
        const spot = `radial-gradient(circle ${o.spotlightRadius}px at ${light[0] * 100}% ${light[1] * 100}%, transparent 0, transparent 35%, #000 100%)`;
        shade.style.maskImage = spot;
        shade.style.webkitMaskImage = spot;
      }
      raf = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (still) {
        stage(1e3);
        media.style.transform = `scale(${live.current.fillScale})`;
        return;
      }
      if (!visible) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    stage(still ? 1e3 : 0);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && trigger === 'view' && started === Infinity) started = clock;
      run();
    }, { threshold: 0.25 });
    io.observe(el);
    const onMove = (event: PointerEvent) => {
      pointer = [event.clientX, event.clientY];
    };
    const onEnter = () => {
      hover = true;
      if (trigger === 'hover') started = clock;
    };
    const onLeave = () => {
      hover = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [glyphs, box, trigger, spotlight, mediaType, src]);

  const Tag = tag as ElementType;
  const filter = `brightness(${brightness}) saturate(${saturation})${grayscale || tint ? ' grayscale(1)' : ''}`;
  const stroke = outlineColor || 'currentColor';

  return (
    <div data-slot="media-heading" ref={root} className={cn('relative block w-full [container-type:inline-size]', className)} style={style}>
      <div
        ref={frameRef}
        className="relative"
        style={{ fontSize: `${textScale * 100}cqw`, fontWeight: weight, letterSpacing: `${tracking}em`, lineHeight, textAlign: align }}
      >
        <Tag className="m-0 text-balance text-transparent [font:inherit] [letter-spacing:inherit]">
          {words.map((word, w) => (
            <span key={w}>
              {w > 0 ? ' ' : null}
              <span data-word="" className="inline-block whitespace-nowrap">
                <span data-base="" className="inline-block size-0" />
                {Array.from(word).map((ch, c) => (
                  <span key={c} data-char="" className="inline-block">
                    {ch}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </Tag>
        <svg aria-hidden="true" className="pointer-events-none absolute left-0 top-0 overflow-visible" width={box[0]} height={box[1]}>
          <clipPath id={`${id}clip`} clipPathUnits="userSpaceOnUse">
            {glyphs.map((g, i) => (
              <text key={i} data-glyph="" x={g.x} y={g.y}>
                {g.ch}
              </text>
            ))}
          </clipPath>
          {outline
            ? glyphs.map((g, i) => (
                <text key={i} x={g.x} y={g.y} fill="none" stroke={stroke} strokeWidth={outlineWidth}>
                  {g.ch}
                </text>
              ))
            : null}
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ clipPath: `url(#${id}clip)` }}>
          <div data-fill="" className="absolute inset-0 overflow-hidden">
            <div data-media="" className="absolute inset-0 will-change-transform" style={{ filter }}>
              {src && mediaType === 'video' ? (
                <video className="absolute inset-0 size-full object-cover" src={src} poster={poster || undefined} autoPlay loop muted playsInline />
              ) : src ? (
                <img className="absolute inset-0 size-full object-cover" src={src} alt="" />
              ) : (
                <div className="absolute inset-0 size-full object-cover bg-[conic-gradient(from_210deg_at_30%_40%,#ff5f6d,#ffc371,#47e5bc,#5b8cff,#b06ab3,#ff5f6d)]" />
              )}
            </div>
            {tint ? <div className="absolute inset-0 mix-blend-color" style={{ background: tint }} /> : null}
            {spotlight ? <div data-shade="" className="absolute inset-0 backdrop-brightness-[0.35] backdrop-saturate-[0.2]" /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
