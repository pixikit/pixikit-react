import { FloorGrid } from '@/components/effects/floor-grid';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl border bg-background">
      <FloorGrid className="absolute inset-0 size-full" />
    </div>
  );
}
