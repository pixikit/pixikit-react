import { LensText } from '@/components/effects/lens-text';

export default function Demo() {
  return (
    <div className="flex w-full items-center justify-center overflow-hidden px-6 py-20">
      <LensText text="Bend the moment" fontSize={116} chromatic={0.35} />
    </div>
  );
}
