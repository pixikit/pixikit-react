'use client';

import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { cn } from '@/lib/utils';

export type BlurRampProps = {
  /** The edge the blur grows toward. */
  position?: 'top' | 'bottom' | 'left' | 'right';
  /** Sit inside the nearest positioned parent, or stay fixed to the edge of the viewport. */
  target?: 'parent' | 'page';
  /** How far the blur reaches in from the edge; its width for left and right. Numbers are pixels. */
  height?: string | number;
  /** For top and bottom, a narrower centred band; for left and right, overrides height. */
  width?: string | number;
  /** How blurry the very edge gets; each step adds about 12px of blur. */
  strength?: number;
  /** Blur layers stacked across the ramp; more give a smoother falloff. */
  layers?: number;
  /** How the blur builds across the ramp; bezier is a smooth S-curve. */
  curve?: 'linear' | 'bezier' | 'ease-in' | 'ease-out' | 'ease-in-out';
  /** Doubles the blur toward the edge so it starts gently; turn off for an even ramp. */
  exponential?: boolean;
  /** Opacity of the blur layers; lower values let the sharp content show through. */
  opacity?: number;
  /** Colour boost of the blurred content, building toward the edge, for a glassy look. */
  saturation?: number;
  /** The colour the content fades into at the edge, such as the page background. */
  tint?: string;
  /** Fades the blur out when the scroll container reaches this edge. */
  autoHide?: boolean;
  /** The scroll container autoHide watches; a scrollable sibling or the parent when not set, or the page when target is page. */
  container?: string | HTMLElement | RefObject<HTMLElement | null>;
  /** Multiplies the blur while the pointer is over it; 0 clears it on hover, 2 doubles it. */
  hoverIntensity?: number;
  /** Length of the hover and autoHide transitions, in seconds or as a CSS time. */
  duration?: number | string;
  /** CSS easing of those transitions. */
  easing?: string;
  /** Stacking order of the overlay. */
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
};

const CURVES: Record<string, (p: number) => number> = {
  linear: (p) => p,
  bezier: (p) => p * p * (3 - 2 * p),
  'ease-in': (p) => p * p,
  'ease-out': (p) => 1 - (1 - p) ** 2,
  'ease-in-out': (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2),
};
const TOWARD = { top: 'to top', bottom: 'to bottom', left: 'to left', right: 'to right' };
const px = (value: string | number) => (typeof value === 'number' ? `${value}px` : value);

/** A blur that grows toward one edge of its parent or the page. */
export function BlurRamp({
  position = 'bottom',
  target = 'parent',
  height = '6rem',
  width,
  strength = 2,
  layers = 8,
  curve = 'linear',
  exponential = true,
  opacity = 1,
  saturation = 1,
  tint = 'transparent',
  autoHide = false,
  container,
  hoverIntensity = 1,
  duration = 0.3,
  easing = 'ease-out',
  zIndex = 1000,
  className,
  style,
}: BlurRampProps) {
  const root = useRef<HTMLDivElement>(null);
  const side = position === 'left' || position === 'right';
  const count = Math.max(1, Math.round(layers));
  const time = typeof duration === 'number' ? `${duration}s` : duration;
  const shape = CURVES[curve] ?? CURVES.linear;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const apply = (scale: number) => el.style.setProperty('--pk-blur-ramp', String(scale));
    let over = false;
    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (inside === over) return;
      over = inside;
      apply(inside ? hoverIntensity : 1);
    };
    if (hoverIntensity !== 1) window.addEventListener('pointermove', onMove, { passive: true });

    let host: HTMLElement | Window | null = null;
    const check = () => {
      const node = host instanceof Window || !host ? document.scrollingElement : host;
      if (!node) return;
      const end =
        position === 'top'
          ? node.scrollTop <= 1
          : position === 'bottom'
            ? node.scrollTop + node.clientHeight >= node.scrollHeight - 1
            : position === 'left'
              ? node.scrollLeft <= 1
              : node.scrollLeft + node.clientWidth >= node.scrollWidth - 1;
      el.style.opacity = end ? '0' : '';
    };
    if (autoHide) {
      const given = typeof container === 'string' ? document.querySelector<HTMLElement>(container) : container instanceof HTMLElement ? container : container?.current;
      const scrolls = (node: Element) => /(auto|scroll)/.test(getComputedStyle(node).overflow + getComputedStyle(node).overflowX + getComputedStyle(node).overflowY);
      host = given ?? (target === 'page' ? window : (Array.from(el.parentElement?.children ?? []).find((node) => node !== el && scrolls(node)) as HTMLElement | undefined) ?? el.parentElement);
      host?.addEventListener('scroll', check, { passive: true });
      check();
    }
    return () => {
      window.removeEventListener('pointermove', onMove);
      host?.removeEventListener('scroll', check);
      el.style.opacity = '';
      apply(1);
    };
  }, [autoHide, container, hoverIntensity, position, target]);

  const band = width === '' ? undefined : width;
  const reach = px(side ? (band ?? height) : height);
  const box: CSSProperties = {
    position: target === 'page' ? 'fixed' : 'absolute',
    zIndex,
    transition: `opacity ${time} ${easing}`,
    ...(side
      ? { top: 0, bottom: 0, [position]: 0, width: reach }
      : { [position]: 0, height: reach, ...(band === undefined ? { left: 0, right: 0 } : { left: '50%', width: px(band), transform: 'translateX(-50%)' }) }),
  };
  const step = 100 / (count + 1);

  return (
    <div ref={root} data-slot="blur-ramp" aria-hidden className={cn('pointer-events-none isolate motion-reduce:!transition-none', className)} style={{ ...box, ...style }}>
      {Array.from({ length: count }, (_, i) => {
        const p = shape((i + 1) / count);
        const amount = 12 * strength * (exponential ? (2 ** (p * 4) - 1) / 15 : p);
        const from = i * step;
        const mask = `linear-gradient(${TOWARD[position]}, transparent ${from.toFixed(2)}%, #000 ${(from + step).toFixed(2)}%, #000 ${(from + step * 2).toFixed(2)}%, ${i === count - 1 ? '#000' : 'transparent'} ${Math.min(100, from + step * 3).toFixed(2)}%)`;
        const filter = `blur(calc(${amount.toFixed(2)}px * var(--pk-blur-ramp, 1)))${saturation !== 1 ? ` saturate(${(1 + (saturation - 1) * p).toFixed(3)})` : ''}`;
        return (
          <div
            key={i}
            className="absolute inset-0 motion-reduce:!transition-none"
            style={{
              opacity,
              backdropFilter: filter,
              WebkitBackdropFilter: filter,
              maskImage: mask,
              WebkitMaskImage: mask,
              transition: `backdrop-filter ${time} ${easing}, -webkit-backdrop-filter ${time} ${easing}`,
            }}
          />
        );
      })}
      {tint !== 'transparent' && <div className="absolute inset-0" style={{ background: `linear-gradient(${TOWARD[position]}, transparent, ${tint})` }} />}
    </div>
  );
}
