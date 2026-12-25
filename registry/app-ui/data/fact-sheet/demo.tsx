'use client';

import { useState } from 'react';
import { FactSheet, type FactItem } from '@/components/blocks/fact-sheet';

const INITIAL: FactItem[] = [
  { id: 'name', label: 'Name', value: 'Maple Street Bakery', editable: true },
  { id: 'ref', label: 'Customer ID', value: 'cus_4F7Q2M9K', copyable: true, badge: 'New' },
  { id: 'since', label: 'Customer since', value: new Date(2024, 2, 14), type: 'date', format: { dateStyle: 'long' } },
  { id: 'mrr', label: 'Monthly spend', value: 1840, type: 'money', format: { currency: 'USD' } },
  { id: 'status', label: 'Status', value: 'Active', type: 'badge', tone: 'success', description: 'Active accounts are billed on the first of the month and can be paused at any time from the plan page.' },
  { id: 'site', label: 'Website', value: 'maplestreet.example', type: 'link', href: 'https://maplestreet.example' },
  {
    id: 'notes',
    label: 'Notes',
    type: 'long',
    value:
      'Family bakery with two shops and a small wholesale route. Orders arrive in the first week of the month and are usually adjusted by phone. They asked for invoices to go to the shop manager and for deliveries to stay before 7 in the morning. Renewal talk is planned for the spring, after the second shop has had a full year.',
  },
  { id: 'referral', label: 'Referral code', value: null },
  {
    id: 'files',
    label: 'Files',
    value: null,
    type: 'files',
    files: [
      { id: 'f1', name: 'wholesale-agreement.pdf', size: 482_000 },
      { id: 'f2', name: 'delivery-map.png', size: 2_340_000 },
    ],
  },
];

const COSTS: FactItem[] = [
  { id: 'rent', label: 'Rent', value: 1200, type: 'money', description: 'Due on the first of the month' },
  { id: 'power', label: 'Power', value: 86, type: 'money', description: 'Average of the last three bills, with the winter months counted at their real cost.' },
  { id: 'total', label: 'Total each month', value: 1286, type: 'money', emphasis: true },
];

export default function Demo() {
  const [items, setItems] = useState(INITIAL);
  const [last, setLast] = useState('');

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-3 p-8">
      <FactSheet
        title="Customer record"
        description="Edit the name, copy the ID, open the files."
        items={items}
        layout="rows"
        striped={false}
        surface="card"
        locale="en-US"
        onChange={(id, value) => {
          setItems((all) => all.map((item) => (item.id === id ? { ...item, value } : item)));
          setLast(`Saved ${id}`);
        }}
        onFileAction={(fileId) => setLast(`Download requested for ${fileId}`)}
        loading={false}
      />
      <p className="m-0 min-h-5 text-xs text-muted-foreground">{last}</p>
      <FactSheet title="Monthly costs" items={COSTS} surface="card" align="end" />
    </div>
  );
}
