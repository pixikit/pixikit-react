import { createPortal } from 'react-dom';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';

export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Placement = Side | `${Side}-start` | `${Side}-end`;

type Ref = RefObject<HTMLElement | null>;

/** True when the user prefers reduced motion. Safe to call on the server (false). */
export const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Layers that are open, last is the topmost. */
const layers: object[] = [];
/** Focus traps that are active, last is the topmost. */
const traps: object[] = [];

export type DismissOptions = {
  /** Close on Escape. Default true. */
  escape?: boolean;
  /** Close on a pointerdown outside every element in `refs`. Default true. */
  outside?: boolean;
};

/** Calls `onClose` on Escape or a pointerdown outside `refs` while `open`. Only the topmost open layer reacts, so nested layers close one at a time. Put the trigger in `refs` too. */
export function useDismiss(open: boolean, onClose: () => void, refs: Ref[], options: DismissOptions = {}) {
  const { escape = true, outside = true } = options;
  const close = useRef(onClose);
  const inside = useRef(refs);
  useEffect(() => {
    close.current = onClose;
    inside.current = refs;
  });
  useEffect(() => {
    if (!open) return;
    const token = {};
    layers.push(token);
    const top = () => layers[layers.length - 1] === token;
    // A layer inside an inert subtree is a picture of itself: it ignores keys and clicks.
    const idle = () => inside.current.some((ref) => ref.current?.closest('[inert]'));
    const onKey = (event: KeyboardEvent) => {
      if (escape && event.key === 'Escape' && top() && !idle()) close.current();
    };
    const onDown = (event: PointerEvent) => {
      if (!outside || !top() || idle()) return;
      const target = event.target as Node | null;
      if (target && inside.current.some((ref) => ref.current?.contains(target))) return;
      close.current();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
      layers.splice(layers.indexOf(token), 1);
    };
  }, [open, escape, outside]);
}

const TABBABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';

/** The elements inside `root` that Tab can reach. */
export function tabbables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter((el) => el.getClientRects().length > 0);
}

export type FocusTrapOptions = {
  /** The element to focus first. Default: the first tabbable, else the container. */
  initialFocus?: Ref;
  /** Give focus back when the trap ends: `true` (default) to the element that had it before, a ref to another element, `false` to leave it. */
  returnFocus?: boolean | Ref;
};

/** Moves focus into `ref` while `active`, keeps Tab and Shift+Tab inside it, and returns focus when it ends. */
export function useFocusTrap(ref: Ref, active: boolean, options: FocusTrapOptions = {}) {
  const { initialFocus, returnFocus = true } = options;
  useEffect(() => {
    if (!active) return;
    let detach: (() => void) | undefined;
    let frame = 0;
    let tries = 0;
    const previous = document.activeElement as HTMLElement | null;
    const attach = (root: HTMLElement) => {
      if (root.closest('[inert]')) return;
      const token = {};
      traps.push(token);
      if (!root.hasAttribute('tabindex')) root.tabIndex = -1;
      const wanted = initialFocus?.current;
      const usable = wanted && wanted.isConnected && !(wanted as HTMLButtonElement).disabled && wanted.getAttribute('aria-disabled') !== 'true';
      (usable ? wanted : (tabbables(root)[0] ?? root)).focus({ preventScroll: true });
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== 'Tab' || traps[traps.length - 1] !== token) return;
        const items = tabbables(root);
        const first = items[0];
        const last = items[items.length - 1];
        const current = document.activeElement;
        if (!first || !last) {
          event.preventDefault();
          root.focus({ preventScroll: true });
        } else if (!root.contains(current)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus({ preventScroll: true });
        } else if (event.shiftKey && (current === first || current === root)) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!event.shiftKey && current === last) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
      };
      document.addEventListener('keydown', onKey);
      detach = () => {
        document.removeEventListener('keydown', onKey);
        traps.splice(traps.indexOf(token), 1);
      };
    };
    const find = () => {
      const root = ref.current;
      if (root) attach(root);
      else if (tries++ < 60) frame = requestAnimationFrame(find);
    };
    find();
    return () => {
      cancelAnimationFrame(frame);
      if (!detach) return;
      detach();
      const back = returnFocus === false ? null : returnFocus === true ? previous : returnFocus.current;
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
  }, [ref, active, initialFocus, returnFocus]);
}

