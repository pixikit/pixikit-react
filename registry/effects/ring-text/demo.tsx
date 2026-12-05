import { RingText } from '@/components/effects/ring-text';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center justify-center p-10">
      <RingText
        text="PIXI*KIT*COMPONENTS*"
        spinDuration={20}
        onHover="speedUp"
        direction="clockwise"
        draggable
        hoverTilt={20}
        tilt={0}
        size={200}
        fontSize={24}
        fontWeight={900}
        letterSpacing={0}
        startAngle={0}
        fill
        repeat={1}
        ring={false}
      >
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M7 17 17 7M9 7h8v8" />
        </svg>
      </RingText>
    </div>
  );
}
