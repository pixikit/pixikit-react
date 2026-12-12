import { GlossSphere } from '@/components/effects/gloss-sphere';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl">
      <GlossSphere
        className="absolute inset-0 size-full"
        speed={0.5}
        complexity={3}
        swirl={2}
        zoom={1.75}
        color="#FFFFFF"
        hueRotation={4.3}
        saturation={0}
        brightness={2}
        backgroundColor="transparent"
        opacity={1}
      />
    </div>
  );
}
