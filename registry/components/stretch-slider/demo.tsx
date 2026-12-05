import { StretchSlider } from '@/components/pixikit/stretch-slider';

export default function Demo() {
  return (
    <StretchSlider
      defaultValue={50}
      rangeColor="#18181b"
      maxStretch={50}
      bounce={0.5}
      orientation="horizontal"
      iconPlacement="outside"
      valuePosition="top"
      thickness={6}
      activeThickness={12}
      radius={40}
      restOpacity={0.7}
      fillFrom={0}
      stepSize={10}
      isStepped={false}
      ticks={false}
      thumb={false}
      growOnHover
      jumpToClick
      wheel={false}
      className="max-w-[300px]"
    />
  );
}
