'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type SkeletonProps = {
  /** The form of the placeholder. */
  shape?: 'line' | 'block' | 'circle';
  /** Any CSS length. Sizing with a class works too. */
  width?: string | number;
  /** Any CSS length. Sizing with a class works too. */
  height?: string | number;
  /** Renders this many text lines; the last one is shorter. */
  lines?: number;
  /** `shimmer` sweeps a light band that every skeleton shares; `pulse` fades in and out. */
  animation?: 'shimmer' | 'pulse' | 'none';
  className?: string;
};

const S = {
  bar: 'block shrink-0 bg-[var(--muted)] [background-attachment:fixed] [background-position:-50vw_0] [background-repeat:no-repeat] [background-size:50vw_100vh] data-[animation=shimmer]:[background-image:linear-gradient(100deg,transparent,color-mix(in_oklab,var(--foreground)_9%,transparent),transparent)]',
  group: 'flex w-full flex-col gap-2',
};

const SHAPE = {
  line: 'h-3 w-full rounded-md',
  block: 'h-16 w-full rounded-xl',
  circle: 'size-10 rounded-full',
};

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Plays on the document clock, so every skeleton on the page moves in step. */
function useShared(animation: SkeletonProps['animation']) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || animation === 'none' || calm()) return;
    const frames: Keyframe[] =
      animation === 'pulse'
        ? [{ opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }]
        : [{ backgroundPositionX: '-50vw' }, { backgroundPositionX: '100vw' }];
    const run = el.animate(frames, { duration: animation === 'pulse' ? 1800 : 1600, iterations: Infinity, easing: 'ease-in-out' });
    run.startTime = 0;
    return () => run.cancel();
  }, [animation]);
  return ref;
}

function Bar({ animation, className, style }: { animation: NonNullable<SkeletonProps['animation']>; className?: string; style?: CSSProperties }) {
  const ref = useShared(animation);
  return <span ref={ref} aria-hidden="true" data-slot="skeleton" data-animation={animation} className={className} style={style} />;
}

/** A placeholder for content that is loading. Every skeleton on the page shimmers in step. */
export function Skeleton({ shape = 'line', width, height, lines, animation = 'shimmer', className }: SkeletonProps) {
  const size: CSSProperties = { width, height };
  if (lines && lines > 1) {
    return (
      <span aria-hidden="true" className={cn(S.group, className)} style={{ width }}>
        {Array.from({ length: lines }, (_, i) => (
          <Bar
            key={i}
            animation={animation}
            className={cn(S.bar, SHAPE.line, i === lines - 1 && 'w-3/5')}
            style={{ height }}
          />
        ))}
      </span>
    );
  }
  return <Bar animation={animation} className={cn(S.bar, SHAPE[shape], className)} style={size} />;
}
