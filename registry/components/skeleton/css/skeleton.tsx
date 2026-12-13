'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './skeleton.css';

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

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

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

function Bar({ animation, shape, last, className, style }: { animation: NonNullable<SkeletonProps['animation']>; shape: string; last?: boolean; className?: string; style?: CSSProperties }) {
  const ref = useShared(animation);
  return <span ref={ref} aria-hidden="true" data-slot="skeleton" data-animation={animation} data-shape={shape} data-last={last || undefined} className={join('pk-skeleton', className)} style={style} />;
}

/** A placeholder for content that is loading. Every skeleton on the page shimmers in step. */
export function Skeleton({ shape = 'line', width, height, lines, animation = 'shimmer', className }: SkeletonProps) {
  if (lines && lines > 1) {
    return (
      <span aria-hidden="true" className={join('pk-skeleton__group', className)} style={{ width }}>
        {Array.from({ length: lines }, (_, i) => (
          <Bar key={i} animation={animation} shape="line" last={i === lines - 1} style={{ height }} />
        ))}
      </span>
    );
  }
  return <Bar animation={animation} shape={shape} className={className} style={{ width, height }} />;
}
