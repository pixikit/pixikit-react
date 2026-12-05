'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ExpandFrameProps = {
  /** Image or video address shown inside the frame. */
  src?: string;
  /** Whether the source is an image or a looping muted video. */
  mediaType?: 'image' | 'video';
  /** Poster frame used while a video loads. */
  poster?: string;
  /** Alt text for the image. */
  alt?: string;
  /** Headline held over the frame that lifts away as the media takes over. */
  title?: string;
  /** Small cue under the resting frame that fades away as soon as the scroll begins. */
  scrollHint?: string;
  /** Frame width before expanding, as a percent of the stage. */
  startWidth?: number;
  /** Frame height before expanding, as a percent of the stage. */
  startHeight?: number;
  /** Corner radius of the resting frame, in pixels. */
  startRadius?: number;
  /** Corner radius once fully expanded, in pixels. */
  endRadius?: number;
  /** How far the media is zoomed in at rest; it eases back to 1 as the frame opens up. */
  mediaZoom?: number;
  /** Scroll length of the expansion, in multiples of the stage height. */
  scrollDistance?: number;
  /** Extra scroll the frame stays pinned at full bleed before releasing. */
  holdDistance?: number;
  /** Follow time in seconds; 0 locks the frame exactly to the scrollbar. */
  smoothing?: number;
  /** Strength of the gradient scrim that fades in to keep overlay content readable. */
  overlayScrim?: number;
  /** Drive the expansion from the page scroll instead of the component's own scroller. */
  useWindowScroll?: boolean;
  /** Enable or disable the expansion. */
  enabled?: boolean;
  /** Content that fades in over the media once it reaches full bleed. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const clamp = (k: number) => Math.min(1, Math.max(0, k));

/** A media frame that grows to fill its stage as it is scrolled. */
export function ExpandFrame({
  src = '',
  mediaType = 'image',
  poster = '',
  alt = '',
  title = '',
  scrollHint = '',
  startWidth = 42,
  startHeight = 58,
  startRadius = 24,
  endRadius = 0,
  mediaZoom = 1.35,
  scrollDistance = 1.2,
  holdDistance = 0.35,
  smoothing = 0.1,
  overlayScrim = 0.45,
  useWindowScroll = false,
  enabled = true,
  children,
  className,
  style,
}: ExpandFrameProps) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLImageElement & HTMLVideoElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const rail = track.current;
    const box = stage.current;
    if (!el || !rail || !box) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let goal = 0;
    let shown = 0;
    let frameId = 0;
    let last = 0;

    const paint = (p: number) => {
      const e = p * p * (3 - 2 * p);
      if (frame.current) {
        frame.current.style.width = `${startWidth + (100 - startWidth) * e}%`;
        frame.current.style.height = `${startHeight + (100 - startHeight) * e}%`;
        frame.current.style.borderRadius = `${startRadius + (endRadius - startRadius) * e}px`;
      }
      if (media.current) media.current.style.transform = `scale(${(mediaZoom + (1 - mediaZoom) * e).toFixed(4)})`;
      if (heading.current) {
        const away = clamp((e - 0.45) / 0.5);
        heading.current.style.opacity = String(1 - away);
        heading.current.style.transform = `translateY(calc(-50% - ${(away * 28).toFixed(1)}px)) scale(${(1 + away * 0.04).toFixed(4)})`;
      }
      if (hint.current) {
        const read = clamp(1 - p * 14);
        hint.current.style.opacity = String(read);
        hint.current.style.transform = `translateY(${((1 - read) * 8).toFixed(1)}px)`;
      }
      const late = clamp((e - 0.89) / 0.11);
      if (scrim.current) scrim.current.style.opacity = String(overlayScrim * e);
      if (content.current) {
        content.current.style.opacity = String(late);
        content.current.style.transform = `translateY(${((1 - late) * 18).toFixed(1)}px)`;
        content.current.style.pointerEvents = late > 0.5 ? 'auto' : 'none';
      }
    };

    const measure = () => {
      const size = useWindowScroll ? window.innerHeight : el.clientHeight;
      box.style.height = `${size}px`;
      rail.style.height = `${size * (1 + scrollDistance + holdDistance)}px`;
      const travelled = useWindowScroll ? -rail.getBoundingClientRect().top : el.scrollTop;
      goal = enabled ? clamp(travelled / Math.max(1, size * scrollDistance)) : 0;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      shown += (goal - shown) * (1 - Math.exp(-dt / Math.max(0.001, smoothing)));
      if (Math.abs(goal - shown) < 0.0005) shown = goal;
      paint(shown);
      frameId = shown === goal ? 0 : requestAnimationFrame(tick);
    };

    const onScroll = () => {
      measure();
      if (still || smoothing <= 0) {
        shown = goal;
        paint(shown);
      } else if (!frameId) {
        last = performance.now();
        frameId = requestAnimationFrame(tick);
      }
    };

    const host: HTMLElement | Window = useWindowScroll ? window : el;
    host.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    const ro = new ResizeObserver(onScroll);
    ro.observe(el);
    measure();
    shown = goal;
    paint(shown);
    return () => {
      cancelAnimationFrame(frameId);
      host.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      ro.disconnect();
    };
  }, [enabled, endRadius, holdDistance, mediaZoom, overlayScrim, scrollDistance, smoothing, startHeight, startRadius, startWidth, useWindowScroll]);

  return (
    <div
      ref={root}
      data-slot="expand-frame"
      className={cn('relative block w-full bg-[#120f17] text-white [scrollbar-width:none]', className)}
      style={{ ...(useWindowScroll ? null : { overflowY: 'auto', overscrollBehavior: 'contain' }), containerType: 'inline-size', ...style }}
    >
      <div ref={track} className="relative w-full">
        <div ref={stage} className="sticky top-0 grid w-full place-items-center overflow-hidden">
          <div ref={frame} className="relative overflow-hidden will-change-[width,height]" style={{ width: `${startWidth}%`, height: `${startHeight}%`, borderRadius: startRadius }}>
            {src && mediaType === 'video' ? (
              <video ref={media} className="absolute inset-0 block size-full object-cover will-change-transform" src={src} poster={poster || undefined} muted loop playsInline autoPlay />
            ) : src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img ref={media} className="absolute inset-0 block size-full object-cover will-change-transform" src={src} alt={alt} draggable={false} />
            ) : null}
            <div ref={scrim} aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 0 }} />
          </div>
          {title && (
            <h2 ref={heading} className="pointer-events-none absolute inset-x-0 top-1/2 m-0 px-6 text-center text-[clamp(1.75rem,7.5cqw,6rem)] font-bold leading-none tracking-[-0.03em] text-white [text-shadow:0_2px_24px_rgb(0_0_0/0.45)]" style={{ transform: 'translateY(-50%)' }}>
              {title}
            </h2>
          )}
          {scrollHint && (
            <p ref={hint} className="pointer-events-none absolute inset-x-0 bottom-5 m-0 text-center text-[13px] tracking-[0.02em] text-white/55">
              {scrollHint}
            </p>
          )}
          {children != null && (
            <div ref={content} className="absolute inset-0 grid place-items-center px-8 text-center text-[2rem] font-bold leading-[1.1] tracking-[-0.02em] text-white" style={{ opacity: 0 }}>
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
