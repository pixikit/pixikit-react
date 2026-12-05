import { ReedGlass } from '@/components/effects/reed-glass';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-white text-neutral-900">
      <ReedGlass
        className="absolute inset-0 size-full"
        stripeCount={6}
        angle={-13}
        lensCurvature={0.49}
        refraction={0.07}
        edgeWidth={0.02}
        edgeBrightness={0.05}
        speed={0.1}
        chromaticAberration={0.5}
        edgeSharpness={0.5}
        waveSpeed={1}
        waveAmount={0}
        frostAmount={0}
      />
      <div className="pointer-events-none relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm opacity-70">Reed Glass</p>
        </div>
      </div>
    </div>
  );
}
