'use client';

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import {
  useControlledOpen,
  useDismiss,
  useFocusTrap,
  usePortal,
  usePresence,
  useScrollLock,
} from '@/lib/pixikit/layer';
import { ScrollArea } from '@/components/pixikit/scroll-area';

export type SheetProps = {
  /** What the trigger button shows. Leave it out to open the sheet with `open` instead. */
  trigger?: ReactNode;
  /** Whether the sheet is open, when you hold the state. */
  open?: boolean;
  /** Whether the sheet is open at first, when the sheet holds the state. */
  defaultOpen?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** The edge the panel slides in from. */
  side?: 'right' | 'left' | 'top' | 'bottom';
  /** Width (left and right) or height (top and bottom): px, a preset, or `full`. */
  size?: number | 'sm' | 'md' | 'lg' | 'full';
  /** The heading; it names the sheet for screen readers. */
  title?: string;
  /** A line under the title; it describes the sheet for screen readers. */
  description?: string;
  /** Replaces the title block with your own header, such as a select and icon buttons. Give `title` or `ariaLabel` too, so the sheet keeps its name. */
  header?: ReactNode;
  /** The name for screen readers when `header` stands in for the title and no `title` is given. */
  ariaLabel?: string;
  /** The body content; it scrolls when it is long. */
  children?: ReactNode;
  /** Gives the body its full height and no padding, for content that scrolls by itself, such as a chat. */
  fill?: boolean;
  /** Sticks to the bottom of the panel; a shadow shows above it while the body has more to scroll. */
  footer?: ReactNode;
  /** Dims the page and closes on a click outside. Without it the page stays usable and focus is not trapped. */
  backdrop?: boolean;
  /** Where the close button sits: in the header, outside the panel's edge, or not at all. */
  closePlacement?: 'inside' | 'outside' | 'none';
  /** Lets a drag toward the edge move the panel; it closes past a third of its size or on a flick. A bottom sheet shows a grab handle. */
  draggable?: boolean;
  /** Called before a user close (Escape, backdrop, close button, drag). Return false to keep the sheet open, for example with unsaved changes. */
  onCloseRequest?: () => boolean;
  /** Renders in a portal on the page body and locks page scroll; turn off to fill the nearest positioned parent instead. */
  portal?: boolean;
  /** Extra classes for the sheet panel. */
  className?: string;
};

const PRESETS = {
  x: { sm: 320, md: 420, lg: 560 },
  y: { sm: 240, md: 360, lg: 520 },
};

