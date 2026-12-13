import type { ComponentProps } from 'react';
import './spinner.css';

export type SpinnerProps = {
  /** The size, matched to the text beside it. */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** The accessible name announced for the busy state. */
  label?: string;
  className?: string;
};

const S = {
  root: 'pk-spinner',
  ring: 'pk-spinner__ring',
  hidden: 'pk-spinner__hidden',
};

/** A loading indicator that draws in the current text colour: a spinning arc with a fading tail, and a slow pulse for reduced motion. */
export function Spinner({ size = 'sm', label = 'Loading', className, ...rest }: SpinnerProps & Omit<ComponentProps<'span'>, keyof SpinnerProps>) {
  return (
    <span {...rest} role="status" data-slot="spinner" data-size={size} className={[S.root, className].filter(Boolean).join(' ')}>
      <span aria-hidden="true" className={S.ring} />
      <span className={S.hidden}>{label}</span>
    </span>
  );
}
