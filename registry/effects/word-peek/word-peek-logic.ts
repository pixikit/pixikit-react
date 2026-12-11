'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';

export type HoverTarget = {
  /** The words in `content` that open the preview; every occurrence counts. */
  text: string;
  /** The picture shown in the preview. */
  image: string;
  /** Alt text of the picture. */
  alt?: string;
  /** Opens in a new tab on click, unless onTargetClick is set. */
  linkUrl?: string;
};

export type Segment = { text: string; target?: number };

export type PeekOptions = {
  targets: HoverTarget[];
  imagePosition: 'above' | 'below' | 'left' | 'right';
  maxRotation: number;
  maxOffset: number;
  imageWidth: number;
  imageHeight: number;
  onTargetClick?: (target: HoverTarget, index: number) => void;
};

/** Splits the text at every occurrence of a target's words; the longest words win. */
export function splitContent(content: string, targets: HoverTarget[]): Segment[] {
  const order = targets
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => t.text)
    .sort((a, b) => b.t.text.length - a.t.text.length);
  const segments: Segment[] = [];
  let rest = content;
  while (rest) {
    let hit: { at: number; i: number; len: number } | null = null;
    for (const { t, i } of order) {
      const at = rest.indexOf(t.text);
      if (at >= 0 && (!hit || at < hit.at)) hit = { at, i, len: t.text.length };
    }
    if (!hit) {
      segments.push({ text: rest });
      break;
    }
    if (hit.at > 0) segments.push({ text: rest.slice(0, hit.at) });
    segments.push({ text: rest.slice(hit.at, hit.at + hit.len), target: hit.i });
    rest = rest.slice(hit.at + hit.len);
  }
  return segments;
}

const QUERY = '(prefers-reduced-motion: reduce)';
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const usePrefersStill = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );

const GAP = 12;

/** Which target is previewed, where the card sits, and the tilt that follows the pointer. */
export function usePeek(o: PeekOptions) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const opts = useRef(o);
  const touched = useRef(false);
  const armed = useRef(false);
  const still = usePrefersStill();
  const [peek, setPeek] = useState({ index: 0, x: 0, y: 0, open: false, slide: false });

  useEffect(() => {
    opts.current = o;
  });

  const place = useCallback((index: number, el: HTMLElement, clientX: number, clientY: number | null) => {
    const root = rootRef.current;
    if (!root) return;
    const o2 = opts.current;
    const base = root.getBoundingClientRect();
    const rects = Array.from(el.getClientRects());
    const rect =
      (clientY !== null && rects.find((r) => clientY >= r.top - 4 && clientY <= r.bottom + 4)) ||
      rects[0] ||
      el.getBoundingClientRect();
    let x: number;
    let y: number;
    if (o2.imagePosition === 'left') {
      x = rect.left - base.left - GAP;
      y = rect.top - base.top + rect.height / 2;
    } else if (o2.imagePosition === 'right') {
      x = rect.right - base.left + GAP;
      y = rect.top - base.top + rect.height / 2;
    } else {
      x = rect.left - base.left + rect.width / 2;
      // Clear the whole text block, so the card never covers another line.
      const cs = getComputedStyle(root);
      y =
        o2.imagePosition === 'above'
          ? parseFloat(cs.paddingTop) - GAP
          : base.height - parseFloat(cs.paddingBottom) + GAP;
      const half = o2.imageWidth / 2;
      if (base.width > o2.imageWidth) x = Math.min(Math.max(x, half), base.width - half);
    }
    const tilt = tiltRef.current;
    if (tilt) {
      const across = (clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const down = clientY === null ? 0 : (clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      const sideways = o2.imagePosition === 'left' || o2.imagePosition === 'right';
      const nudge = still ? 0 : (sideways ? down : across) * 2 * o2.maxOffset;
      const turn = still ? 0 : across * 2 * o2.maxRotation;
      tilt.style.transform = `translate(${sideways ? 0 : nudge}px, ${sideways ? nudge : 0}px) rotate(${turn}deg)`;
    }
    setPeek((p) => (p.open && p.index === index && Math.abs(p.x - x) < 0.5 && Math.abs(p.y - y) < 0.5 ? p : { index, x, y, open: true, slide: p.open }));
  }, [still]);

  const close = useCallback(() => setPeek((p) => (p.open ? { ...p, open: false, slide: false } : p)), []);

  useEffect(() => {
    if (!peek.open) return;
    const away = (e: Event) => {
      const root = rootRef.current;
      if (root && e.target instanceof Node && !root.contains(e.target)) close();
    };
    const esc = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [peek.open, close]);

  const handlers = (index: number) => ({
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      touched.current = e.pointerType === 'touch';
      if (e.pointerType !== 'touch') place(index, e.currentTarget, e.clientX, e.clientY);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'touch') place(index, e.currentTarget, e.clientX, e.clientY);
    },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'touch') close();
    },
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      touched.current = e.pointerType === 'touch';
      if (e.pointerType !== 'touch') return;
      armed.current = peek.open && peek.index === index;
      place(index, e.currentTarget, e.clientX, e.clientY);
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.matches(':focus-visible')) return;
      const r = e.currentTarget.getBoundingClientRect();
      place(index, e.currentTarget, r.left + r.width / 2, null);
    },
    onBlur: () => close(),
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      touched.current = false;
      if (e.key === 'Enter' || e.key === ' ') {
        const t = opts.current.targets[index];
        if (opts.current.onTargetClick && t) {
          e.preventDefault();
          opts.current.onTargetClick(t, index);
        }
      }
    },
    onClick: (e: MouseEvent<HTMLElement>) => {
      const t = opts.current.targets[index];
      if (!t) return;
      if (touched.current && !armed.current) {
        e.preventDefault();
        return;
      }
      if (opts.current.onTargetClick) {
        e.preventDefault();
        opts.current.onTargetClick(t, index);
      }
    },
  });

  return { rootRef, tiltRef, peek, still, handlers };
}
