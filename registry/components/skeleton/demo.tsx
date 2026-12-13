'use client';

import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/pixikit/skeleton';

export default function Demo() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => setLoaded((value) => !value), 3200);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="mx-auto grid w-full max-w-md gap-6 p-8">
      <div className="flex items-center gap-3">
        {loaded ? (
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--muted)] text-sm font-medium text-[color:var(--foreground)]">MH</div>
        ) : (
          <Skeleton shape="circle" />
        )}
        <div className="grid min-w-0 flex-1 gap-2">
          {loaded ? (
            <>
              <div className="h-3 text-sm font-medium leading-3 text-[color:var(--foreground)]">Mira Halvorsen</div>
              <div className="h-3 text-xs leading-3 text-[color:var(--muted-foreground)]">Product designer</div>
            </>
          ) : (
            <>
              <Skeleton className="h-3 w-2/5" />
              <Skeleton className="h-3 w-1/4" />
            </>
          )}
        </div>
      </div>
      {loaded ? (
        <div className="grid h-40 place-items-center rounded-xl bg-[var(--muted)] text-sm text-[color:var(--muted-foreground)]">Cover image</div>
      ) : (
        <Skeleton shape="block" height={160} />
      )}
      {loaded ? (
        <p className="m-0 line-clamp-4 h-20 text-sm leading-5 text-[color:var(--muted-foreground)]">
          The Larkfield studio moved into its new space in March and has been hosting open evenings for local makers ever since.
        </p>
      ) : (
        <div className="h-20">
          <Skeleton lines={4} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Skeleton animation="pulse" width={96} height={32} shape="block" />
        <Skeleton animation="none" width={96} height={32} shape="block" />
      </div>
    </div>
  );
}
