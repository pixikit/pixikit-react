'use client';

import { useState, type ReactNode } from 'react';
import { RailShell, type RailGroup, type RailNavItem } from '@/components/blocks/rail-shell';

const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {paths}
  </svg>
);

const NAV: RailNavItem[] = [
  { id: 'overview', label: 'Overview', href: '#overview', icon: icon(<path d="M3.5 9L10 3.5 16.5 9v7a.5.5 0 01-.5.5h-3.5v-4.5h-5v4.5H4a.5.5 0 01-.5-.5V9z" />) },
  { id: 'projects', label: 'Projects', href: '#projects', icon: icon(<path d="M3 6.5A1.5 1.5 0 014.5 5H8l1.5 1.8h6A1.5 1.5 0 0117 8.3v6.2a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 013 14.5v-8z" />) },
  { id: 'inbox', label: 'Inbox', href: '#inbox', count: 4, icon: icon(<path d="M3 11.5l2-6A1.5 1.5 0 016.4 4.5h7.2A1.5 1.5 0 0115 5.5l2 6V15a1 1 0 01-1 1H4a1 1 0 01-1-1v-3.5zM3 11.5h4l1 2h4l1-2h4" />) },
  { id: 'calendar', label: 'Calendar', href: '#calendar', icon: icon(<path d="M4.5 5h11A1.5 1.5 0 0117 6.5v9a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 013 15.5v-9A1.5 1.5 0 014.5 5zM3 8.5h14M7 3v3M13 3v3" />) },
  { id: 'reports', label: 'Reports', href: '#reports', icon: icon(<path d="M4 16V9M10 16V4M16 16v-5" />) },
  { id: 'settings', label: 'Settings', href: '#settings', icon: icon(<path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM10 2.8v2M10 15.2v2M17.2 10h-2M4.8 10h-2M15.1 4.9l-1.4 1.4M6.3 13.7l-1.4 1.4M15.1 15.1l-1.4-1.4M6.3 6.3L4.9 4.9" />) },
];

const TEAMS: RailGroup[] = [
  {
    title: 'Teams',
    items: [
      { id: 'team-design', label: 'Design', href: '#design', initial: 'D' },
      { id: 'team-platform', label: 'Platform', href: '#platform', initial: 'P' },
    ],
  },
];

const PAGES: Record<string, { title: string; text: string; rows: [string, string][] }> = {
  overview: {
    title: 'Overview',
    text: 'Where the workspace stands this week.',
    rows: [['Open tasks', '38'], ['Due today', '6'], ['Shipped this month', '14']],
  },
  projects: {
    title: 'Projects',
    text: 'Everything that is in progress.',
    rows: [['Onboarding rewrite', 'On track'], ['Billing portal', 'At risk'], ['Mobile polish', 'On track']],
  },
  inbox: {
    title: 'Inbox',
    text: 'Four updates are waiting for you.',
    rows: [['Mira Okafor mentioned you', '2 min ago'], ['Review requested on Billing portal', '1 h ago'], ['Weekly summary is ready', 'Yesterday']],
  },
  calendar: {
    title: 'Calendar',
    text: 'The next few days.',
    rows: [['Design critique', 'Tue 10:00'], ['Sprint planning', 'Wed 09:30'], ['Release check', 'Fri 15:00']],
  },
  reports: {
    title: 'Reports',
    text: 'Numbers the team looks at.',
    rows: [['Cycle time', '3.2 days'], ['Review time', '5.4 h'], ['Reopened tasks', '2']],
  },
  settings: {
    title: 'Settings',
    text: 'Workspace preferences.',
    rows: [['Workspace name', 'Larkspur'], ['Weekly summary', 'On'], ['Default view', 'Board']],
  },
  'team-design': {
    title: 'Design team',
    text: 'Five people, three active projects.',
    rows: [['Brand refresh', 'In review'], ['Icon set', 'Drafting'], ['Empty states', 'Planned']],
  },
  'team-platform': {
    title: 'Platform team',
    text: 'Six people, two active projects.',
    rows: [['Billing portal', 'At risk'], ['Search index', 'On track']],
  },
};

const bell = (
  <button
    type="button"
    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-transparent text-muted-foreground transition-colors hover:text-foreground"
  >
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 8a5 5 0 0110 0c0 4 1.5 5.5 1.5 5.5h-13S5 12 5 8zM8.5 16.5a1.6 1.6 0 003 0" />
    </svg>
    <span className="sr-only">Notifications</span>
  </button>
);

export default function Demo() {
  const [current, setCurrent] = useState('overview');
  const [searches, setSearches] = useState(0);
  const page = PAGES[current] ?? PAGES.overview!;
  return (
    <RailShell
      nav={NAV}
      groups={TEAMS}
      current={current}
      onNavigate={setCurrent}
      brand={
        <>
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-foreground text-xs font-bold text-background">L</span>
          <span>Larkspur</span>
        </>
      }
      user={{ name: 'Mira Okafor', detail: 'Design lead' }}
      userMenu={[
        { id: 'profile', label: 'Your profile' },
        { id: 'billing', label: 'Billing' },
        { type: 'separator' },
        { id: 'out', label: 'Sign out', tone: 'danger' },
      ]}
      search
      onSearch={() => setSearches((n) => n + 1)}
      actions={bell}
      contained
      height={640}
      defaultCollapsed={false}
      header={false}
      tone="plain"
      contentWidth="contained"
      breakpoint={720}
    >
      <div className="grid gap-6">
        <div>
          <h1 className="m-0 text-xl font-semibold text-foreground">{page.title}</h1>
          <p className="m-0 mt-1 text-muted-foreground">{page.text}</p>
        </div>
        <ul className="m-0 grid list-none gap-2 p-0">
          {page.rows.map(([name, value]) => (
            <li key={name} className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
              <span className="font-medium text-foreground">{name}</span>
              <span className="text-muted-foreground">{value}</span>
            </li>
          ))}
        </ul>
        {searches > 0 && <p className="m-0 text-xs text-muted-foreground">Search was opened {searches} time{searches === 1 ? '' : 's'}.</p>}
      </div>
    </RailShell>
  );
}
