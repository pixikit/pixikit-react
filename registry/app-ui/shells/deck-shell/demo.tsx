'use client';

import { useState } from 'react';
import { DeckShell, type DeckNavItem } from '@/components/blocks/deck-shell';

const NAV: DeckNavItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: '#dashboard' },
  { id: 'orders', label: 'Orders', href: '#orders', count: 12 },
  { id: 'customers', label: 'Customers', href: '#customers' },
  { id: 'catalog', label: 'Catalog', href: '#catalog' },
  { id: 'reports', label: 'Reports', href: '#reports' },
];

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'returned', label: 'Returned' },
];

const NAMES = ['Petra Lind', 'Jonas Field', 'Ines Barros', 'Tomas Reyes', 'Lena Sorokin', 'Amir Haddad'];
const STATES = ['Open', 'Shipped', 'Returned'];

const ROWS = Array.from({ length: 24 }, (_, i) => ({
  id: `#${3100 + i}`,
  who: NAMES[i % NAMES.length]!,
  state: STATES[i % STATES.length]!,
  total: `$${(40 + ((i * 37) % 160)).toFixed(2)}`,
}));

const TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  orders: 'Orders',
  customers: 'Customers',
  catalog: 'Catalog',
  reports: 'Reports',
};

export default function Demo() {
  const [current, setCurrent] = useState('orders');
  const [filter, setFilter] = useState('all');
  const [searches, setSearches] = useState(0);
  const rows = ROWS.filter((row) => filter === 'all' || row.state.toLowerCase() === filter);
  return (
    <DeckShell
      nav={NAV}
      groups={[
        {
          title: 'Saved views',
          items: [
            { id: 'view-late', label: 'Late shipments' },
            { id: 'view-big', label: 'Large baskets' },
          ],
        },
      ]}
      current={current}
      onNavigate={setCurrent}
      brand={
        <>
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-foreground text-xs font-bold text-background">Q</span>
          <span>Quillboard</span>
        </>
      }
      user={{ name: 'Ines Barros', detail: 'Store owner' }}
      userMenu={[
        { id: 'profile', label: 'Your profile' },
        { id: 'store', label: 'Store settings' },
        { type: 'separator' },
        { id: 'out', label: 'Sign out', tone: 'danger' },
      ]}
      search
      onSearch={() => setSearches((n) => n + 1)}
      contained
      height={640}
      tone="plain"
      linkStyle="underline"
      title={TITLES[current]}
      titleActions={
        <button
          type="button"
          className="h-9 cursor-pointer rounded-lg border-0 bg-primary px-3.5 text-sm font-medium text-primary-foreground"
        >
          New order
        </button>
      }
      overlap
      secondary={FILTERS}
      secondaryCurrent={filter}
      onSecondaryNavigate={setFilter}
      hideOnScroll
      breakpoint={760}
      contentWidth="contained"
    >
      {searches > 0 && (
        <p className="m-0 mb-3 text-xs text-muted-foreground">
          Search was opened {searches} time{searches === 1 ? '' : 's'}.
        </p>
      )}
      <ul className="m-0 grid list-none gap-1 p-0">
        {rows.map((row) => (
          <li key={row.id} className="grid grid-cols-[4.5rem_1fr_auto_auto] items-center gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-muted">
            <span className="font-medium text-foreground">{row.id}</span>
            <span className="truncate text-foreground">{row.who}</span>
            <span className="text-muted-foreground">{row.state}</span>
            <span className="tabular-nums text-foreground">{row.total}</span>
          </li>
        ))}
      </ul>
    </DeckShell>
  );
}
