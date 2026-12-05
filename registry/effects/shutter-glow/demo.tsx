import { ShutterGlow } from '@/components/effects/shutter-glow';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-[#120f17] text-white">
      <ShutterGlow
        className="absolute inset-0 size-full"
        gradientColors={['#FF9FFC', '#5227FF']}
        clickEffect="ripple"
        idle="drift"
        shineDirection="left"
        lightColor="#ffffff"
        angle={20}
        blindCount={16}
        blindMinWidth={60}
        spotlightRadius={0.5}
        spotlightSoftness={1}
        spotlightOpacity={1}
        shine={0.4}
        relief={0.5}
        glow={0.4}
        sway={0.35}
        speed={1}
        hoverTilt={0.6}
        perspective={0}
        gradientSpeed={0}
        distortAmount={0}
        noise={0.3}
        mouseDampening={0.15}
        mixBlendMode="normal"
        mirrorGradient={false}
        intro={true}
        lightMode={false}
      />
      <div className="relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm text-white/70">Light through the blinds.</p>
        </div>
      </div>
    </div>
  );
}
