import { ToneColumns } from '@/components/effects/tone-columns';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-white text-neutral-900">
      <ToneColumns
        className="absolute inset-0 size-full"
        barCount={8}
        gradientPower={0.2}
        balance={0.15}
        speed={0.1}
        phaseSpread={4}
        mirrorRepeat={2}
        alternateDirection={0}
        invertSpeed={0.2}
        phaseRange={2}
        curvePower={1}
        easingMode="Ease In"
        vertical={true}
        color="#000000"
        backgroundColor="#ffffff"
        opacity={1}
        cursorInteraction={false}
      />
      <div className="pointer-events-none relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm opacity-70">Columns sliding in a mirrored wave.</p>
        </div>
      </div>
    </div>
  );
}
