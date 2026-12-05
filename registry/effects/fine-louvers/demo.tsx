import { FineLouvers } from '@/components/effects/fine-louvers';

export default function Demo() {
  return (
    <div className="relative h-[600px] w-full overflow-hidden rounded-xl">
      <FineLouvers className="absolute inset-0 size-full"
        backgroundColor="#120f17"
      />
    </div>
  );
}
