import { OrigamiText } from '@/components/effects/origami-text';

export default function Demo() {
  return (
    <div className="flex w-full items-center justify-center px-6 py-16">
      <OrigamiText text="Design unfolds" hoverRefold />
    </div>
  );
}
