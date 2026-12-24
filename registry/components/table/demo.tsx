'use client';

import { useState } from 'react';
import { Table, type TableColumn } from '@/components/pixikit/table';

const TONES: Record<string, string> = {
  Paid: 'oklch(0.6 0.15 155)',
  Pending: 'oklch(0.72 0.15 75)',
  Overdue: 'oklch(0.58 0.2 27)',
};

const ROWS = [
  { id: 'INV-2041', client: 'Northwind Studio', status: 'Paid', due: 'Jan 12', amount: '$1,240.00' },
  { id: 'INV-2042', client: 'Harbor & Pine', status: 'Pending', due: 'Jan 18', amount: '$860.00' },
  { id: 'INV-2043', client: 'Lumen Works', status: 'Overdue', due: 'Jan 04', amount: '$2,310.00' },
  { id: 'INV-2044', client: 'Copperfield Labs', status: 'Paid', due: 'Jan 21', amount: '$495.00' },
  { id: 'INV-2045', client: 'Tidewater Goods', status: 'Pending', due: 'Jan 29', amount: '$1,780.00' },
  { id: 'INV-2046', client: 'Alder & Finch', status: 'Paid', due: 'Feb 02', amount: '$640.00' },
];

const COLUMNS: TableColumn[] = [
  { key: 'id', header: 'Invoice', width: 120 },
  { key: 'client', header: 'Client' },
  {
    key: 'status',
    header: 'Status',
    render: (row) => (
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full" style={{ background: TONES[String(row.status)] }} />
        {String(row.status)}
      </span>
    ),
  },
  { key: 'due', header: 'Due' },
  { key: 'amount', header: 'Amount', align: 'end' },
];

const OFFERS = [
  { id: 'price', item: 'Price', a: '$1,200', b: '$1,150', c: '$1,320' },
  { id: 'fees', item: 'Fees', a: '$40', b: '$85', c: '$0' },
];

const OFFER_COLUMNS: TableColumn[] = [
  { key: 'item', header: 'Cost' },
  { key: 'a', header: 'Offer A', align: 'end' },
  { key: 'b', header: 'Offer B', align: 'end', highlight: true, note: (row) => (row.id === 'fees' ? 'Paid once' : null) },
  { key: 'c', header: 'Offer C', align: 'end' },
];

export default function Demo() {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4 p-6">
      <Table
        caption="Invoices"
        columns={COLUMNS}
        rows={ROWS}
        rowKey="id"
        onRowClick={(row) => setPicked(String(row.id))}
      />
      <p className="text-sm text-[color:var(--muted-foreground)]" aria-live="polite">
        {picked ? `Opened ${picked}` : 'Click a row or press Enter on it.'}
      </p>
      <Table caption="Compare offers" columns={OFFER_COLUMNS} rows={OFFERS} rowKey="id" totalRow={{ item: 'Total', a: '$1,240', b: '$1,235', c: '$1,320' }} />
      <Table columns={COLUMNS.slice(0, 3)} rows={[]} density="compact" empty="No invoices yet" />
    </div>
  );
}
