'use client';

import { useState } from 'react';
import { Sheet } from '@/components/pixikit/sheet';

const BTN = 'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]';
const FIELD = 'h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [warned, setWarned] = useState(false);
  const [saved, setSaved] = useState(false);

  const leave = () => {
    if (dirty && !warned) {
      setWarned(true);
      return false;
    }
    setDirty(false);
    setWarned(false);
    return true;
  };

  const save = () => {
    setSaved(true);
    setDirty(false);
    setWarned(false);
    setOpen(false);
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 p-12">
      <Sheet
        trigger="Edit profile"
        open={open}
        onOpenChange={setOpen}
        side="right"
        size="md"
        title="Edit profile"
        description="Changes show on your public page."
        backdrop
        closePlacement="inside"
        draggable
        onCloseRequest={leave}
        footer={
          <>
            {warned && <p className="m-0 mr-auto text-xs text-muted-foreground">Unsaved changes. Close again to discard.</p>}
            <button type="button" onClick={() => setOpen(false)} className={`${BTN} border-border bg-background text-foreground`}>
              Cancel
            </button>
            <button type="button" onClick={save} className={`${BTN} border-transparent bg-[var(--primary)] text-[color:var(--primary-foreground)]`}>
              Save changes
            </button>
          </>
        }
      >
        <form className="grid gap-4 pb-2" onSubmit={(event) => event.preventDefault()} onChange={() => setDirty(true)}>
          {[
            ['Full name', 'Mira Okafor'],
            ['Role', 'Design lead'],
            ['Team', 'Product design'],
            ['Location', 'Lisbon'],
          ].map(([label, value]) => (
            <label key={label} className="grid gap-1.5 text-xs font-medium text-muted-foreground">
              {label}
              <input defaultValue={value} className={FIELD} />
            </label>
          ))}
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
            Bio
            <textarea
              rows={4}
              defaultValue="I design calm tools for small teams and write about product craft."
              className="w-full resize-none rounded-md border border-border bg-background p-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
            <input type="checkbox" defaultChecked className="size-4 accent-[var(--primary)]" />
            Show my contact card
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
            <input type="checkbox" className="size-4 accent-[var(--primary)]" />
            Send me the weekly summary
          </label>
        </form>
      </Sheet>
      <Sheet
        trigger="Open a thread"
        side="right"
        size="sm"
        ariaLabel="Thread"
        header={
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">Thread</span>
            <span className="text-xs text-muted-foreground">3 messages</span>
          </div>
        }
      >
        <p className="m-0 text-sm text-muted-foreground">Any node can sit in the header; the sheet is still named for screen readers.</p>
      </Sheet>
      <p className="m-0 text-xs text-muted-foreground" aria-live="polite">
        {saved ? 'Profile saved.' : 'Profile not changed.'}
      </p>
    </div>
  );
}
