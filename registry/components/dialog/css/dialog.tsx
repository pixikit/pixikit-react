'use client';

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  useControlledOpen,
  useDismiss,
  useFocusTrap,
  usePortal,
  usePresence,
  useScrollLock,
} from '@/lib/pixikit/layer';
import { ScrollArea } from '@/components/pixikit/scroll-area';
import './dialog.css';

export type DialogProps = {
  /** What the trigger button shows. Leave it out to open the dialog with `open` instead. */
  trigger?: ReactNode;
  /** Whether the dialog is open, when you hold the state. */
  open?: boolean;
  /** Whether the dialog is open at first, when the dialog holds the state. */
  defaultOpen?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** The heading; it names the dialog for screen readers. */
  title?: string;
  /** A line under the title; it describes the dialog for screen readers. */
  description?: string;
  /** The body content. */
  children?: ReactNode;
  /** The buttons at the bottom. The first tabbable element gets focus when it opens, so put Cancel first. */
  footer?: ReactNode;
  /** The widest the dialog grows. */
  size?: 'sm' | 'md' | 'lg';
  /** `danger` uses role alertdialog and tints the icon. */
  tone?: 'default' | 'danger';
  /** An icon shown in a round badge before the title. */
  icon?: ReactNode;
  /** Shows a close button in the corner. */
  showClose?: boolean;
  /** Closes the dialog when the backdrop is clicked. */
  closeOnBackdrop?: boolean;
  /** The element to focus when it opens; default is the first tabbable. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Docks to the bottom edge as a sheet with stacked, full-width footer buttons when its container is narrower than 480px. */
  sheetOnMobile?: boolean;
  /** Renders in a portal on the page body and locks page scroll; turn off to fill the nearest positioned parent instead. */
  portal?: boolean;
  /** Extra classes for the dialog panel. */
  className?: string;
};

const S = {
  trigger: 'pk-dialog__trigger',
  root: 'pk-dialog',
  backdrop: 'pk-dialog__backdrop',
  panel: 'pk-dialog__panel',
  head: 'pk-dialog__head',
  icon: 'pk-dialog__icon',
  text: 'pk-dialog__text',
  title: 'pk-dialog__title',
  description: 'pk-dialog__description',
  body: 'pk-dialog__body',
  bodyView: 'pk-dialog__body-view',
  bodyEnd: 'pk-dialog__body-view--end',
  footer: 'pk-dialog__footer',
  close: 'pk-dialog__close',
  hidden: 'pk-dialog__hidden',
};

/** A centred modal with a backdrop. It traps focus, locks page scroll, returns focus on close, and docks to the bottom as a sheet when its container is narrow. */
export function Dialog({
  trigger,
  open: openProp,
  defaultOpen,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  tone = 'default',
  icon,
  showClose = true,
  closeOnBackdrop = true,
  initialFocus,
  sheetOnMobile = true,
  portal = true,
  className,
}: DialogProps) {
  const uid = useId();
  const [open, setOpen] = useControlledOpen(openProp, defaultOpen, onOpenChange);
  const anchor = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  const { mounted, state } = usePresence(open, 160);
  const place = usePortal(portal);
  const sheet = sheetOnMobile && narrow;

  useDismiss(open, () => setOpen(false), [panel], { outside: closeOnBackdrop });
  useFocusTrap(panel, open, { initialFocus, returnFocus: trigger !== undefined ? anchor : true });
  useScrollLock(open && portal);

  useEffect(() => {
    const el = root.current;
    if (!el || !sheetOnMobile) return;
    const observer = new ResizeObserver(() => setNarrow(el.clientWidth < 480));
    observer.observe(el);
    return () => observer.disconnect();
  }, [mounted, sheetOnMobile]);

  return (
    <>
      {trigger !== undefined && (
        <button
          ref={anchor}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          data-slot="dialog-trigger"
          data-state={open ? 'open' : 'closed'}
          onClick={() => setOpen(!open)}
          className={S.trigger}
        >
          {trigger}
        </button>
      )}
      {place(
        mounted && (
          <div ref={root} data-slot="dialog" data-state={state} data-portal={portal} data-sheet={sheet} className={S.root}>
            <div aria-hidden="true" data-state={state} className={S.backdrop} />
            <div
              ref={panel}
              role={tone === 'danger' ? 'alertdialog' : 'dialog'}
              aria-modal="true"
              aria-labelledby={title ? `${uid}-title` : undefined}
              aria-describedby={description ? `${uid}-description` : undefined}
              tabIndex={-1}
              data-state={state}
              data-size={size}
              data-sheet={sheet}
              className={[S.panel, className].filter(Boolean).join(' ')}
            >
              {(title || description || icon) && (
                <div data-close={showClose} className={S.head}>
                  {icon && (
                    <span aria-hidden="true" data-tone={tone} className={S.icon}>
                      {icon}
                    </span>
                  )}
                  <div className={S.text}>
                    {title && (
                      <h2 id={`${uid}-title`} className={S.title}>
                        {title}
                      </h2>
                    )}
                    {description && (
                      <p id={`${uid}-description`} className={S.description}>
                        {description}
                      </p>
                    )}
                  </div>
                </div>
              )}
              {children && (
                <ScrollArea className={S.body} viewportClassName={`${S.bodyView} ${footer ? '' : S.bodyEnd}`}>
                  {children}
                </ScrollArea>
              )}
              {footer && (
                <div data-sheet={sheet} className={S.footer}>
                  {footer}
                </div>
              )}
              {showClose && (
                <button type="button" onClick={() => setOpen(false)} className={S.close}>
                  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" width="16" height="16">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                  <span className={S.hidden}>Close</span>
                </button>
              )}
            </div>
          </div>
        ),
      )}
    </>
  );
}
