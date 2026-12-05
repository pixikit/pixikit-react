import { TendrilPulse } from '@/components/effects/tendril-pulse';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <TendrilPulse
        className="absolute inset-0 size-full"
      />
    </div>
  );
}
