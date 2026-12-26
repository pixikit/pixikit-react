'use client';

import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import {
  originFor,
  tabbables,
  useControlledOpen,
  useDismiss,
  useFocusTrap,
  usePortal,
  usePosition,
  usePresence,
  type Placement,
} from '@/lib/pixikit/layer';

export type PopoverProps = {
  /** What the trigger button shows. The button is owned by the popover and carries aria-expanded and aria-controls. */
  trigger?: ReactNode;
  /** The panel content. */
  children?: ReactNode;
  /** Whether the panel is open, when you hold the state. */
  open?: boolean;
  /** Whether the panel is open at first, when the popover holds the state. */
  defaultOpen?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** Where the panel sits around the trigger; it flips when there is no room. */
  placement?: Placement;
  /** Gap in px between the trigger and the panel. */
  offset?: number;
  /** Gives the panel the width of the trigger. */
  matchWidth?: boolean;
  /** Traps focus inside the panel and returns it to the trigger on close. */
  modal?: boolean;
  /** Draws a small arrow pointing at the trigger. */
  arrow?: boolean;
  /** Width of the panel in px; leave out to fit the content. */
  width?: number;
  /** Renders the panel in a portal on the page body; turn off to keep it inline. */
  portal?: boolean;
  /** `click` toggles on a click. `hover` also opens on pointer hover and keyboard focus without moving focus in; the arrow key towards the panel, or a click, moves focus into it. */
  openOn?: 'click' | 'hover';
  /** `button` is a bordered button, `icon` a small round button for one icon in a line of text. */
  triggerLook?: 'button' | 'icon';
  /** Names the trigger for screen readers when it shows only an icon. */
  triggerLabel?: string;
  /** Extra classes for the panel. */
  className?: string;
};

const S = {
  root: 'inline-flex',
  trigger:
    'inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[state=open]:bg-[var(--muted)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  icon:
    "relative inline-flex size-5 cursor-pointer select-none items-center justify-center rounded-full border-0 bg-transparent p-0 text-[color:var(--muted-foreground)] outline-none transition-colors duration-150 after:absolute after:-inset-2 after:content-[''] hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[state=open]:text-[color:var(--foreground)] motion-reduce:transition-none [&_svg]:size-4 [@media(pointer:coarse)]:after:-inset-3",
  panel:
    '[--field:var(--background)] z-[60] box-border max-w-[calc(100vw-1rem)] rounded-xl border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] p-3 text-sm text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_-2px_rgb(0_0_0/0.08)] outline-none transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[220ms] data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:duration-[140ms] data-[state=closed]:[transform:scale(0.95)] motion-reduce:transition-none',
  arrow:
    'pointer-events-none absolute size-2 rotate-45 bg-[var(--popover,var(--card))] data-[side=bottom]:-top-[5px] data-[side=bottom]:border-l data-[side=bottom]:border-t data-[side=bottom]:border-solid data-[side=bottom]:border-[var(--border)] data-[side=top]:-bottom-[5px] data-[side=top]:border-b data-[side=top]:border-r data-[side=top]:border-solid data-[side=top]:border-[var(--border)] data-[side=right]:-left-[5px] data-[side=right]:border-b data-[side=right]:border-l data-[side=right]:border-solid data-[side=right]:border-[var(--border)] data-[side=left]:-right-[5px] data-[side=left]:border-r data-[side=left]:border-t data-[side=left]:border-solid data-[side=left]:border-[var(--border)]',
};

