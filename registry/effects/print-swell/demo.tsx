import { PrintSwell } from '@/components/effects/print-swell';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <PrintSwell className="absolute inset-0" />
    </div>
  );
}
