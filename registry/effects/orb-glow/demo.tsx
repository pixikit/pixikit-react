import { OrbGlow } from '@/components/effects/orb-glow';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-[#120f17] text-white">
      <OrbGlow
        className="absolute inset-0 size-full"
        colors={['#9c43fe', '#4cc2e9', '#101499']}
        hue={0}
        size={1}
        glow={1}
        bleed={1}
        wobble={1}
        highlight={1}
        trail={1}
        tiltX={0}
        tiltY={0}
        speed={1}
        hoverIntensity={1}
        backgroundColor="#120f17"
        rotateOnHover={true}
        forceHoverState={false}
        followCursor={true}
        clickPulse={true}
        intro={true}
      />
      <div className="relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm text-white/70">A ring of light that notices you.</p>
        </div>
      </div>
    </div>
  );
}
