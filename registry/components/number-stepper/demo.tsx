import { NumberStepper } from '@/components/pixikit/number-stepper';

export default function Demo() {
  return (
    <div className="flex flex-col items-center gap-3 p-12">
      <span className="text-sm font-medium text-foreground">Connected social accounts</span>
      <NumberStepper
        defaultValue={4}
        min={1}
        max={100}
        step={1}
        size="md"
        ariaLabel="Connected social accounts"
        decreaseLabel="One account fewer"
        increaseLabel="One account more"
      />
    </div>
  );
}
