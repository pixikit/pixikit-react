'use client';

import { useState } from 'react';
import { TileGrid, type TileItem } from '@/components/blocks/tile-grid';

const MENU = [
  { id: 'open', label: 'Open project' },
  { id: 'rename', label: 'Rename' },
  { id: 'archive', label: 'Archive', tone: 'danger' as const },
];

const PROJECTS: TileItem[] = [
  { id: 'atlas', title: 'Atlas Redesign', subtitle: 'Brand and web', description: 'A new look for the public site, with a lighter grid and calmer type.', initials: 'AR', tone: 'primary', badge: { label: 'Active', tone: 'success' }, fields: [{ label: 'Owner', value: 'Mara Lindqvist' }, { label: 'Due', value: '14 Feb' }], actions: MENU, footer: [{ id: 'open', label: 'Open' }, { id: 'share', label: 'Share' }] },
  { id: 'harbor', title: 'Harbor Billing', subtitle: 'Payments', description: 'Invoices, receipts and a clearer plan page for customers.', initials: 'HB', tone: 'info', badge: { label: 'In review', tone: 'warning' }, fields: [{ label: 'Owner', value: 'Teo Marchetti' }, { label: 'Due', value: '02 Mar' }], actions: MENU, footer: [{ id: 'open', label: 'Open' }, { id: 'share', label: 'Share' }] },
  { id: 'lumen', title: 'Lumen Mobile', subtitle: 'iOS and Android', description: 'The first release of the companion app, with offline notes.', initials: 'LM', tone: 'warning', badge: { label: 'Planning' }, fields: [{ label: 'Owner', value: 'Nika Aalto' }, { label: 'Due', value: '30 Apr' }], actions: MENU, footer: [{ id: 'open', label: 'Open' }, { id: 'share', label: 'Share' }] },
  { id: 'ember', title: 'Ember Docs', subtitle: 'Help centre', description: 'Guides and short videos for new teams.', initials: 'ED', tone: 'success', badge: { label: 'Active', tone: 'success' }, fields: [{ label: 'Owner', value: 'Sofia Brandt' }, { label: 'Due', value: '21 Jan' }], actions: MENU, footer: [{ id: 'open', label: 'Open' }, { id: 'share', label: 'Share' }] },
  { id: 'quartz', title: 'Quartz Reports', subtitle: 'Analytics', description: 'Weekly numbers sent to every team lead.', initials: 'QR', tone: 'danger', badge: { label: 'Blocked', tone: 'danger' }, fields: [{ label: 'Owner', value: 'Bram Castellanos' }, { label: 'Due', value: '09 Mar' }], actions: MENU, footer: [{ id: 'open', label: 'Open' }, { id: 'share', label: 'Share' }] },
  { id: 'meadow', title: 'Meadow Onboarding', subtitle: 'Growth', description: 'A short tour that helps new people reach their first result.', initials: 'MO', tone: 'neutral', badge: { label: 'Planning' }, fields: [{ label: 'Owner', value: 'Iris Vandenberg' }, { label: 'Due', value: '18 May' }], actions: MENU, footer: [{ id: 'open', label: 'Open' }, { id: 'share', label: 'Share' }] },
];

const PLANS: TileItem[] = [
  {
    id: 'bike',
    title: 'City bike',
    subtitle: 'Saved $620 of $900',
    media: <span className="grid size-16 place-items-center rounded-2xl bg-primary text-2xl font-semibold text-primary-foreground">B</span>,
    progress: { value: 69, label: '69% saved' },
  },
  {
    id: 'trip',
    title: 'Summer trip',
    subtitle: 'Saved $300 of $1,400',
    media: <span className="grid size-16 place-items-center rounded-full bg-foreground text-2xl font-semibold text-background">T</span>,
    progress: { value: 21, label: '21% saved' },
  },
];

const BUTTON =
  'h-9 cursor-pointer rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted';

export default function Demo() {
  const [items, setItems] = useState(PROJECTS);
  const [selected, setSelected] = useState<string[]>(['atlas', 'harbor', 'lumen']);

  const shuffle = () =>
    setItems((list) => {
      const next = [...list];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });

  return (
    <div className="flex w-full flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={BUTTON} onClick={shuffle}>
          Shuffle
        </button>
        <button type="button" className={BUTTON} onClick={() => setSelected([])} disabled={selected.length === 0}>
          Clear selection
        </button>
        <span aria-live="polite" className="text-sm text-muted-foreground">
          {selected.length} selected
        </span>
      </div>
      <TileGrid
        items={items}
        layout="vertical"
        minTileWidth={240}
        gap={16}
        surface="cards"
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        sortBy="none"
        ariaLabel="Projects"
        onSelect={() => {}}
        onAction={(id, action) => {
          if (action === 'archive') setItems((list) => list.filter((item) => item.id !== id));
        }}
      />
      <TileGrid items={PLANS} minTileWidth={200} surface="cards" ariaLabel="Plans" />
    </div>
  );
}
