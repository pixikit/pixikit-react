import { GrainGradient } from '@/components/effects/grain-gradient';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-[#120f17] text-white">
      <GrainGradient
        className="absolute inset-0 size-full"
        colors={['#120f17', '#2a0f0a', '#9a3412', '#f97316', '#fed7aa']}
        type="linear"
        angle={55}
        bands={1}
        softness={1}
        flow={0.8}
        scale={1}
        speed={1}
        silk={0.35}
        grainAmount={0.08}
        grainSize={1.2}
        contrast={1}
        saturation={1}
        variation={0}
        stir={1}
        grainAnimated={true}
        interactive={true}
        clickSwirl={true}
        intro={true}
        lightMode={false}
      />
      <div className="relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm text-white/70">Warm colour with a film grain.</p>
        </div>
      </div>
    </div>
  );
}
