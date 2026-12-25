'use client';

import { useState } from 'react';
import { StackList, type StackItem } from '@/components/blocks/stack-list';
import { Progress } from '@/components/pixikit/progress';

const MENU = [
  { id: 'message', label: 'Send message' },
  { id: 'copy', label: 'Copy handle' },
  { id: 'remove', label: 'Remove', tone: 'danger' as const },
];

const TEAM: StackItem[] = [
  { id: 'mara', title: 'Mara Lindqvist', subtitle: 'Design lead', group: 'Design', status: 'online', meta: 'Today', metaDetail: '10:42', badge: { label: 'Lead', tone: 'info' }, actions: MENU },
  { id: 'jonas', title: 'Jonas Okafor', subtitle: 'Product designer', group: 'Design', status: 'away', meta: 'Today', metaDetail: '09:15', actions: MENU },
  { id: 'iris', title: 'Iris Vandenberg', subtitle: 'Design systems', group: 'Design', status: 'offline', meta: 'Mon', metaDetail: '17:30', unread: true, actions: MENU },
  { id: 'teo', title: 'Teo Marchetti', subtitle: 'Staff engineer, platform', group: 'Engineering', status: 'online', meta: 'Today', metaDetail: '10:58', badge: { label: 'On call', tone: 'warning' }, people: [{ id: 'a', name: 'Mara Lindqvist' }, { id: 'b', name: 'Jonas Okafor' }, { id: 'c', name: 'Iris Vandenberg' }, { id: 'd', name: 'Nika Aalto' }], actions: MENU },
  { id: 'nika', title: 'Nika Aalto', subtitle: 'Frontend engineer', group: 'Engineering', status: 'online', meta: 'Today', metaDetail: '10:20', actions: MENU },
  { id: 'bram', title: 'Bram Castellanos', subtitle: 'Backend engineer', group: 'Engineering', status: 'away', meta: 'Yesterday', metaDetail: '18:02', actions: MENU },
  { id: 'sofia', title: 'Sofia Brandt', subtitle: 'Head of operations', group: 'Operations', status: 'online', meta: 'Today', metaDetail: '08:47', badge: { label: 'New', tone: 'success' }, actions: MENU },
  { id: 'kenji', title: 'Kenji Volkov', subtitle: 'Support specialist', group: 'Operations', status: 'offline', meta: 'Fri', metaDetail: '16:11', actions: MENU },
];

const PRODUCTS: StackItem[] = [
  { id: 'p1', title: 'Market basket', subtitle: 'Seasonal, five items', avatar: '/media/photos/market.webp', badge: { label: 'In stock', tone: 'success', variant: 'solid' }, meta: '$24' },
  { id: 'p2', title: 'Pond print', subtitle: 'A3, matte paper', avatar: '/media/photos/pond.webp', badge: { label: 'Low', tone: 'warning', variant: 'outline' }, meta: '$38' },
  { id: 'p3', title: 'Temple print', subtitle: 'A3, matte paper', avatar: '/media/photos/temple.webp', badge: { label: 'Sold out', tone: 'danger', variant: 'soft' }, meta: '$38' },
];

const PLANS: StackItem[] = [
  {
    id: 'bike',
    title: 'City bike',
    subtitle: 'Saved $620 of $900',
    badge: { label: 'On track', tone: 'success' },
    badges: [{ label: 'Shared', tone: 'info' }],
    end: (
      <span className="text-end">
        <span className="block text-sm font-medium tabular-nums text-foreground">$90</span>
        <span className="block text-xs text-muted-foreground">per month</span>
      </span>
    ),
    children: <Progress value={69} size="sm" label="Progress" />,
  },
  {
    id: 'trip',
    title: 'Summer trip',
    subtitle: 'Saved $300 of $1,400',
    badge: { label: 'Behind', tone: 'warning' },
    end: (
      <button type="button" className="h-8 cursor-pointer rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted">
        Add money
      </button>
    ),
    children: <Progress value={21} size="sm" tone="warning" label="Progress" />,
  },
];