let locks = 0;
let saved = { overflow: '', paddingRight: '' };

/** Locks page scroll while any layer asks for it. Counted, restores the previous overflow and keeps the layout steady by padding for the scrollbar. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const body = document.body;
    if (locks === 0) {
      saved = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
      const bar = window.innerWidth - document.documentElement.clientWidth;
      if (bar > 0) body.style.paddingRight = `${(parseFloat(getComputedStyle(body).paddingRight) || 0) + bar}px`;
      // The width Radix publishes too: fixed elements add it to `right` to stay in place.
      body.style.setProperty('--removed-body-scroll-bar-size', `${bar}px`);
      body.style.overflow = 'hidden';
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) {
        body.style.overflow = saved.overflow;
        body.style.paddingRight = saved.paddingRight;
        body.style.removeProperty('--removed-body-scroll-bar-size');
      }
    };
  }, [active]);
}

export type PositionOptions = {
  /** Positions only while true. */
  open: boolean;
  /** Where the floating element sits around the anchor. Default `bottom`. */
  placement?: Placement;
  /** Gap in px between anchor and floating element. Default 8. */
  offset?: number;
  /** Move to the opposite side when there is no room. Default true. */
  flip?: boolean;
  /** Slide along the edge to stay inside the viewport. Default true. */
  shift?: boolean;
  /** Give the floating element the anchor's width. Default false. */
  matchWidth?: boolean;
  /** With `matchWidth`, the narrowest the floating element may get in px. Default 0. */
  minWidth?: number;
  /** Smallest gap in px kept to the viewport edge. Default 8. */
  padding?: number;
};

export type Position = {
  /** Spread on the floating element: `position: fixed`, left, top and an optional width. */
  style: CSSProperties;
  /** The placement used after flipping. */
  placement: Placement;
  /** Px from the floating element's left (top and bottom placements) or top (left and right) to the anchor's centre. */
  arrow: number;
};

type Spot = { x: number; y: number; width?: number; placement: Placement; arrow: number };

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/** The CSS transform-origin for a layer placed at `placement`: the point it grows from (towards the anchor). */
export function originFor(placement: Placement, arrow?: number): string {
  const [side, align = 'center'] = placement.split('-') as [Side, string?];
  const along = arrow !== undefined ? `${arrow}px` : align === 'start' ? '1.25rem' : align === 'end' ? 'calc(100% - 1.25rem)' : '50%';
  if (side === 'bottom') return `${along} 0`;
  if (side === 'top') return `${along} 100%`;
  if (side === 'right') return `0 ${along}`;
  return `100% ${along}`;
}

/** Viewport coordinates of the box that `position: fixed` resolves against for `el`: the viewport, or the nearest ancestor with a transform, filter or containment. */
function fixedOrigin(el: HTMLElement): { x: number; y: number } {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const cs = getComputedStyle(node);
    const holds =
      cs.transform !== 'none' ||
      cs.translate !== 'none' ||
      cs.rotate !== 'none' ||
      cs.scale !== 'none' ||
      cs.perspective !== 'none' ||
      cs.filter !== 'none' ||
      (cs.backdropFilter && cs.backdropFilter !== 'none') ||
      /paint|layout|strict|content/.test(cs.contain) ||
      /transform|perspective|filter/.test(cs.willChange);
    if (holds) {
      const box = node.getBoundingClientRect();
      return { x: box.left + node.clientLeft - node.scrollLeft, y: box.top + node.clientTop - node.scrollTop };
    }
  }
  return { x: 0, y: 0 };
}

