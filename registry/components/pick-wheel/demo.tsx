import { PickWheel } from '@/components/pixikit/pick-wheel';

export default function Demo() {
  return (
    <div className="h-[460px] w-full">
      <PickWheel
        defaultSelected={3}
        side="left"
        fontSize={3}
        spacing={1.4}
        curve={1}
        tilt={6}
        blur={2}
        fade={0.25}
        minOpacity={0.05}
        smoothing={200}
        inset={80}
        loop={false}
        draggable
        soundUrl=""
        soundVolume={0.5}
      />
    </div>
  );
}
