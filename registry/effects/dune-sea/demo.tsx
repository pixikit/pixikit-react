import { DuneSea } from '@/components/effects/dune-sea';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <DuneSea className="absolute inset-0 size-full bg-[#120f17]" />
    </div>
  );
}
