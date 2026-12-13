import { ShadeColumns } from '@/components/effects/shade-columns';

export default function Demo() {
  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-xl">
      <ShadeColumns className="absolute inset-0 size-full" />
    </div>
  );
}
