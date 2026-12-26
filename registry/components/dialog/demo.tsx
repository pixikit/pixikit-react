'use client';

import { useState } from 'react';
import { Dialog } from '@/components/pixikit/dialog';

const BTN = 'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [removed, setRemoved] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 p-12">
      <Dialog
        trigger={removed ? 'Project deleted' : 'Delete project'}
        open={open}
        onOpenChange={setOpen}
        title="Delete Harbor Notes?"
        description="Its 14 boards and all comments will be removed for everyone on the team. This cannot be undone."
        size="sm"
        tone="danger"
        showClose
        closeOnBackdrop={false}
        sheetOnMobile
        icon={
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
            <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 8.5h6l.5-8.5" />
          </svg>
        }
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={`${BTN} border-border bg-background text-foreground`}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setRemoved(true);
                setOpen(false);
              }}
              className={`${BTN} border-transparent bg-[var(--destructive,oklch(0.58_0.2_27))] text-[color:var(--destructive-foreground,white)]`}
            >
              Delete project
            </button>
          </>
        }
      />
      <p className="m-0 text-xs text-muted-foreground" aria-live="polite">
        {removed ? 'Harbor Notes was deleted.' : 'Harbor Notes is active.'}
      </p>
    </div>
  );
}
