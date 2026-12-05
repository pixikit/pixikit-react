import { PoleTrails } from '@/components/effects/pole-trails';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-white text-neutral-900">
      <PoleTrails
        className="absolute inset-0 size-full"
        x={0}
        y={0}
        radius={15}
        speed={1.5}
        thickness={0.01}
        roundness={1}
        softness={0.1}
        color="#8b5cf6"
      />
      <div className="pointer-events-none relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm opacity-70">Star trails around a pole.</p>
        </div>
      </div>
    </div>
  );
}
