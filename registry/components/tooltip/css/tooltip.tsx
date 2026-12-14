'use client';

import {
  Children,
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactElement,
} from 'react';
import { originFor, usePortal, usePosition, usePresence, type Placement } from '@/lib/pixikit/layer';
import './tooltip.css';

export type TooltipProps = {
  /** The text shown in the tooltip. */
  content: string;
  /** The one element the tooltip describes. It gets the hover and focus handlers and aria-describedby. */
  children: ReactElement;
  /** Where the tooltip sits around the element; it flips when there is no room. */
  placement?: Placement;
  /** Milliseconds to wait before showing on hover; no wait when another tooltip was open in the last 300ms. */
  delay?: number;
  /** Gap in px between the element and the tooltip. */
  offset?: number;
  /** A key hint shown after the text, such as `Ctrl K`. */
  shortcut?: string;
  /** Renders the tooltip in a portal on the page body; turn off to keep it inline. */
  portal?: boolean;
  /** Extra classes for the tooltip. */
  className?: string;
  /** Turns the tooltip off; the element stays mounted and nothing shows. */
  disabled?: boolean;
  /** A bold first line above the content, for a short note. */
  title?: string;
  /** solid is the dark label; card is a bordered panel in the popover colours, for a longer note. */
  variant?: 'solid' | 'card';
  /** Whether the tooltip is open, when you hold the state. */
  open?: boolean;
  /** Called with the next open state on hover, focus, leave, blur and Escape. */
  onOpenChange?: (open: boolean) => void;
};

type Target = {
  'aria-describedby'?: string;
  onPointerEnter?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
};

const S = {
  root: 'pk-tooltip',
  keys: 'pk-tooltip__keys',
  title: 'pk-tooltip__title',
  body: 'pk-tooltip__body',
};

let showing = 0;
let lastClosed = 0;

/** A short label for an element. It opens on hover and keyboard focus, closes on Escape, leave and blur, and never takes focus. */
export function Tooltip({
  content,
  children,
  placement = 'top',
  delay = 400,
  offset = 8,
  shortcut,
  portal = true,
  className,
  disabled = false,
  title,
  variant = 'solid',
  open: openProp,
  onOpenChange,
}: TooltipProps) {
  const id = useId();
  const [openState, setOpenState] = useState(false);
  const open = (openProp ?? openState) && !disabled;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };
  const anchor = useRef<HTMLElement | null>(null);
  const tip = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const { mounted, state } = usePresence(open, 100);
  const place = usePortal(portal);
  const pos = usePosition(anchor, tip, { open: mounted, placement, offset });

  useEffect(() => {
    if (!open) return;
    showing += 1;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      showing -= 1;
      lastClosed = performance.now();
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const show = (el: HTMLElement, wait: number, at: number) => {
    anchor.current = el;
    window.clearTimeout(timer.current);
    const quick = showing > 0 || at - lastClosed < 300;
    if (quick || wait <= 0) setOpen(true);
    else timer.current = window.setTimeout(() => setOpen(true), wait);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setOpen(false);
  };

  const child = Children.only(children);
  const own = (child.props ?? {}) as Target;
  // eslint-disable-next-line react-hooks/refs
  const target = cloneElement(child as ReactElement<Target>, {
    'aria-describedby': [own['aria-describedby'], mounted ? id : undefined].filter(Boolean).join(' ') || undefined,
    onPointerEnter: (event) => {
      own.onPointerEnter?.(event);
      if (event.pointerType !== 'touch') show(event.currentTarget, delay, event.timeStamp);
    },
    onPointerLeave: (event) => {
      own.onPointerLeave?.(event);
      hide();
    },
    onPointerDown: (event) => {
      own.onPointerDown?.(event);
      hide();
    },
    onFocus: (event) => {
      own.onFocus?.(event);
      if (event.currentTarget.matches(':focus-visible')) show(event.currentTarget, 0, event.timeStamp);
    },
    onBlur: (event) => {
      own.onBlur?.(event);
      hide();
    },
  });

  return (
    <>
      {target}
      {place(
        mounted && (
          <div
            ref={tip}
            id={id}
            role="tooltip"
            data-slot="tooltip"
            data-state={state}
            data-variant={variant}
            data-titled={title ? '' : undefined}
            className={[S.root, className].filter(Boolean).join(' ')}
            style={{ ...pos.style, transformOrigin: originFor(pos.placement) }}
          >
            {title && <span className={S.title}>{title}</span>}
            {title ? <span className={S.body}>{content}</span> : content}
            {shortcut && <kbd className={S.keys}>{shortcut}</kbd>}
          </div>
        ),
      )}
    </>
  );
}