/** A panel anchored to a trigger button. It opens on click, closes on Escape or an outside click, flips and shifts to stay in view, and can trap focus when it is modal. */
export function Popover({
  trigger = 'Open',
  children,
  open: openProp,
  defaultOpen,
  onOpenChange,
  placement = 'bottom',
  offset = 8,
  matchWidth = false,
  modal = false,
  arrow = false,
  width,
  portal = true,
  openOn = 'click',
  triggerLook = 'button',
  triggerLabel,
  className,
}: PopoverProps) {
  const uid = useId();
  const [open, setOpen] = useControlledOpen(openProp, defaultOpen, onOpenChange);
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { mounted, state } = usePresence(open, 140);
  const place = usePortal(portal);
  const pos = usePosition(anchor, panel, { open: mounted, placement, offset, matchWidth });
  const side = pos.placement.split('-')[0];
  const vertical = side === 'top' || side === 'bottom';
  const hover = openOn === 'hover';
  const look = triggerLook === 'icon' ? S.icon : S.trigger;
  const timer = useRef(0);

  const later = (next: boolean, wait: number) => {
    window.clearTimeout(timer.current);
    if (wait <= 0) setOpen(next);
    else timer.current = window.setTimeout(() => setOpen(next), wait);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const enter = () => {
    const el = panel.current;
    if (el) (tabbables(el)[0] ?? el).focus({ preventScroll: true });
  };

  const close = () => {
    const active = document.activeElement;
    if (!active || active === document.body || panel.current?.contains(active)) anchor.current?.focus();
    setOpen(false);
  };
  useDismiss(open, close, [panel, anchor]);
  useFocusTrap(panel, open && modal, { returnFocus: anchor });

  useEffect(() => {
    const el = panel.current;
    if (open && !modal && !hover && el) (tabbables(el)[0] ?? el).focus({ preventScroll: true });
  }, [open, modal, hover, mounted]);

  const toward = { top: 'ArrowUp', bottom: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[side as 'top'];
  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!hover || !open || event.key !== toward) return;
    event.preventDefault();
    enter();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (modal || event.key !== 'Tab' || !panel.current) return;
    const items = tabbables(panel.current);
    const edge = event.shiftKey ? items[0] : items[items.length - 1];
    if (!edge || document.activeElement === edge || document.activeElement === panel.current) {
      anchor.current?.focus();
      setOpen(false);
    }
  };

  return (
    <span data-slot="popover" className={S.root}>
      <button
        ref={anchor}
        id={`${uid}-trigger`}
        type="button"
        aria-label={triggerLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `${uid}-panel` : undefined}
        data-state={open ? 'open' : 'closed'}
        onClick={() => {
          if (!hover) setOpen(!open);
          else if (open) enter();
          else {
            setOpen(true);
            requestAnimationFrame(enter);
          }
        }}
        onKeyDown={onTriggerKeyDown}
        onPointerEnter={hover ? (event) => event.pointerType !== 'touch' && later(true, 80) : undefined}
        onPointerLeave={hover ? () => later(false, 140) : undefined}
        onFocus={hover ? (event) => event.currentTarget.matches(':focus-visible') && later(true, 0) : undefined}
        onBlur={
          hover
            ? (event) => {
                if (!panel.current?.contains(event.relatedTarget as Node | null)) later(false, 0);
              }
            : undefined
        }
        className={look}
      >
        {trigger}
      </button>
      {place(
        mounted && (
          <div
            ref={panel}
            id={`${uid}-panel`}
            role="dialog"
            aria-modal={modal || undefined}
            aria-labelledby={`${uid}-trigger`}
            tabIndex={-1}
            data-slot="popover-panel"
            data-state={state}
            onKeyDown={onKeyDown}
            onPointerEnter={hover ? () => window.clearTimeout(timer.current) : undefined}
            onPointerLeave={hover ? () => later(false, 140) : undefined}
            onBlur={
              hover
                ? (event) => {
                    const to = event.relatedTarget as Node | null;
                    if (!panel.current?.contains(to) && to !== anchor.current) later(false, 0);
                  }
                : undefined
            }
            className={[S.panel, className].filter(Boolean).join(' ')}
            style={{
              ...pos.style,
              width: width ?? pos.style.width,
              transformOrigin: originFor(pos.placement, arrow ? pos.arrow : undefined),
            }}
          >
            {children}
            {arrow && (
              <span
                aria-hidden="true"
                data-side={side}
                className={S.arrow}
                style={vertical ? { left: pos.arrow - 5 } : { top: pos.arrow - 5 }}
              />
            )}
          </div>
        ),
      )}
    </span>
  );
}
