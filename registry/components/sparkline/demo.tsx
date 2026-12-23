import { Sparkline } from '@/components/pixikit/sparkline';

const ROWS = [
  { name: 'Posts published', value: '96,340', data: [60, 64, 62, 71, 75, 80, 88, 96], label: 'Posts published, rising over 8 weeks' },
  { name: 'Connected accounts', value: '18,420', data: [14, 15, 15, 16, 17, 17, 18, 18], label: 'Connected accounts, rising over 8 weeks' },
  { name: 'Failed deliveries', value: '128', data: [60, 72, 55, 80, 90, 110, 120, 128], label: 'Failed deliveries, rising over 8 weeks', tone: 'destructive' as const },
  { name: 'First reply, minutes', value: '38', data: [48, 47, 45, 44, 41, 42, 39, 38], label: 'First reply time, falling over 8 weeks' },
];

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-md gap-6 p-6">
      <ul className="m-0 grid list-none divide-y divide-border rounded-xl border border-border bg-card p-0">
        {ROWS.map((row) => (
          <li key={row.name} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <span className="min-w-0 flex-1 truncate text-foreground">{row.name}</span>
            <span className="tabular-nums text-muted-foreground">{row.value}</span>
            <Sparkline data={row.data} label={row.label} tone={row.tone} dot />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Sparkline data={ROWS[0].data} width={120} height={32} fill dot />
        <Sparkline data={ROWS[3].data} width={120} height={32} tone="neutral" curved={false} />
        <Sparkline data={ROWS[1].data} width={120} height={32} tone="var(--primary)" fill animate />
      </div>
    </div>
  );
}
