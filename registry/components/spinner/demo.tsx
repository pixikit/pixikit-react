'use client';

import { Button } from '@/components/pixikit/button';
import { Spinner } from '@/components/pixikit/spinner';

const SIZES = ['xs', 'sm', 'md', 'lg'] as const;

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-md gap-6 p-8">
      <div className="flex items-center gap-6">
        {SIZES.map((size) => (
          <Spinner key={size} size={size} />
        ))}
      </div>
      <p className="m-0 text-sm text-foreground">
        Saving your changes <Spinner size="sm" label="Saving" />
      </p>
      <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
        <Spinner size="sm" label="Syncing" />
        Syncing with Harbor Labs
      </div>
      <div>
        <Button disabled>
          <Spinner size="sm" label="Publishing" />
          Publishing
        </Button>
      </div>
    </div>
  );
}