/** Positions `floating` next to `anchor` with `position: fixed`; flips, shifts, and follows scroll, resize and size changes while open. */
export function usePosition(anchor: Ref, floating: Ref, options: PositionOptions): Position {
  const { open, placement = 'bottom', offset = 8, flip = true, shift = true, matchWidth = false, minWidth = 0, padding = 8 } = options;
  const [spot, setSpot] = useState<Spot | null>(null);

  useEffect(() => {
    if (!open) return;
    const update = () => {
      const a = anchor.current;
      const f = floating.current;
      if (!a || !f) return;
      const rect = a.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const fw = matchWidth ? Math.max(rect.width, Math.min(minWidth, vw - padding * 2)) : f.offsetWidth;
      const fh = f.offsetHeight;
      const vh = window.innerHeight;
      const [want, align = 'center'] = placement.split('-') as [Side, string?];
      const room: Record<Side, number> = {
        top: rect.top - padding,
        bottom: vh - rect.bottom - padding,
        left: rect.left - padding,
        right: vw - rect.right - padding,
      };
      const need = (want === 'top' || want === 'bottom' ? fh : fw) + offset;
      const side = flip && room[want] < need && room[OPPOSITE[want]] > room[want] ? OPPOSITE[want] : want;
      const vertical = side === 'top' || side === 'bottom';
      let x: number;
      let y: number;
      if (vertical) {
        y = side === 'top' ? rect.top - fh - offset : rect.bottom + offset;
        x = align === 'start' ? rect.left : align === 'end' ? rect.right - fw : rect.left + (rect.width - fw) / 2;
      } else {
        x = side === 'left' ? rect.left - fw - offset : rect.right + offset;
        y = align === 'start' ? rect.top : align === 'end' ? rect.bottom - fh : rect.top + (rect.height - fh) / 2;
      }
      if (shift) {
        x = Math.max(padding, Math.min(x, vw - fw - padding));
        y = Math.max(padding, Math.min(y, vh - fh - padding));
      }
      const origin = fixedOrigin(f);
      const arrow = vertical ? rect.left + rect.width / 2 - x : rect.top + rect.height / 2 - y;
      const limit = (vertical ? fw : fh) - 14;
      const next: Spot = {
        x: Math.round(x - origin.x),
        y: Math.round(y - origin.y),
        width: matchWidth ? Math.round(fw) : undefined,
        placement: (align === 'center' ? side : `${side}-${align}`) as Placement,
        arrow: Math.round(Math.max(14, Math.min(arrow, limit))),
      };
      setSpot((prev) =>
        prev && prev.x === next.x && prev.y === next.y && prev.width === next.width && prev.placement === next.placement && prev.arrow === next.arrow
          ? prev
          : next,
      );
    };
    const frame = requestAnimationFrame(update);
    const observer = new ResizeObserver(update);
    if (anchor.current) observer.observe(anchor.current);
    if (floating.current) observer.observe(floating.current);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, anchor, floating, placement, offset, flip, shift, matchWidth, minWidth, padding]);

  return {
    style: { position: 'fixed', left: spot?.x ?? 0, top: spot?.y ?? 0, width: spot?.width },
    placement: spot?.placement ?? placement,
    arrow: spot?.arrow ?? 20,
  };
}

/** Keeps a layer mounted for `duration` ms after `open` turns false so its exit transition can run. `state` is `open` once the layer has mounted and a frame has passed, so the enter transition runs too. */
export function usePresence(open: boolean, duration = 160): { mounted: boolean; state: 'open' | 'closed' } {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open) {
      const frame = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(frame);
    }
    const frame = requestAnimationFrame(() => setShown(false));
    const timer = window.setTimeout(() => setMounted(false), calm() ? 0 : duration + 20);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [open, duration]);
  return { mounted: mounted || open, state: open && shown ? 'open' : 'closed' };
}

/** Open state that is controlled when `open` is given and holds itself otherwise. */
export function useControlledOpen(
  open: boolean | undefined,
  defaultOpen: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
): [boolean, (next: boolean) => void] {
  const [inner, setInner] = useState(defaultOpen ?? false);
  const current = open ?? inner;
  const set = useCallback(
    (next: boolean) => {
      if (open === undefined) setInner(next);
      if (next !== current) onOpenChange?.(next);
    },
    [open, current, onOpenChange],
  );
  return [current, set];
}

const noop = () => () => {};

/** Returns a function that renders a node in a portal on `document.body`, or inline when `portal` is false. Renders nothing on the server. */
export function usePortal(portal = true): (node: ReactNode) => ReactNode {
  const body = useSyncExternalStore(
    noop,
    () => document.body,
    () => null,
  );
  return useCallback((node: ReactNode) => (portal ? (body ? createPortal(node, body) : null) : node), [portal, body]);
}
