'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Banner } from '@/components/pixikit/banner';

const INFO = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8v.01" />
  </svg>
);

const WARN = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 4 3 19.5h18L12 4Z" />
    <path d="M12 10v4.5M12 17.5v.01" />
  </svg>
);

const LINK =
  'cursor-pointer rounded-sm bg-transparent p-0 font-[inherit] font-medium text-current underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]';

/** A scrolling frame with its own thin scrollbar, drawn below the pinned banners. */
function Frame({ children }: { children: ReactNode }) {
  const view = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; top: number } | null>(null);
  const [bar, setBar] = useState({ top: 0, size: 0, travel: 0 });

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const measure = () => {
      let pinned = 0;
      el.querySelectorAll('[data-slot="banner"]').forEach((b) => (pinned += b.getBoundingClientRect().height));
      const track = el.clientHeight - pinned - 8;
      const range = el.scrollHeight - el.clientHeight;
      const size = range > 0 ? Math.max(24, (track * el.clientHeight) / el.scrollHeight) : 0;
      const travel = Math.max(0, track - size);
      setBar({ top: pinned + 4 + (range > 0 ? (travel * el.scrollTop) / range : 0), size, travel });
    };
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    for (const child of el.children) watcher.observe(child);
    el.addEventListener('scroll', measure, { passive: true });
    measure();
    return () => {
      watcher.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, [children]);

  const onDrag = (event: PointerEvent<HTMLDivElement>) => {
    const el = view.current;
    if (!el || !drag.current || !bar.travel) return;
    el.scrollTop = drag.current.top + ((event.clientY - drag.current.y) * (el.scrollHeight - el.clientHeight)) / bar.travel;
  };

  return (
    <div className="relative h-80 overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--background)]">
      <div ref={view} className="h-full overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      {bar.size > 0 && (
        <div
          aria-hidden="true"
          className="absolute right-1 z-50 w-1.5 cursor-default touch-none rounded-full bg-[color-mix(in_oklab,var(--foreground)_22%,transparent)] transition-[background-color] duration-150 hover:bg-[color-mix(in_oklab,var(--foreground)_40%,transparent)] active:bg-[color-mix(in_oklab,var(--foreground)_40%,transparent)] motion-reduce:transition-none"
          style={{ top: bar.top, height: bar.size }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { y: event.clientY, top: view.current?.scrollTop ?? 0 };
          }}
          onPointerMove={onDrag}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
      )}
    </div>
  );
}

export default function Demo() {
  const [notice, setNotice] = useState(true);
  const [maintenance, setMaintenance] = useState(true);
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-4">
      <Frame>
        {maintenance && (
          <Banner tone="warning" icon={WARN} onDismiss={() => setMaintenance(false)}>
            Maintenance on Saturday, 02:00 to 03:00 UTC.
          </Banner>
        )}
        {notice && (
          <Banner
            tone="info"
            icon={INFO}
            action={
              <button type="button" className={LINK}>
                Read the notes
              </button>
            }
            onDismiss={() => setNotice(false)}
          >
            Larkfield 2.0 is here.
          </Banner>
        )}
        <div className="grid gap-3 p-4 text-sm text-[color:var(--muted-foreground)]">
          {Array.from({ length: 12 }, (_, i) => (
            <p key={i} className="m-0">
              Scroll this frame: the banners stay pinned and stack under each other.
            </p>
          ))}
        </div>
      </Frame>
      {!(notice && maintenance) && (
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center justify-center justify-self-start rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3.5 text-sm font-medium text-[color:var(--foreground)] outline-none hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          onClick={() => {
            setNotice(true);
            setMaintenance(true);
          }}
        >
          Show banners again
        </button>
      )}
    </div>
  );
}
