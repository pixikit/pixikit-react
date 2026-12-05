import { ExtrudeText } from '@/components/effects/extrude-text';

export default function Demo() {
  return (
    <div className="flex w-full items-center justify-center px-6 py-16">
      <ExtrudeText text="Elevate" hoverPush={0.5} />
    </div>
  );
}
