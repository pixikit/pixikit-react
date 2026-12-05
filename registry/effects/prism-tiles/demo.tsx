import { PrismTiles } from '@/components/effects/prism-tiles';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <PrismTiles className="absolute inset-0 size-full" />
    </div>
  );
}
