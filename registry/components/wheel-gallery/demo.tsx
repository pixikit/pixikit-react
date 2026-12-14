import { WheelGallery } from '@/components/pixikit/wheel-gallery';

const images = [
  '/media/photos/temple.webp',
  '/media/photos/pond.webp',
  '/media/photos/market.webp',
  '/media/photos/tram.webp',
  '/media/photos/peony.webp',
  '/media/photos/persimmon.webp',
  '/media/photos/temple-winter.webp',
  '/media/photos/portrait.webp',
];

export default function Demo() {
  return (
    <div className="w-full">
      <WheelGallery images={images} />
    </div>
  );
}
