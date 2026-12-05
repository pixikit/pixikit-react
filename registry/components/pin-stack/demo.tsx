import { PinStack } from '@/components/pixikit/pin-stack';

export default function Demo() {
  return (
    <div className="w-full">
      <PinStack itemDistance={40} itemStackDistance={22} stackPosition="12%" dimAmount={0.25} />
    </div>
  );
}
