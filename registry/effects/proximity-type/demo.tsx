import { ProximityType } from '@/components/effects/proximity-type';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center justify-center p-10 text-center">
      <ProximityType
        label="Hover me! And then star PixiKit on GitHub, or else..."
        fromFontVariationSettings="'wght' 400, 'opsz' 9"
        toFontVariationSettings="'wght' 1000, 'opsz' 40"
        radius={100}
        falloff="linear"
        smoothing={0.2}
        scale={1}
        lift={0}
        idleWave={false}
        fontSize={64}
        className="block text-center leading-tight"
      />
    </div>
  );
}
