import { HazeTube } from '@/components/effects/haze-tube';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-white text-neutral-900">
      <HazeTube
        className="absolute inset-0 size-full"
        radius={1.5}
        narrow={1.8}
        length={10}
        hazeSpeed={0.5}
        dustSpeed={1}
        hazeStrength={0.25}
        hazeFrequency={100}
        dustDensity={300}
        dustSize={100}
        dustOpacity={0.1}
        edgeFade={2}
        spiralTight={0.5}
        rotSpeed={0}
        baseColor="#c084fc"
        baseColorLight="#4400aa"
        cameraDistance={8.5}
      />
      <div className="pointer-events-none relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm opacity-70">A twisting tube of haze.</p>
        </div>
      </div>
    </div>
  );
}
