import { NoiseOverlay } from '@/components/effects/noise-overlay';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden bg-gradient-to-b from-slate-300 via-orange-200 to-orange-500">
      <NoiseOverlay opacity={0.5} blendMode="multiply" />
    </div>
  );
}
