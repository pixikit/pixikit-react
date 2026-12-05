import { BlurRamp } from '@/components/effects/blur-ramp';

const tiles = ['#1e3a8a', '#f0abfc', '#365314', '#0f172a', '#1d4ed8', '#fda4af', '#0e7490', '#fbbf24', '#4c1d95'];

export default function Demo() {
  return (
    <div className="grid w-full place-items-center p-6">
      <div className="relative h-[420px] w-full max-w-[640px] overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)]">
        <div className="h-full overflow-y-auto p-4">
          <p className="mb-3 text-sm font-semibold">Library</p>
          <div className="grid grid-cols-3 gap-1">
            {[...tiles, ...tiles, ...tiles].map((tile, i) => (
              <div key={i} className="aspect-square rounded-md" style={{ background: tile }} />
            ))}
          </div>
        </div>
        <BlurRamp position="bottom" height="6rem" strength={2} />
      </div>
    </div>
  );
}
