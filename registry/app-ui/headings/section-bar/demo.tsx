'use client';

import { useState } from 'react';
import { SectionBar } from '@/components/blocks/section-bar';

const PEOPLE = [
  { name: 'Mira Okafor', role: 'Admin', state: 'active' },
  { name: 'Jonas Field', role: 'Member', state: 'active' },
  { name: 'Petra Lind', role: 'Member', state: 'active' },
  { name: 'Tomas Ruiz', role: 'Admin', state: 'active' },
  { name: 'Aiko Tanabe', role: 'Member', state: 'invited' },
  { name: 'Lena Brandt', role: 'Member', state: 'invited' },
];

const BUTTON =
  'inline-flex h-8 cursor-pointer items-center rounded-md border-0 bg-foreground px-3 text-sm font-medium text-background hover:opacity-90';

export default function Demo() {
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');

  const inTab = PEOPLE.filter((p) => (tab === 'admins' ? p.role === 'Admin' : tab === 'invited' ? p.state === 'invited' : true));
  const shown = inTab.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="w-full max-w-3xl resize-x overflow-auto rounded-xl border border-border bg-background p-5 text-foreground">
      <SectionBar
        title="Members"
        description="People who can open this workspace."
        count={inTab.length}
        badge="Team plan"
        tabs={[
          { id: 'all', label: 'All', count: PEOPLE.length },
          { id: 'admins', label: 'Admins', count: PEOPLE.filter((p) => p.role === 'Admin').length },
          { id: 'invited', label: 'Invited', count: PEOPLE.filter((p) => p.state === 'invited').length },
        ]}
        tab={tab}
        onTabChange={setTab}
        tabsPlacement="below"
        search
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search members"
        divider
        surface="plain"
        level={2}
        actions={
          <button type="button" className={BUTTON}>
            Invite
          </button>
        }
      />
      <ul className="m-0 mt-2 list-none p-0">
        {shown.map((p) => (
          <li key={p.name} className="flex items-center justify-between border-b border-border py-3 text-sm last:border-b-0">
            <span className="font-medium">{p.name}</span>
            <span className="text-muted-foreground">{p.state === 'invited' ? 'Invited' : p.role}</span>
          </li>
        ))}
        {shown.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">No one matches.</li>}
      </ul>
    </div>
  );
}
