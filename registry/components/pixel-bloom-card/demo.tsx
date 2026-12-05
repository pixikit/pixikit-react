import { PixelBloomCard } from '@/components/pixikit/pixel-bloom-card';

export default function Demo() {
  return (
    <div className="grid min-h-[480px] place-items-center p-10">
      <PixelBloomCard glowColor="#ffffff" gap={5} speed={35} opacity={0.35} fade={0.7} />
    </div>
  );
}
