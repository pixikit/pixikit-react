'use client';

import { useState, type ReactNode } from 'react';
import { GlideTabs, type GlideTab } from '@/components/blocks/glide-tabs';

const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {paths}
  </svg>
);

const ICONS = {
  overview: icon(
    <>
      <rect x="3" y="3" width="8" height="10" rx="2" />
      <rect x="13" y="3" width="8" height="6" rx="2" />
      <rect x="13" y="11" width="8" height="10" rx="2" />
      <rect x="3" y="15" width="8" height="6" rx="2" />
    </>,
  ),
  activity: icon(<path d="M3 12h4l2.5-7 5 14L17 12h4" />),
  members: icon(
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
      <path d="M16 4.7a3.5 3.5 0 0 1 0 6.6M18 14.8c2 .6 3.2 2.3 3.5 5.2" />
    </>,
  ),
  files: icon(
    <>
      <path d="M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M14 3v5h5" />
    </>,
  ),
  settings: icon(
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>,
  ),
  archive: icon(
    <>
      <rect x="3" y="4" width="18" height="5" rx="1.5" />
      <path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4" />
    </>,
  ),
  compose: icon(<path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19l-4 1ZM14 7l3 3" />),
  calendar: icon(
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>,
  ),
  analytics: icon(<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />),
};

const NOTES: Record<string, { title: string; lines: string[] }> = {
  overview: {
    title: 'FoPost, spring release',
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
    { id: 'overview', label: 'Overview', icon: ICONS.overview },
    { id: 'activity', label: 'Activity', icon: ICONS.activity, count: unread },
    { id: 'members', label: 'Members', icon: ICONS.members, count: 3 },
    { id: 'files', label: 'Files', icon: ICONS.files },
    { id: 'settings', label: 'Settings', icon: ICONS.settings },
    { id: 'archive', label: 'Archive', icon: ICONS.archive, disabled: true },
  ];
  const links: GlideTab[] = [
    { id: 'compose', label: 'Compose', icon: ICONS.compose, href: '#compose' },
    { id: 'calendar', label: 'Calendar', icon: ICONS.calendar, href: '#calendar' },
    { id: 'analytics', label: 'Analytics', icon: ICONS.analytics, href: '#analytics' },
  ];
  return (
    <div className="mx-auto grid w-full max-w-xl gap-10 p-8">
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
      <GlideTabs tabs={links} defaultValue="compose" variant="pill" size="sm" ariaLabel="FoPost pages" />
    </div>
  );
}
