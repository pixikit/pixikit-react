import type { ComponentProps } from 'react';

export type SpinnerProps = {
  /** The size, matched to the text beside it. */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** The accessible name announced for the busy state. */
  label?: string;
  className?: string;
};

const S = {
  root: 'inline-block shrink-0 align-[-0.125em] data-[size=xs]:size-3 data-[size=sm]:size-4 data-[size=md]:size-5 data-[size=lg]:size-6',
  ring: 'block size-full rounded-full [background:conic-gradient(from_0deg,transparent_0%,currentColor_75%,transparent_75%)] [mask:radial-gradient(farthest-side,transparent_calc(100%-var(--pk-spinner-w)),#000_calc(100%-var(--pk-spinner-w)+0.5px))] motion-safe:animate-spin motion-reduce:animate-pulse data-[size=xs]:[--pk-spinner-w:1.5px] data-[size=sm]:[--pk-spinner-w:2px] data-[size=md]:[--pk-spinner-w:2.5px] data-[size=lg]:[--pk-spinner-w:3px]',
  hidden: 'sr-only',
};

/** A loading indicator that draws in the current text colour: a spinning arc with a fading tail, and a slow pulse for reduced motion. */
export function Spinner({ size = 'sm', label = 'Loading', className, ...rest }: SpinnerProps & Omit<ComponentProps<'span'>, keyof SpinnerProps>) {
  return (
    <span {...rest} role="status" data-slot="spinner" data-size={size} className={[S.root, className].filter(Boolean).join(' ')}>
      <span aria-hidden="true" data-size={size} className={S.ring} />
      <span className={S.hidden}>{label}</span>
    </span>
  );
}
