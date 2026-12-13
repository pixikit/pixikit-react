import { StreakSweep } from '@/components/effects/streak-sweep';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl border bg-background">
      <StreakSweep className="absolute inset-0 size-full" />
    </div>
  );
}
