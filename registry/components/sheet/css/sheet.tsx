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
import './sheet.css';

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
  trigger: 'pk-sheet__trigger',
  root: 'pk-sheet',
  backdrop: 'pk-sheet__backdrop',
  panel: 'pk-sheet__panel',
  inner: 'pk-sheet__inner',
  handle: 'pk-sheet__handle',
  grip: 'pk-sheet__grip',
  head: 'pk-sheet__head',
  title: 'pk-sheet__title',
  description: 'pk-sheet__description',
  body: 'pk-sheet__body',
  bodyView: 'pk-sheet__body-view',
  content: 'pk-sheet__content',
  footer: 'pk-sheet__footer',
  close: 'pk-sheet__close',
  outside: 'pk-sheet__outside',
  hidden: 'pk-sheet__hidden',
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
