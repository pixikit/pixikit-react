import type { ReactNode } from 'react';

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
  root: 'flex shrink-0 items-center gap-3 data-[orientation=horizontal]:w-full data-[orientation=horizontal]:[--pk-dir:to_right] data-[orientation=vertical]:inline-flex data-[orientation=vertical]:flex-col data-[orientation=vertical]:self-stretch data-[orientation=vertical]:[--pk-dir:to_bottom]',
  line: 'min-h-0 min-w-0 flex-1 data-[orientation=horizontal]:h-px data-[orientation=vertical]:w-px data-[stub=true]:flex-none data-[orientation=horizontal]:data-[stub=true]:w-6 data-[orientation=vertical]:data-[stub=true]:h-6 data-[variant=solid]:bg-[var(--border)] data-[variant=dashed]:bg-[repeating-linear-gradient(var(--pk-dir),var(--border)_0_6px,transparent_6px_10px)] data-[variant=fade]:data-[side=solo]:bg-[linear-gradient(var(--pk-dir),transparent,var(--border)_20%,var(--border)_80%,transparent)] data-[variant=fade]:data-[side=before]:bg-[linear-gradient(var(--pk-dir),transparent,var(--border))] data-[variant=fade]:data-[side=after]:bg-[linear-gradient(var(--pk-dir),var(--border),transparent)]',
  label: 'flex shrink-0 items-center text-xs font-medium text-[color:var(--muted-foreground)]',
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
