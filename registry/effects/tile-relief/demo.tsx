import { TileRelief } from '@/components/effects/tile-relief';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <TileRelief className="absolute inset-0 size-full" />
    </div>
  );
}