const S = {
  trigger:
    'inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  root: 'pointer-events-none z-50 box-border overflow-hidden data-[portal=true]:fixed data-[portal=true]:inset-0 data-[portal=false]:absolute data-[portal=false]:inset-0',
  backdrop:
    'pointer-events-auto absolute inset-0 bg-[color-mix(in_oklab,var(--foreground)_40%,transparent)] transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[260ms] data-[state=closed]:opacity-0 data-[state=closed]:duration-[200ms] motion-reduce:transition-none',
  panel:
    '[--field:var(--background)] pointer-events-auto absolute box-border flex flex-col border-0 border-solid border-[var(--border)] bg-[var(--popover,var(--card))] text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_0_48px_-8px_rgb(0_0_0/0.3)] outline-none transition-transform ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[320ms] data-[state=closed]:pointer-events-none data-[state=closed]:duration-[200ms] data-[dragging=true]:cursor-grabbing data-[axis=x]:[touch-action:pan-y] data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:border-l data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:border-r data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:rounded-b-2xl data-[side=top]:border-b data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:rounded-t-2xl data-[side=bottom]:border-t data-[state=open]:data-[dragging=true]:data-[axis=x]:[transform:translateX(var(--pk-drag,0px))] data-[state=open]:data-[dragging=true]:data-[axis=y]:[transform:translateY(var(--pk-drag,0px))] data-[state=closed]:data-[side=right]:[transform:translateX(100%)] data-[state=closed]:data-[side=left]:[transform:translateX(-100%)] data-[state=closed]:data-[side=top]:[transform:translateY(-100%)] data-[state=closed]:data-[side=bottom]:[transform:translateY(100%)] motion-reduce:transition-none',
  inner: 'relative flex min-h-0 flex-1 flex-col overflow-hidden [border-radius:inherit]',
  handle: 'flex h-5 shrink-0 cursor-grab items-center justify-center data-[axis=y]:[touch-action:none]',
  grip: 'h-1 w-9 rounded-full bg-[var(--border)]',
  head: 'shrink-0 px-5 pb-3 pt-5 data-[close=true]:pr-14 data-[axis=y]:[touch-action:none]',
  title: 'm-0 text-base font-semibold leading-6 text-[color:var(--foreground)]',
  description: 'm-0 mt-1 text-sm leading-5 text-[color:var(--muted-foreground)]',
  body: 'min-h-0 flex-1 text-sm',
  bodyView: 'px-5 py-2',
  content: 'min-w-0 data-[fill=true]:flex data-[fill=true]:h-full data-[fill=true]:flex-col',
  footer:
    'relative z-[1] flex shrink-0 flex-wrap items-center justify-end gap-2 bg-[var(--popover,var(--card))] px-5 py-4 transition-shadow duration-200 data-[raised=true]:shadow-[0_-10px_16px_-10px_rgb(0_0_0/0.18)] motion-reduce:transition-none',
  close:
    'absolute right-3 top-3 z-[2] inline-flex size-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-[color:var(--muted-foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-y-[6px] [@media(pointer:coarse)]:after:-inset-x-[6px] [@media(pointer:coarse)]:after:content-[""]',
  outside:
    'absolute inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] text-[color:var(--foreground)] shadow-[0_4px_12px_-2px_rgb(0_0_0/0.2)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[side=right]:right-[calc(100%+0.75rem)] data-[side=right]:top-3 data-[side=left]:left-[calc(100%+0.75rem)] data-[side=left]:top-3 data-[side=top]:right-3 data-[side=top]:top-[calc(100%+0.75rem)] data-[side=bottom]:bottom-[calc(100%+0.75rem)] data-[side=bottom]:right-3 motion-reduce:transition-none [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-y-[4px] [@media(pointer:coarse)]:after:-inset-x-[4px] [@media(pointer:coarse)]:after:content-[""]',
  hidden: 'sr-only',
};

type Drag = { id: number; from: number; delta: number; at: number; speed: number; live: boolean };

function Cross() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" width="16" height="16">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

