'use client';

import { useEffect, useState } from 'react';
import { LoadScreens } from '@/components/pixikit/load-screens';

export default function Demo() {
  const [loading, setLoading] = useState(true);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (loading) return;
    const timer = window.setTimeout(() => setLoading(true), 120);
    return () => window.clearTimeout(timer);
  }, [loading, round]);

  return (
    <div className="h-[500px] w-full overflow-hidden rounded-xl border bg-background">
      <LoadScreens
        loading={loading}
        bgColor="#B19EEF"
        duration={1500}
        loadingText="Loading your experience."
        onLoadingComplete={() => window.setTimeout(() => { setLoading(false); setRound((n) => n + 1); }, 1800)}
        className="h-full"
      >
        <div className="grid h-full place-items-center text-center">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Content revealed</h2>
            <p className="mt-2 text-sm text-muted-foreground">This content was hidden behind the loading screen</p>
          </div>
        </div>
      </LoadScreens>
    </div>
  );
}
