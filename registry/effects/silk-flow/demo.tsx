import { SilkFlow } from '@/components/effects/silk-flow';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-[#120f17] text-white">
      <SilkFlow
        className="absolute inset-0 size-full"
        color="#5227ff"
        sheenColor="#ffffff"
        speed={5}
        scale={1}
        rotation={0}
        noiseIntensity={1.5}
        sheen={0.5}
        depth={0.5}
        glow={0.3}
        ripple={1}
        wave={1}
        variation={0}
        interactionStrength={1}
        fade={0}
        mouseInteraction={true}
        clickRipple={true}
        intro={true}
        lightMode={false}
      />
      <div className="relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm text-white/70">Glossy folds that follow the light.</p>
        </div>
      </div>
    </div>
  );
}
