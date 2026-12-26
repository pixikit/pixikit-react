'use client';

import { useState } from 'react';
import { BlankSlate, type BlankSlateKind } from '@/components/blocks/blank-slate';

const KINDS: BlankSlateKind[] = ['empty', 'no-results', 'error', 'offline', 'done'];

const plus = (
  <svg viewBox="0 0 16 16" fill="none" width="16" height="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const doc = (
  <svg viewBox="0 0 16 16" fill="none" width="16" height="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 2.5h5l3 3v8H4zM9 2.5v3h3" />
  </svg>
);
const upload = (
  <svg viewBox="0 0 16 16" fill="none" width="16" height="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 10.5v-7M5 6l3-3 3 3M3 12.5h10" />
  </svg>
);

export default function Demo() {
  const [kind, setKind] = useState<BlankSlateKind>('empty');
  const [note, setNote] = useState('');

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6 text-foreground">
      <div role="group" aria-label="Kind" className="flex flex-wrap gap-1.5">
        {KINDS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={kind === item}
            onClick={() => setKind(item)}
            className="h-8 cursor-pointer rounded-full border border-border bg-background px-3 text-xs font-medium text-muted-foreground hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background"
          >
            {item}
          </button>
        ))}
      </div>
      <BlankSlate
        kind={kind}
        surface="dashed"
        size="md"
        action={{ label: kind === 'error' ? 'Try again' : 'Create a project', onClick: () => setNote('Primary action') }}
        secondaryAction={{ label: 'Import a project', onClick: () => setNote('Secondary action') }}
      />
      <BlankSlate kind="empty" size="sm" surface="dashed" illustration={false} description={null} title="No files yet" />
      <BlankSlate
        kind="empty"
        title="Start your first project"
        description="Pick a starting point, or begin with a blank page."
        surface="card"
        size="sm"
        suggestionsLayout="grid"
        suggestions={[
          { id: 'blank', title: 'Blank page', description: 'Start from nothing', icon: plus, onSelect: () => setNote('Blank page') },
          { id: 'notes', title: 'Meeting notes', description: 'A simple outline', icon: doc, onSelect: () => setNote('Meeting notes') },
          { id: 'import', title: 'Import files', description: 'Bring your own', icon: upload, onSelect: () => setNote('Import files') },
        ]}
      />
      <p role="status" className="m-0 min-h-5 text-center text-sm text-muted-foreground">
        {note && `Chosen: ${note}`}
      </p>
    </div>
  );
}
