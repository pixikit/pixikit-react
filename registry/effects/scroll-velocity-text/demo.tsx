import { ScrollVelocityText } from '@/components/effects/scroll-velocity-text';

export default function Demo() {
  return (
    <div className="flex w-full flex-col justify-center overflow-hidden py-16">
      <ScrollVelocityText texts={['Keep moving', 'Scroll down']} fontSize={80} fontWeight={700} />
    </div>
  );
}
