import { StreakRain } from '@/components/effects/streak-rain';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <StreakRain className="absolute inset-0 size-full bg-[#120f17]" />
    </div>
  );
}
