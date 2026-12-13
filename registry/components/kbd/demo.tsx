'use client';

import { Kbd } from '@/components/pixikit/kbd';

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-md gap-6 p-8 text-sm text-foreground">
      <p className="m-0">
        Press <Kbd keys={['mod', 'K']} /> to search your workspace.
      </p>
      <p className="m-0">
        Hit <Kbd>Esc</Kbd> to close, or <Kbd keys={['shift', 'enter']} /> to save and continue.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Kbd keys={['mod', 'shift', 'P']} size="md" />
        <Kbd keys={['alt', 'up']} size="md" />
        <Kbd keys={['left', 'right']} size="md" />
        <Kbd size="md">Tab</Kbd>
      </div>
    </div>
  );
}
