import { PlasmaField } from '@/components/effects/plasma-field';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-[#120f17] text-white">
      <PlasmaField
        className="absolute inset-0 size-full"
        color="#a6a3b8"
        direction="forward"
        speed={1}
        scale={1}
        twist={1}
        wave={1}
        softness={0.5}
        shine={1}
        brightness={1}
        grain={0.04}
        quality={0.75}
        fade={0}
        mouseInteractive={true}
        intro={true}
        lightMode={false}
      />
      <div className="relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm text-white/70">Veils of light, slowly twisting.</p>
        </div>
      </div>
    </div>
  );
}
