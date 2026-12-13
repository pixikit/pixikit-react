'use client';

import { useId, type ReactNode } from 'react';
import { useControlledOpen, usePresence } from '@/lib/pixikit/layer';
import './collapsible.css';

const S = {
  root: 'pk-collapsible',
  trigger: 'pk-collapsible__trigger',
  label: 'pk-collapsible__label',
  chevron: 'pk-collapsible__chevron',
  panel: 'pk-collapsible__panel',
  clip: 'pk-collapsible__clip',
  body: 'pk-collapsible__body',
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
