import { SunShafts } from '@/components/effects/sun-shafts';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl bg-[#0f0e14]">
      <SunShafts
        className="absolute inset-0 size-full bg-[#0f0e14]"
      />
    </div>
  );
}
