import { SilkTrail } from '@/components/effects/silk-trail';

export default function Demo() {
  return (
    <div className="relative grid h-[360px] w-full place-items-center overflow-hidden rounded-xl bg-neutral-950">
      <p className="text-5xl font-semibold tracking-tight text-white/10 select-none">Hover me.</p>
      <SilkTrail backgroundColor="#0f0e14" />
    </div>
  );
}
