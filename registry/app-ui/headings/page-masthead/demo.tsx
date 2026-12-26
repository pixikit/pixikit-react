'use client';

import { useRef, useState } from 'react';
import { PageMasthead } from '@/components/blocks/page-masthead';
import { ScrollArea } from '@/components/pixikit/scroll-area';

const Svg = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const LINES = [
  { name: 'Canvas tote, sand', qty: 2, price: '$38.00' },
  { name: 'Enamel mug, blue', qty: 1, price: '$16.00' },
  { name: 'Linen apron', qty: 1, price: '$44.00' },
];

const HISTORY = ['Order placed', 'Payment confirmed', 'Packing started', 'Label printed'];

export default function Demo() {
  const box = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState('details');
  const [note, setNote] = useState('');

  return (
    <ScrollArea viewportRef={box} height="28rem" className="mx-auto w-full max-w-3xl overflow-hidden rounded-xl border border-border bg-background">
      <PageMasthead
        title="Order #1042"
        subtitle="Placed from the spring catalogue"
        breadcrumbs={[
          { id: 'orders', label: 'Orders', href: '#orders' },
          { id: 'spring', label: 'Spring batch', href: '#spring' },
          { id: 'order', label: 'Order #1042' },
        ]}
        status={{ label: 'Packing', tone: 'warning' }}
        icon={<Svg d="M2.5 5l5.5-2.5L13.5 5v6L8 13.5 2.5 11zM2.5 5L8 7.5 13.5 5M8 7.5v6" />}
        meta={[
          { id: 'buyer', label: 'Mira Okafor', icon: <Svg d="M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c.5-2.5 2.5-3.5 5-3.5s4.5 1 5 3.5" /> },
          { id: 'date', label: 'Placed 12 March', icon: <Svg d="M3 4.5h10v8.5H3zM3 7.5h10M5.5 2.5v3M10.5 2.5v3" /> },
          { id: 'total', label: '4 items, $136.00', icon: <Svg d="M2.5 4h11l-1 6h-9zM5.5 13h.01M10.5 13h.01" /> },
        ]}
        actions={[
          { id: 'print', label: 'Print label', priority: 2, onSelect: () => setNote('Label sent to the printer') },
          { id: 'edit', label: 'Edit order', priority: 3, onSelect: () => setNote('Editing the order') },
          { id: 'refund', label: 'Refund', kind: 'danger', priority: 1, onSelect: () => setNote('Refund started') },
          { id: 'ship', label: 'Mark as shipped', kind: 'primary', onSelect: () => setNote('Marked as shipped') },
        ]}
        tabs={[
          { id: 'details', label: 'Details' },
          { id: 'items', label: 'Items', count: 3 },
          { id: 'history', label: 'History' },
        ]}
        tab={tab}
        onTabChange={setTab}
        sticky
        scrollContainer={box}
        divider={false}
        level={1}
        loading={false}
        portal
      />
      <div className="grid gap-4 px-5 py-6 text-sm">
        {note && (
          <p role="status" className="rounded-lg border border-border bg-muted px-3 py-2 text-foreground">
            {note}
          </p>
        )}
        {tab === 'details' && (
          <>
            <p className="text-muted-foreground">Ship to Mira Okafor, 14 Quay Street, Northport. Standard delivery, two to four days.</p>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-4">
                <p className="font-medium text-foreground">Packing note {i + 1}</p>
                <p className="mt-1 text-muted-foreground">Check the seal, add the leaflet, and keep the mug upright in the box.</p>
              </div>
            ))}
          </>
        )}
        {tab === 'items' &&
          LINES.map((line) => (
            <div key={line.name} className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
              <span className="font-medium text-foreground">
                {line.name} <span className="text-muted-foreground">x {line.qty}</span>
              </span>
              <span className="text-muted-foreground">{line.price}</span>
            </div>
          ))}
        {tab === 'history' &&
          HISTORY.map((entry, i) => (
            <div key={entry} className="rounded-xl border border-border bg-card p-4">
              <p className="font-medium text-foreground">{entry}</p>
              <p className="text-muted-foreground">{12 + i} March, 09:{10 + i * 7}</p>
            </div>
          ))}
        <div className="h-64" aria-hidden="true" />
      </div>
    </ScrollArea>
  );
}
