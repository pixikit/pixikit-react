import { DitherWaves } from '@/components/effects/dither-waves';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl bg-[#0f0e14]">
      <DitherWaves
        className="absolute inset-0 size-full bg-[#0f0e14]"
        mouseRadius={0.3}
        waveColor="#bcbcbc"
        backgroundColor="#120f17"
      />
    </div>
  );
}
