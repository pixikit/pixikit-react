'use client';

import { useState } from 'react';
import { SignalAlert } from '@/components/blocks/signal-alert';

export default function Demo() {
  const [open, setOpen] = useState(true);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3 text-foreground">
      <SignalAlert tone="neutral" title="Notes are shared" variant="soft" icon>
        Everyone in the workspace can read this page.
      </SignalAlert>
      <SignalAlert tone="success" title="Backup finished" variant="soft" icon link={{ label: 'View log', href: '#log' }}>
        Four files were copied to the archive.
      </SignalAlert>
      <SignalAlert tone="info" title="A new version is ready" variant="outline" icon link={{ label: 'What changed', href: '#changes' }}>
        Reload the page to use it.
      </SignalAlert>
      <SignalAlert tone="warning" title="Storage is almost full" variant="accent" icon>
        Nine of ten gigabytes are used.
      </SignalAlert>
      <SignalAlert
        tone="danger"
        title="The form could not be saved"
        variant="soft"
        icon
        items={['The title is empty.', 'The date is in the past.', 'Choose at least one owner.']}
        actions={[
          { label: 'Fix fields', kind: 'primary', onClick: () => {} },
          { label: 'Discard changes', kind: 'quiet', onClick: () => {} },
        ]}
      />
      <SignalAlert tone="info" title="Weekly summary is on" variant="soft" icon dismissible open={open} onDismiss={() => setOpen(false)}>
        We send it every Monday morning.
      </SignalAlert>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-9 w-fit cursor-pointer rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted"
        >
          Show again
        </button>
      )}
    </div>
  );
}
