import { WashBleed } from '@/components/effects/wash-bleed';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-white text-neutral-900">
      <WashBleed
        className="absolute inset-0 size-full"
        speed={0.6}
        scale={0.6}
        octaves={6}
        persistence={0.6}
        lacunarity={2.4}
        driftSpeed={0.04}
        warpSpeed={0.08}
        color1="#0a0a0a"
        color2="#e0e0e0"
        colorGain={1}
        saturation={0}
        brightness={0.15}
        opacity={1}
        cursorInteraction={false}
        cursorIntensity={1}
      />
      <div className="pointer-events-none relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm opacity-70">Two paints bleeding into each other.</p>
        </div>
      </div>
    </div>
  );
}