const NEWCOMERS: StackItem[] = [
  { id: 'lena', title: 'Lena Hartmann', subtitle: 'Data analyst', group: 'Operations', status: 'online', meta: 'Just now', badge: { label: 'New', tone: 'success' }, actions: MENU },
  { id: 'omar', title: 'Omar Delgado', subtitle: 'QA engineer', group: 'Engineering', status: 'away', meta: 'Just now', badge: { label: 'New', tone: 'success' }, actions: MENU },
  { id: 'pia', title: 'Pia Novak', subtitle: 'Illustrator', group: 'Design', status: 'online', meta: 'Just now', badge: { label: 'New', tone: 'success' }, actions: MENU },
];

const MAIL: StackItem[] = [
  { id: 'm1', title: 'Teo Marchetti', subtitle: 'Seat count on the November invoice', preview: 'The invoice lists 14 seats, but we have 12.', meta: 'Dec 16', metaDetail: 'Support', unread: true, labels: [{ label: 'Billing', color: '#2563eb' }, { label: 'Urgent', color: '#dc2626' }], indicators: [{ icon: <span aria-hidden="true">&#9993;</span>, description: 'Has attachments' }, { label: '2', description: 'Notes' }] },
  { id: 'm2', title: 'Nadia Rahman', subtitle: 'Connecting a second Instagram account', preview: 'Thanks, that worked.', meta: 'Dec 15', metaDetail: 'Support', indicators: [{ label: 'Draft', tone: 'danger' }] },
];

const glyph = (path: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);

const NEEDS: StackItem[] = [
  { id: 'reviews', title: 'Posts waiting for approval', icon: glyph('M5 12l5 5L20 7'), meta: '12', actions: [{ id: 'open', label: 'Open' }, { id: 'dismiss', label: 'Dismiss' }] },
  { id: 'failed', title: 'Posts that failed to publish', icon: glyph('M12 8v5M12 17h.01M10.3 4.2L2.8 17a2 2 0 001.7 3h15a2 2 0 001.7-3L13.7 4.2a2 2 0 00-3.4 0z'), meta: '3', actions: [{ id: 'open', label: 'Open' }, { id: 'dismiss', label: 'Dismiss' }] },
  { id: 'inbox', title: 'Unanswered messages', icon: glyph('M4 6h16v12H4zM4 7l8 6 8-6'), meta: '27', actions: [{ id: 'open', label: 'Open' }, { id: 'dismiss', label: 'Dismiss' }] },
];

const BUTTON =
  'h-9 cursor-pointer rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50';

export default function Demo() {
  const [items, setItems] = useState(TEAM);
  const [added, setAdded] = useState(0);
  const [note, setNote] = useState('');

  const add = () => {
    const next = NEWCOMERS[added];
    if (!next) return;
    const last = items.map((item, index) => (item.group === next.group ? index : -1)).reduce((a, b) => Math.max(a, b), -1);
    setItems([...items.slice(0, last + 1), next, ...items.slice(last + 1)]);
    setAdded(added + 1);
  };

  return (
    <div className="flex w-full max-w-xl flex-col gap-3 p-6">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={BUTTON} disabled={added >= NEWCOMERS.length} onClick={add}>
          Add a person
        </button>
        <span aria-live="polite" className="text-sm text-muted-foreground">
          {note}
        </span>
      </div>
      <StackList items={PLANS} surface="card" trailing="none" ariaLabel="Plans" />
      <StackList items={PRODUCTS} surface="card" leadingShape="tile" trailing="none" ariaLabel="Products" />
      <StackList items={NEEDS} surface="card" divided iconStyle="tile" trailing="menu" onAction={(id, action) => setNote(`${action} ${id}`)} narrowAt={0} ariaLabel="Needs you" onSelect={(id) => setNote(`Opened ${NEEDS.find((item) => item.id === id)?.title ?? id}`)} />
      <StackList
        items={MAIL}
        surface="card"
        trailing="none"
        selectedId="m1"
        ariaLabel="Inbox"
        footer={<span className="text-sm text-muted-foreground">Page 1 of 1</span>}
      />
      <StackList
        items={items}
        surface="card"
        density="comfortable"
        divided
        grouped
        jumpRail
        trailing="menu"
        truncate
        height={420}
        ariaLabel="Team directory"
        onSelect={(id) => setNote(`Opened ${items.find((item) => item.id === id)?.title ?? id}`)}
        onAction={(id, action) => {
          if (action === 'remove') setItems((list) => list.filter((item) => item.id !== id));
          else setNote(action === 'copy' ? 'Handle copied' : 'Message started');
        }}
      />
    </div>
  );
}
