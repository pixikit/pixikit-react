import { MagneticPull } from '@/components/effects/magnetic-pull';

export default function Demo() {
  return (
    <div className="relative flex h-[360px] w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-[#0f0e14]">
      <MagneticPull tilt={6} maxOffset={10} innerClassName="cursor-pointer rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-neutral-950 ring-1 ring-black/15">Get started</MagneticPull>
      <MagneticPull tilt={6} maxOffset={10} innerClassName="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-white">
        Read the docs
      </MagneticPull>
    </div>
  );
}
