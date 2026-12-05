import { PressureType } from '@/components/effects/pressure-type';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center justify-center p-6">
      <PressureType
        text="Hello!"
        idle="wave"
        idleSpeed={1}
        radius={0.5}
        smoothing={0.5}
        clickRipple
        strokeWidth={3}
        flex
        width
        weight
        italic
        alpha={false}
        stroke={false}
        scale={false}
        className="w-full"
      />
    </div>
  );
}
