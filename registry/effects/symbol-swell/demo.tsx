import { SymbolSwell } from '@/components/effects/symbol-swell';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <SymbolSwell className="absolute inset-0 size-full"
        text="</>"
        backgroundColor="#120f17"
      />
    </div>
  );
}
