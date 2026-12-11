import { LayerShiftCards } from '@/components/pixikit/layer-shift-cards';

const IMAGES = ['bust', 'market', 'peony', 'persimmon', 'pond', 'portrait-marble', 'portrait', 'temple-winter', 'temple', 'tram'].map((n) => `/media/photos/${n}.webp`);

export default function Demo() {
  return (
    <div className="w-full">
      <LayerShiftCards images={IMAGES} />
    </div>
  );
}
