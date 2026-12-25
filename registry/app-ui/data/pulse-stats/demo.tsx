'use client';

import { useState } from 'react';
import { PulseStats, type PulseStat } from '@/components/blocks/pulse-stats';

const MONEY = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } as const;
const RATE = { style: 'percent', maximumFractionDigits: 1 } as const;

const PERIODS: Record<string, PulseStat[]> = {
  Week: [
    { id: 'revenue', label: 'Revenue', value: 12480, previous: 11210, trend: [14, 15, 13, 17, 18, 17, 20], format: MONEY },
    { id: 'orders', label: 'Orders', value: 318, previous: 334, trend: [52, 49, 50, 46, 47, 44, 45] },
    { id: 'refunds', label: 'Refund rate', value: 0.018, previous: 0.024, trend: [26, 25, 24, 22, 21, 19, 18], format: RATE, better: 'down' },
    { id: 'reply', label: 'First reply, minutes', value: 42, previous: 42, trend: [44, 41, 43, 42, 40, 43, 42], better: 'down' },
  ],
  Month: [
    { id: 'revenue', label: 'Revenue', value: 48210, previous: 43980, trend: [31, 34, 33, 38, 41, 40, 45, 48], format: MONEY },
    { id: 'orders', label: 'Orders', value: 1284, previous: 1190, trend: [90, 96, 94, 101, 99, 108, 112, 118] },
    { id: 'refunds', label: 'Refund rate', value: 0.021, previous: 0.027, trend: [30, 29, 31, 27, 26, 24, 23, 21], format: RATE, better: 'down' },
    { id: 'reply', label: 'First reply, minutes', value: 38, previous: 46, trend: [48, 47, 45, 44, 41, 42, 39, 38], better: 'down' },
  ],
  Year: [
    { id: 'revenue', label: 'Revenue', value: 512400, previous: 398700, trend: [22, 25, 24, 29, 33, 31, 37, 42, 41, 46, 49, 53], format: MONEY },
    { id: 'orders', label: 'Orders', value: 14920, previous: 12310, trend: [70, 74, 73, 80, 86, 84, 91, 97, 95, 102, 108, 113] },
    { id: 'refunds', label: 'Refund rate', value: 0.026, previous: 0.022, trend: [20, 21, 20, 22, 23, 22, 24, 25, 24, 26, 25, 26], format: RATE, better: 'down' },
    { id: 'reply', label: 'First reply, minutes', value: 51, previous: 64, trend: [66, 64, 63, 60, 61, 58, 57, 55, 54, 53, 52, 51], better: 'down' },
  ],
};

const NETWORKS: PulseStat[] = [
  { id: 'accounts', label: 'Connected accounts', value: 18420, trend: [14, 15, 15, 16, 17, 17, 18, 18], note: 'Across all networks', change: { value: 612, label: 'in 30 days' } },
  { id: 'posts', label: 'Posts published', value: 96340, trend: [60, 64, 66, 71, 75, 80, 88, 96], note: 'Scheduled and published', change: { value: 4310, label: 'this month' } },
  { id: 'failed', label: 'Failed deliveries', value: 128, trend: [60, 72, 55, 80, 90, 110, 120, 128], better: 'down', note: 'Waiting for a retry', change: { value: 23, label: 'since last week' } },
];

const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const CHECKS: PulseStat[] = [
  { id: 'budget', label: 'Budget', value: '$9,000 ready', icon: <Glyph d="M2.5 5.5h11v7h-11zM2.5 5.5l2-2.5h7l2 2.5" />, hint: 'What is set aside for this plan', tag: { label: 'Fits', tone: 'good' } },
  { id: 'effort', label: 'Effort', value: 'About 40 hours', icon: <Glyph d="M8 3v5l3 2M8 14a6 6 0 100-12 6 6 0 000 12z" />, hint: 'An estimate across the whole team', tag: { label: 'Hard', tone: 'bad' }, note: 'Spread over two weeks' },
  { id: 'risk', label: 'Risk', value: 'Low', icon: <Glyph d="M8 2l5 2v4c0 3-2 5-5 6-3-1-5-3-5-6V4z" />, tag: { label: 'Steady', tone: 'flat' } },
];

export default function Demo() {
  const [period, setPeriod] = useState('Month');
  const [loading, setLoading] = useState(false);
  const choose = (next: string) => {
    setPeriod(next);
    setLoading(true);
    window.setTimeout(() => setLoading(false), 500);
  };
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-5 p-8">
      <PulseStats stats={NETWORKS} surface="joined" minColumnWidth={200} />
      <PulseStats stats={CHECKS} surface="plain" minColumnWidth={180} />
      <PulseStats stats={CHECKS} surface="cards" size="lg" iconStyle="tile" minColumnWidth={200} showTrend={false} />
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-foreground">Shop overview</p>
        <div className="flex gap-1">
          {Object.keys(PERIODS).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === period}
              onClick={() => choose(name)}
              className="h-8 cursor-pointer rounded-md border border-border px-3 text-xs font-medium text-muted-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <PulseStats
        stats={PERIODS[period]}
        surface="cards"
        minColumnWidth={240}
        locale="en-US"
        duration={900}
        showTrend
        loading={loading}
        compareLabel="from the period before"
      />
    </div>
  );
}
