import { NightDrape } from '@/components/effects/night-drape';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-[#120f17] text-white">
      <NightDrape
        className="absolute inset-0 size-full"
        color="#6b12ff"
        speed={0.5}
        scale={1}
        rotation={0}
        flow={1}
        warp={0}
        variation={0}
        brightness={1}
        sheen={0}
        glow={0.4}
        grain={0.03}
        quality={0.5}
        fade={0}
        mouseInteraction={true}
        mouseStrength={1}
        intro={true}
        lightMode={false}
      />
      <div className="relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm text-white/70">Folded light in the dark.</p>
        </div>
      </div>
    </div>
  );
}
