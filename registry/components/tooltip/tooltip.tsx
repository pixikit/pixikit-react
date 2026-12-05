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
  root: 'pointer-events-none z-[70] box-border flex max-w-[min(20rem,calc(100vw-1rem))] items-center gap-2 rounded-md bg-[var(--foreground)] px-2 py-1 text-xs font-medium leading-4 text-[color:var(--background)] shadow-[0_4px_12px_-2px_rgb(0_0_0/0.2)] transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[180ms] data-[state=closed]:opacity-0 data-[state=closed]:duration-[100ms] data-[state=closed]:[transform:scale(0.96)] motion-reduce:transition-none',
  keys: 'rounded bg-[color-mix(in_oklab,var(--background)_22%,transparent)] px-1 font-[inherit] text-[11px] leading-4 opacity-80',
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
}: TooltipProps) {
  const id = useId();
  const [openState, setOpen] = useState(false);
  const open = openState && !disabled;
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
            className={[S.root, className].filter(Boolean).join(' ')}
            style={{ ...pos.style, transformOrigin: originFor(pos.placement) }}
          >
            {content}
            {shortcut && <kbd className={S.keys}>{shortcut}</kbd>}
          </div>
        ),
      )}
    </>
  );
}
