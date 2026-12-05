'use client';

import { useState } from 'react';
import { VerdictDialog } from '@/components/blocks/verdict-dialog';

const wait = () => new Promise<void>((resolve) => window.setTimeout(resolve, 1000));

const BUTTON =
  'h-9 cursor-pointer rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [publish, setPublish] = useState(false);
  const ask = (next: boolean) => () => {
    setPublish(next);
    setOpen(true);
  };
  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-xl border border-border bg-background">
      <div className="flex flex-wrap items-start gap-3 p-6">
        <button type="button" className={BUTTON} onClick={ask(false)}>
          Delete workspace
        </button>
        <button type="button" className={BUTTON} onClick={ask(true)}>
          Publish release
        </button>
        <VerdictDialog
          open={open}
          onOpenChange={setOpen}
          tone={publish ? 'success' : 'danger'}
          title={publish ? 'Publish version 2.4?' : 'Delete this workspace?'}
          description={
            publish
              ? 'Your team will see it in the changelog right away.'
              : 'Everything in Harbor Notes will be removed for the whole team.'
          }
          confirmLabel={publish ? 'Publish' : 'Delete workspace'}
          cancelLabel={publish ? 'Not yet' : 'Keep it'}
          layout="centered"
          actions="end"
          countdown={publish ? 0 : 3}
          portal={false}
          onConfirm={wait}
        >
          {!publish && (
            <ul className="m-0 grid list-none gap-1.5 rounded-lg bg-muted p-3 text-sm text-foreground">
              <li>12 projects</li>
              <li>248 notes</li>
              <li>9 members lose access</li>
            </ul>
          )}
        </VerdictDialog>
      </div>
    </div>
  );
}
