import { PebbleGrid } from '@/components/effects/pebble-grid';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <PebbleGrid
        className="absolute inset-0 size-full"
        gridFrequency={20}
        darkBackground="#333333"
      />
    </div>
  );
}
