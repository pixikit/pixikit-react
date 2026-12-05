import type { ReactNode } from 'react';
import './divider.css';

export type DividerProps = {
  /** A label, icon or button shown on the line. */
  children?: ReactNode;
  /** Where the children sit along the line. */
  align?: 'start' | 'center' | 'end';
  /** `horizontal` runs across, `vertical` stands between neighbours. */
  orientation?: 'horizontal' | 'vertical';
  /** `fade` lets the line fade out at its ends. */
  variant?: 'solid' | 'dashed' | 'fade';
  /** Space around the line, in px. */
  spacing?: number;
  className?: string;
};

const S = {
  root: 'pk-divider',
  line: 'pk-divider__line',
  label: 'pk-divider__label',
};

/** A line between sections, with an optional label or button on it. */
export function Divider({
  children,
  align = 'center',
  orientation = 'horizontal',
  variant = 'solid',
  spacing = 16,
  className,
}: DividerProps) {
  const labelled = children != null && children !== false;
  const line = (side: 'solo' | 'before' | 'after', stub = false) => (
    <span aria-hidden="true" data-side={side} data-stub={stub} data-variant={variant} data-orientation={orientation} className={S.line} />
  );
  return (
    <div
      data-slot="divider"
      data-orientation={orientation}
      role={labelled ? 'separator' : 'none'}
      aria-orientation={labelled ? orientation : undefined}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{ margin: orientation === 'horizontal' ? `${spacing}px 0` : `0 ${spacing}px` }}
    >
      {labelled ? (
        <>
          {line('before', align === 'start')}
          <span className={S.label}>{children}</span>
          {line('after', align === 'end')}
        </>
      ) : (
        line('solo')
      )}
    </div>
  );
}
