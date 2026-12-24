import type { ComponentProps } from 'react';
import { YearChart } from '@/components/pixikit/year-chart';

const GEM = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path d="M6 4h12l4 6-10 11L2 10l4-6Z" fill="var(--background)" />
    <path d="M2 10h20M9 4l-2 6 5 11 5-11-2-6" />
  </svg>
);

const MARKS: ComponentProps<typeof YearChart>['marks'] = [
  { date: '2026-12-14', node: GEM, label: 'Streak of 30 days' },
  { date: '2026-10-02', node: GEM, label: 'Streak of 14 days' },
  { date: '2026-07-19', node: GEM, label: 'First 100 posts' },
  { date: '2026-11-11', state: 'dashed', label: 'Day off' },
  { date: '2026-11-25', state: 'ring', label: 'Queue kept full' },
];

export default function Demo() {
  return (
    <div className="w-full px-6 py-12">
      <YearChart marks={MARKS} label="FoPost posting activity in the last year" />
    </div>
  );
}
