'use client';

import { useState } from 'react';
import { GlideTabs, type GlideTab } from '@/components/blocks/glide-tabs';

const NOTES: Record<string, { title: string; lines: string[] }> = {
  overview: {
    title: 'Harbor Notes, spring release',
    lines: ['Three workstreams are on track.', 'The next review is on Thursday.'],
  },
  activity: {
    title: 'Recent activity',
    lines: ['Mira Okafor moved Onboarding copy to review.', 'Jonas Field closed two tasks in Billing.'],
  },
  members: {
    title: 'Members',
    lines: ['Mira Okafor, design lead.', 'Jonas Field, engineering.', 'Petra Lind, support.'],
  },
  files: { title: 'Files', lines: ['Roadmap draft.', 'Interview notes.', 'Launch checklist.'] },
  settings: { title: 'Settings', lines: ['Visible to the whole workspace.', 'Weekly summary is on.'] },
};

export default function Demo() {
  const [unread, setUnread] = useState(4);
  const tabs: GlideTab[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'activity', label: 'Activity', count: unread },
    { id: 'members', label: 'Members', count: 3 },
    { id: 'files', label: 'Files' },
    { id: 'settings', label: 'Settings' },
    { id: 'archive', label: 'Archive', disabled: true },
  ];
  return (
    <div className="mx-auto w-full max-w-xl p-8">
      <GlideTabs
        tabs={tabs}
        defaultValue="overview"
        variant="underline"
        size="md"
        duration={320}
        easing="smooth"
        ariaLabel="Project sections"
        renderPanel={(id) => (
          <div className="grid gap-2 text-sm">
            <p className="font-medium text-foreground">{NOTES[id]?.title}</p>
            {NOTES[id]?.lines.map((line) => (
              <p key={line} className="text-muted-foreground">
                {line}
              </p>
            ))}
            {id === 'activity' && (
              <button
                type="button"
                onClick={() => setUnread((n) => n + 1)}
                className="mt-2 h-8 w-fit cursor-pointer rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground"
              >
                Add an update
              </button>
            )}
          </div>
        )}
      />
    </div>
  );
}
