import { HeatHaze } from '@/components/effects/heat-haze';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-[#120f17] text-white">
      <HeatHaze
        className="absolute inset-0 size-full"
        colors={['#4a3a9c', '#8eb2ea', '#6e8c3c', '#d6f2ef', '#f2d48c']}
        backgroundColor="#120f17"
        source="bottom"
        tilt={0}
        spacing={1}
        spread={1}
        stretch={1}
        sharpness={1}
        heat={1}
        fill={0.3}
        haze={0.25}
        shimmer={0}
        speed={1}
        grain={0.25}
        fade={0}
        mouseStrength={1}
        mouseInteraction={true}
        clickWave={true}
        intro={true}
      />
      <div className="relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm text-white/70">Heat, rising in waves.</p>
        </div>
      </div>
    </div>
  );
}
