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
  trigger:
    'inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  root: 'z-50 box-border flex items-center justify-center overflow-hidden p-4 data-[portal=true]:fixed data-[portal=true]:inset-0 data-[portal=false]:absolute data-[portal=false]:inset-0 data-[sheet=true]:items-end data-[sheet=true]:p-0',
  backdrop:
    'absolute inset-0 bg-[color-mix(in_oklab,var(--foreground)_40%,transparent)] transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[240ms] data-[state=closed]:opacity-0 data-[state=closed]:duration-[160ms] motion-reduce:transition-none',
  panel:
    '[--field:var(--background)] relative box-border flex max-h-full w-full flex-col overflow-hidden rounded-2xl border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_24px_64px_-12px_rgb(0_0_0/0.35),0_4px_12px_-4px_rgb(0_0_0/0.12)] outline-none transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] data-[size=sm]:max-w-sm data-[size=md]:max-w-md data-[size=lg]:max-w-xl data-[sheet=true]:max-w-none data-[sheet=true]:rounded-b-none data-[sheet=true]:border-b-0 data-[state=open]:duration-[260ms] data-[state=closed]:duration-[160ms] data-[state=closed]:data-[sheet=false]:opacity-0 data-[state=closed]:data-[sheet=false]:[transform:scale(0.95)] data-[state=closed]:data-[sheet=true]:[transform:translateY(100%)] motion-reduce:transition-none',
  head: 'flex shrink-0 items-start gap-3 px-5 pt-5 data-[close=true]:pr-12',
  icon: 'inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-[color:var(--foreground)] data-[tone=danger]:bg-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_14%,transparent)] data-[tone=danger]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] [&_svg]:size-5',
  text: 'grid min-w-0 gap-1 pt-0.5',
  title: 'm-0 text-base font-semibold leading-6 text-[color:var(--foreground)]',
  description: 'm-0 text-sm leading-5 text-[color:var(--muted-foreground)]',
  body: 'min-h-0 flex-1 text-sm',
  bodyView: 'px-5 pt-4',
  footer:
    'flex shrink-0 flex-wrap items-center justify-end gap-2 px-5 pb-5 pt-5 data-[sheet=true]:flex-col-reverse data-[sheet=true]:items-stretch data-[sheet=true]:[&>*]:w-full',
  close:
    'absolute right-3 top-3 inline-flex size-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-[color:var(--muted-foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-y-[6px] [@media(pointer:coarse)]:after:-inset-x-[6px] [@media(pointer:coarse)]:after:content-[""]',
  hidden: 'sr-only',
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
                <ScrollArea className={S.body} viewportClassName={`${S.bodyView} ${footer ? '' : 'pb-5'}`}>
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
