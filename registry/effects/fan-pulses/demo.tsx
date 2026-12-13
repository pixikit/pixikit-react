import { FanPulses } from '@/components/effects/fan-pulses';

export default function Demo() {
  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-xl">
      <FanPulses className="absolute inset-0 size-full" />
    </div>
  );
}
