import { StainedTiles } from '@/components/effects/stained-tiles';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl border bg-background">
      <StainedTiles className="absolute inset-0 size-full" />
    </div>
  );
}
