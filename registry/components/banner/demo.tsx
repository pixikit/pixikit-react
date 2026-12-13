'use client';

import { useState } from 'react';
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

export default function Demo() {
  const [notice, setNotice] = useState(true);
  const [maintenance, setMaintenance] = useState(true);
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-4">
      <div className="relative h-80 overflow-auto rounded-xl border border-solid border-[var(--border)] bg-[var(--background)]">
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
      </div>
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
