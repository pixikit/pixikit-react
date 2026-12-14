import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type AuroraProps = {
  /** One drifting blob per colour. */
  colors?: string[];
  /** How soft the blobs are, in pixels of blur. */
  blur?: number;
  /** How fast the blobs drift; 1 is the normal pace, 2 twice as fast. */
  speed?: number;
  /** How strong the colour is, from 0 to 1. */
  opacity?: number;
  /** Brightness of the colour; 1 is as is. */
  brightness?: number;
  /** Colour saturation; 1 is as is, 0 is grey. */
  saturation?: number;
  /** Size of the blobs: higher means smaller, finer blobs. */
  noiseScale?: number;
  /** How far the blobs drift sideways; 1 is the normal reach, negative drifts the other way. */
  movementX?: number;
  /** How far the blobs drift up and down; 1 is the normal reach, negative drifts the other way. */
  movementY?: number;
  /** How much the colour fades out towards the bottom, from 0 (none) to 1. */
  verticalFade?: number;
  /** Extra soft glow around the blobs; 0 is off. */
  bloomIntensity?: number;
  /** The widest it grows, in pixels; it never overflows a narrower container. Left out, it sizes like any block. */
  width?: number;
  /** Its minimum height in pixels, content centred; taller content grows it. Left out, it fits its content. */
  height?: number;
  /** The heading of the built-in example, shown when there are no children. */
  title?: string;
  /** The line under the heading of the built-in example. */
  text?: string;
  className?: string;
  children?: ReactNode;
};

const KEYFRAMES = '@keyframes pk-aurora-drift{to{transform:translate(calc(28% * var(--pk-aurora-mx,1)),calc(18% * var(--pk-aurora-my,1))) scale(1.3)}}';

// Where each blob starts and how many seconds it takes to drift, by its place in the list.
const SPOTS: CSSProperties[] = [
  { left: '-5%', top: '-20%' },
  { right: '-5%', top: '15%' },
  { left: '25%', bottom: '-30%' },
  { right: '25%', top: '-35%' },
  { left: '-10%', bottom: '-25%' },
];
const PACE = [6, 4.5, 5.5, 7, 5];

/** Soft, blurred colour that drifts behind its children. */
export function Aurora({
  colors = ['#2563eb', '#7c3aed', '#f0abfc'],
  blur = 40,
  speed = 1,
  opacity = 0.55,
  brightness = 1,
  saturation = 1,
  noiseScale = 1,
  movementX = 1,
  movementY = 1,
  verticalFade = 0,
  bloomIntensity = 0,
  width,
  height,
  title = 'Build in the open air',
  text = 'Soft colour that drifts behind your content.',
  className,
  children,
}: AuroraProps) {
  const pace = Math.max(speed, 0.05);
  const size = Math.max(noiseScale, 0.1);
  const fade = Math.min(Math.max(verticalFade, 0), 1);
  const sky = {
    filter: `brightness(${brightness}) saturate(${saturation})`,
    '--pk-aurora-mx': movementX,
    '--pk-aurora-my': movementY,
    ...(fade > 0 ? { maskImage: `linear-gradient(to bottom, #000 ${(1 - fade) * 100}%, transparent)` } : null),
  } as CSSProperties;
  const blobs = (glow: boolean) =>
    colors.map((color, i) => (
      <span
        key={i}
        className="absolute rounded-full animate-[pk-aurora-drift_var(--pk-aurora-pace)_ease-in-out_var(--pk-aurora-delay)_infinite_alternate] motion-reduce:animate-none"
        style={
          {
            ...SPOTS[i % SPOTS.length],
            width: `${55 / size}%`,
            height: `${70 / size}%`,
            background: color,
            opacity: glow ? Math.min(bloomIntensity, 1) * opacity * 0.6 : opacity,
            filter: `blur(${glow ? blur * (1 + bloomIntensity) : blur}px)`,
            animationDirection: i % 2 === 1 ? 'alternate-reverse' : undefined,
            '--pk-aurora-pace': `${PACE[i % PACE.length] / pace}s`,
            '--pk-aurora-delay': `${(-i * 1.7) / pace}s`,
          } as CSSProperties
        }
      />
    ));
  const example = children === undefined;
  const w = width ?? (example ? 640 : undefined);
  const h = height ?? (example ? 320 : undefined);
  return (
    <div
      data-slot="aurora"
      className={cn(
        'relative isolate overflow-hidden rounded-2xl bg-background',
        w !== undefined && 'w-[min(100%,var(--pk-aurora-width))]',
        h !== undefined && 'grid min-h-[var(--pk-aurora-height)] place-items-center',
        className,
      )}
      style={{ '--pk-aurora-width': `${w}px`, '--pk-aurora-height': `${h}px` } as CSSProperties}
    >
      <style>{KEYFRAMES}</style>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={sky}>
        {bloomIntensity > 0 ? blobs(true) : null}
        {blobs(false)}
      </div>
      {example ? (
        <div className="px-6 text-center">
          <p className="text-3xl font-semibold tracking-tight text-foreground">{title || 'Build in the open air'}</p>
          {text ? <p className="mt-2 text-sm text-muted-foreground">{text}</p> : null}
        </div>
      ) : (
        children
      )}
    </div>
  );
}
