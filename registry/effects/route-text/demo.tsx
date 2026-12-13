import { RouteText } from '@/components/effects/route-text';

export default function Demo() {
  return (
    <div className="h-[420px] w-full">
      <RouteText
        text="lorem ipsum dolor sit amet consectetur adipiscing elit sed do"
        fontSize={50}
        reversed
      />
    </div>
  );
}
