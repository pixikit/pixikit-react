import { IconCell } from '@/components/pixikit/icon-cell';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center justify-center p-10">
      <IconCell
        label="Star"
        tag="Free"
        showAdd
        size={118}
        iconSize={36}
        hoverScale={1.1}
        radius={0}
        bordered
        corners
        cornerStyle="dot"
        cornerSize={5}
        cornerInset={6}
        cornerWidth={1.5}
        duration={0.2}
      />
      <IconCell label="Star, picked" tag="Pro" selected className="-ml-px" />
      <IconCell label="Star, plain" tag="" showAdd={false} className="-ml-px" />
      <IconCell label="Star, display only" interactive={false} showLabel className="-ml-px" />
    </div>
  );
}
