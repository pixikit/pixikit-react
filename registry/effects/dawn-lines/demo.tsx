import { DawnLines } from '@/components/effects/dawn-lines';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <DawnLines
        className="absolute inset-0 size-full"
      />
    </div>
  );
}
