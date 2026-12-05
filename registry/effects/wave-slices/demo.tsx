import { WaveSlices } from '@/components/effects/wave-slices';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <WaveSlices className="absolute inset-0 size-full bg-[#120f17]" />
    </div>
  );
}
