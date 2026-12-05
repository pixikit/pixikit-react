import { PearlSheen } from '@/components/effects/pearl-sheen';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-[#120f17] text-white">
      <PearlSheen
        className="absolute inset-0 size-full"
        color="#8099cc"
        hueShift={0}
        saturation={1}
        brightness={1.5}
        contrast={1}
        speed={1}
        scale={1}
        detail={8}
        warp={1}
        rotation={0}
        mouseReact={true}
        amplitude={0.1}
        stir={0.5}
        sheen={0.3}
        clickSwirl={true}
        grain={0}
        fade={0}
      />
      <div className="relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm text-white/70">Colour that shifts as you move.</p>
        </div>
      </div>
    </div>
  );
}
