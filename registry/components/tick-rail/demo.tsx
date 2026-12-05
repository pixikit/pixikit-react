import { TickRail } from '@/components/pixikit/tick-rail';

export default function Demo() {
  return (
    <div className="flex min-h-[460px] w-full items-center px-12 py-8">
      <TickRail
        accentColor="#A855F7"
        showIndex
        showMarker
        proximityRadius={100}
        maxShift={30}
        falloff="smooth"
        markerLength={60}
        markerGap={0}
        tickScale={0.5}
        scaleTick
        itemGap={20}
        fontSize={1.1}
        smoothing={100}
      />
    </div>
  );
}
