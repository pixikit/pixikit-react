'use client';

import { useState, type ReactNode } from 'react';
import { RailShell, type RailGroup, type RailNavItem } from '@/components/blocks/rail-shell';
import { flatten, matchCurrent } from '@/lib/pixikit/nav-tree';

const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {paths}
  </svg>
);

const NAV: RailNavItem[] = [
  { id: 'overview', label: 'Overview', href: '/overview', exact: true, icon: icon(<path d="M3.5 9L10 3.5 16.5 9v7a.5.5 0 01-.5.5h-3.5v-4.5h-5v4.5H4a.5.5 0 01-.5-.5V9z" />) },
  {
    id: 'mail',
    label: 'Mail',
    icon: icon(<path d="M3 11.5l2-6A1.5 1.5 0 016.4 4.5h7.2A1.5 1.5 0 0115 5.5l2 6V15a1 1 0 01-1 1H4a1 1 0 01-1-1v-3.5zM3 11.5h4l1 2h4l1-2h4" />),
    children: [
      { id: 'inbox', label: 'Inbox', href: '/mail/inbox', count: 12, icon: icon(<path d="M3 11.5l2-6A1.5 1.5 0 016.4 4.5h7.2A1.5 1.5 0 0115 5.5l2 6V15a1 1 0 01-1 1H4a1 1 0 01-1-1v-3.5zM3 11.5h4l1 2h4l1-2h4" />) },
      { id: 'sent', label: 'Sent', href: '/mail/sent', icon: icon(<path d="M17 3L8.5 11.5M17 3l-5.5 14-3-5.5L3 8.5 17 3z" />) },
      { id: 'drafts', label: 'Drafts', href: '/mail/drafts', count: 3, icon: icon(<path d="M4 16h3l8-8-3-3-8 8v3zM11 6l3 3" />) },
      { id: 'templates', label: 'Templates', href: '/mail/templates', icon: icon(<path d="M4 4.5h12v4H4zM4 11.5h5V16H4zM12 11.5h4V16h-4z" />) },
    ],
  },
  {
    id: 'projects',
    label: 'Projects',
    icon: icon(<path d="M3 6.5A1.5 1.5 0 014.5 5H8l1.5 1.8h6A1.5 1.5 0 0117 8.3v6.2a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 013 14.5v-8z" />),
    children: [
      { id: 'active', label: 'Active', href: '/projects/active', count: 4 },
      { id: 'roadmap', label: 'Roadmap', href: '/projects/roadmap', badge: 'dot' },
      { id: 'archived', label: 'Archived', href: '/projects/archived' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: icon(<path d="M4 16V9M10 16V4M16 16v-5" />),
    children: [
      { id: 'weekly', label: 'Weekly', href: '/reports/weekly' },
      { id: 'cycle', label: 'Cycle time', href: '/reports/cycle' },
      { id: 'retention', label: 'Retention', href: '/reports/retention' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: icon(<path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM10 2.8v2M10 15.2v2M17.2 10h-2M4.8 10h-2M15.1 4.9l-1.4 1.4M6.3 13.7l-1.4 1.4M15.1 15.1l-1.4-1.4M6.3 6.3L4.9 4.9" />),
    children: [
      { id: 'general', label: 'General', href: '/settings/general' },
      { id: 'members', label: 'Members', href: '/settings/members', count: 2 },
      { id: 'billing', label: 'Billing', href: '/settings/billing' },
    ],
  },
];

const TEAMS: RailGroup[] = [
  {
    title: 'Teams',
    items: [
      { id: 'team-design', label: 'Design', href: '/teams/design', initial: 'D' },
      { id: 'team-platform', label: 'Platform', href: '/teams/platform', initial: 'P' },
    ],
  },
];

const PAGES: Record<string, { title: string; text: string; rows: [string, string][] }> = {
  overview: {
    title: 'Overview',
    text: 'Where the workspace stands this week.',
    rows: [['Open tasks', '38'], ['Due today', '6'], ['Shipped this month', '14']],
  },
  inbox: {
    title: 'Inbox',
    text: 'Twelve updates are waiting for you.',
    rows: [['Mira Okafor mentioned you', '2 min ago'], ['Review requested on Billing portal', '1 h ago'], ['Weekly summary is ready', 'Yesterday']],
  },
  sent: { title: 'Sent', text: 'Messages you sent.', rows: [['Launch checklist', 'Today'], ['Notes from the critique', 'Mon']] },
  drafts: { title: 'Drafts', text: 'Three drafts are not sent yet.', rows: [['Release notes', 'Edited 1 h ago'], ['Welcome message', 'Edited Tue'], ['Reply to Tomas', 'Edited Mon']] },
  templates: { title: 'Templates', text: 'Messages you reuse.', rows: [['Weekly summary', '14 uses'], ['Welcome message', '9 uses']] },
  active: { title: 'Active projects', text: 'Everything that is in progress.', rows: [['Onboarding rewrite', 'On track'], ['Billing portal', 'At risk'], ['Mobile polish', 'On track'], ['Search index', 'On track']] },
  roadmap: { title: 'Roadmap', text: 'What comes next, by quarter.', rows: [['Q1', 'Billing portal'], ['Q2', 'Mobile polish'], ['Q3', 'Search index']] },
  archived: { title: 'Archived projects', text: 'Finished work.', rows: [['Brand refresh', 'Done in March'], ['Icon set', 'Done in May']] },
  weekly: { title: 'Weekly report', text: 'Numbers the team looks at.', rows: [['Cycle time', '3.2 days'], ['Review time', '5.4 h'], ['Reopened tasks', '2']] },
  cycle: { title: 'Cycle time', text: 'From start to done.', rows: [['This week', '3.2 days'], ['Last week', '3.9 days']] },
  retention: { title: 'Retention', text: 'Who comes back.', rows: [['Week 1', '71%'], ['Week 4', '58%']] },
  general: { title: 'General', text: 'Workspace preferences.', rows: [['Workspace name', 'Larkspur'], ['Weekly summary', 'On'], ['Default view', 'Board']] },
  members: { title: 'Members', text: 'Two invitations are pending.', rows: [['Mira Okafor', 'Owner'], ['Tomas Lind', 'Editor'], ['Aiko Sato', 'Viewer']] },
  billing: { title: 'Billing', text: 'Plan and invoices.', rows: [['Plan', 'Team'], ['Seats', '8'], ['Next invoice', 'First of the month']] },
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

const HREF = Object.fromEntries([...flatten(NAV), ...TEAMS.flatMap((group) => group.items)].map((item) => [item.id, item.href ?? item.id]));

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
  const [path, setPath] = useState('/mail/inbox/thread-4821');
  const [searches, setSearches] = useState(0);
  const page = PAGES[matchCurrent([...NAV, ...TEAMS.flatMap((group) => group.items)], path) ?? 'overview'] ?? PAGES.overview!;
  return (
    <RailShell
      nav={NAV}
      groups={TEAMS}
      current={path}
      onNavigate={(id) => setPath(HREF[id] ?? id)}
      defaultExpanded={['mail']}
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
      userPlace="header"
      tone="plain"
      contentWidth="contained"
      contentPadding="default"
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