/** A panel that slides in from an edge. It scrolls its body, keeps a footer in view, follows a drag toward its edge, and can ask before it closes. */
export function Sheet({
  trigger,
  open: openProp,
  defaultOpen,
  onOpenChange,
  side = 'right',
  size = 'md',
  title,
  description,
  header,
  ariaLabel,
  children,
  footer,
  backdrop = true,
  closePlacement = 'inside',
  draggable = true,
  onCloseRequest,
  portal = true,
  fill = false,
  className,
}: SheetProps) {
  const uid = useId();
  const [open, setOpen] = useControlledOpen(openProp, defaultOpen, onOpenChange);
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [raised, setRaised] = useState(false);
  const { mounted, state } = usePresence(open, 200);
  const place = usePortal(portal);
  const axis = side === 'left' || side === 'right' ? 'x' : 'y';
  const sign = side === 'right' || side === 'bottom' ? 1 : -1;
  const extent = size === 'full' ? '100%' : `${typeof size === 'number' ? size : PRESETS[axis][size]}px`;

  const requestClose = useCallback(() => {
    if (onCloseRequest?.() === false) return;
    setOpen(false);
  }, [onCloseRequest, setOpen]);

  useDismiss(open, requestClose, [panel, anchor], { outside: backdrop });
  useFocusTrap(panel, open && backdrop, { returnFocus: trigger !== undefined ? anchor : true });
  useScrollLock(open && backdrop && portal);

  useEffect(() => {
    const el = body.current;
    const inner = content.current;
    if (!el || !inner) return;
    const edges = () => setRaised(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
    const observer = new ResizeObserver(edges);
    observer.observe(el);
    observer.observe(inner);
    el.addEventListener('scroll', edges, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', edges);
    };
  }, [mounted]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggable || event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('button,a,input,textarea,select,label,[contenteditable="true"],[data-no-drag]')) return;
    const scroller = body.current;
    if (scroller?.contains(target) && (scroller.scrollHeight > scroller.clientHeight + 1 || scroller.scrollWidth > scroller.clientWidth + 1)) return;
    drag.current = { id: event.pointerId, from: axis === 'x' ? event.clientX : event.clientY, delta: 0, at: event.timeStamp, speed: 0, live: false };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = panel.current;
    if (!d || !el || d.id !== event.pointerId) return;
    const now = axis === 'x' ? event.clientX : event.clientY;
    if (!d.live) {
      if (Math.abs(now - d.from) < 6) return;
      d.live = true;
      el.setPointerCapture(event.pointerId);
      el.style.transition = 'none';
      el.dataset.dragging = 'true';
    }
    const delta = Math.max(0, (now - d.from) * sign);
    const dt = event.timeStamp - d.at;
    if (dt > 0) d.speed = (delta - d.delta) / dt;
    d.delta = delta;
    d.at = event.timeStamp;
    el.style.setProperty('--pk-drag', `${delta * sign}px`);
  };

  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = panel.current;
    drag.current = null;
    if (!d?.live || !el) return;
    el.style.transition = '';
    el.style.removeProperty('--pk-drag');
    delete el.dataset.dragging;
    const length = axis === 'x' ? el.offsetWidth : el.offsetHeight;
    const flick = event.type === 'pointerup' && event.timeStamp - d.at < 80 && d.speed > 0.5;
    if (event.type === 'pointerup' && (d.delta > length / 3 || flick)) requestClose();
  };

  return (
    <>
      {trigger !== undefined && (
        <button
          ref={anchor}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          data-slot="sheet-trigger"
          data-state={open ? 'open' : 'closed'}
          onClick={() => (open ? requestClose() : setOpen(true))}
          className={S.trigger}
        >
          {trigger}
        </button>
      )}
      {place(
        mounted && (
          <div data-slot="sheet" data-state={state} data-portal={portal} className={S.root}>
            {backdrop && <div aria-hidden="true" data-state={state} className={S.backdrop} />}
            <div
              ref={panel}
              role="dialog"
              aria-modal={backdrop || undefined}
              aria-label={header !== undefined && !title ? (ariaLabel ?? 'Sheet') : undefined}
              aria-labelledby={title ? `${uid}-title` : undefined}
              aria-describedby={description ? `${uid}-description` : undefined}
              tabIndex={-1}
              data-state={state}
              data-side={side}
              data-axis={axis}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              className={[S.panel, className].filter(Boolean).join(' ')}
              style={axis === 'x' ? { width: extent, maxWidth: '100%' } : { height: extent, maxHeight: '100%' }}
            >
              <div className={S.inner}>
                {draggable && side === 'bottom' && (
                  <div aria-hidden="true" data-axis={axis} className={S.handle}>
                    <span className={S.grip} />
                  </div>
                )}
                {header !== undefined ? (
                  <div data-axis={axis} data-close={closePlacement === 'inside'} className={S.head}>
                    {title && (
                      <h2 id={`${uid}-title`} className={S.hidden}>
                        {title}
                      </h2>
                    )}
                    {header}
                  </div>
                ) : (title || description) && (
                  <div data-axis={axis} data-close={closePlacement === 'inside'} className={S.head}>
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
                )}
                <ScrollArea className={S.body} viewportClassName={fill ? undefined : S.bodyView} viewportRef={body}>
                  <div ref={content} data-fill={fill} className={S.content}>
                    {children}
                  </div>
                </ScrollArea>
                {footer && (
                  <div data-raised={raised} className={S.footer}>
                    {footer}
                  </div>
                )}
                {closePlacement === 'inside' && (
                  <button type="button" onClick={requestClose} className={S.close}>
                    <Cross />
                    <span className={S.hidden}>Close</span>
                  </button>
                )}
              </div>
              {closePlacement === 'outside' && (
                <button type="button" data-side={side} onClick={requestClose} className={S.outside}>
                  <Cross />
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
