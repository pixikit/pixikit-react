'use client';

import { useId, type ReactNode } from 'react';
import { useControlledOpen, usePresence } from '@/lib/pixikit/layer';

const S = {
  root: 'w-full',
  trigger: 'group/trigger flex w-full cursor-pointer select-none items-center justify-between gap-3 rounded-lg border-0 bg-transparent px-3 py-2 text-left font-[inherit] text-sm font-medium leading-5 text-[color:var(--foreground)] outline-none transition-[background-color,transform] duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  label: 'min-w-0 flex-1',
  chevron: 'inline-flex size-4 shrink-0 items-center justify-center text-[color:var(--muted-foreground)] transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[state=open]/trigger:rotate-180 motion-reduce:transition-none [&_svg]:size-4',
  panel: 'grid grid-rows-[0fr] transition-[grid-template-rows,visibility] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:grid-rows-[1fr] data-[state=closed]:invisible motion-reduce:transition-none',
  clip: 'min-h-0 overflow-hidden',
  body: 'px-3 pb-2 pt-1 text-sm leading-5 text-[color:var(--muted-foreground)]',
};

export type CollapsibleProps = {
  /** The text or element that opens and closes the section. */
  trigger?: ReactNode;
  /** The content of the section. */
  children?: ReactNode;
  /** Whether the section is open, when you hold the state. */
  open?: boolean;
  /** Whether the section is open at first, when the component holds the state. */
  defaultOpen?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** Stops the trigger from opening or closing the section. */
  disabled?: boolean;
  /** Shows a chevron that turns when the section is open. */
  chevron?: boolean;
  /** Keeps the content in the page while the section is closed. */
  keepMounted?: boolean;
  className?: string;
};

const CHEVRON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

/** One section that opens and closes, with a height that animates without a jump. */
export function Collapsible({
  trigger,
  children,
  open: openProp,
  defaultOpen,
  onOpenChange,
  disabled = false,
  chevron = true,
  keepMounted = false,
  className,
}: CollapsibleProps) {
  const uid = useId();
  const [open, setOpen] = useControlledOpen(openProp, defaultOpen, onOpenChange);
  const { mounted } = usePresence(open, 260);
  const state = open ? 'open' : 'closed';

  return (
    <div data-slot="collapsible" data-state={state} className={[S.root, className].filter(Boolean).join(' ')}>
      <button
        type="button"
        id={`${uid}-trigger`}
        aria-expanded={open}
        aria-controls={`${uid}-panel`}
        disabled={disabled}
        data-state={state}
        className={S.trigger}
        onClick={() => setOpen(!open)}
      >
        <span className={S.label}>{trigger}</span>
        {chevron && <span className={S.chevron}>{CHEVRON}</span>}
      </button>
      <div id={`${uid}-panel`} role="region" aria-labelledby={`${uid}-trigger`} data-state={state} className={S.panel}>
        <div className={S.clip}>{(keepMounted || mounted) && <div className={S.body}>{children}</div>}</div>
      </div>
    </div>
  );
}
