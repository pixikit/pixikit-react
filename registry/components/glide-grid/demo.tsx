import { GlideGrid } from '@/components/pixikit/glide-grid';

const PHOTOS = [
  { src: '/media/photos/bust.webp', alt: 'Marble bust of a woman against black' },
  { src: '/media/photos/market.webp', alt: 'Aerial view of a busy colourful market' },
  { src: '/media/photos/peony.webp', alt: 'Pink peony on a dark background' },
  { src: '/media/photos/persimmon.webp', alt: 'A ripe persimmon on white' },
  { src: '/media/photos/pond.webp', alt: 'Koi among lily pads in a pond' },
  { src: '/media/photos/portrait-marble.webp', alt: 'Man in a white sweater, marble-toned portrait' },
  { src: '/media/photos/portrait.webp', alt: 'Smiling man in a white sweater' },
  { src: '/media/photos/temple-winter.webp', alt: 'Wooden pavilion beside a snowy pond' },
  { src: '/media/photos/temple.webp', alt: 'Wooden pavilion among autumn maples' },
  { src: '/media/photos/tram.webp', alt: 'Yellow tram on a sunset cobbled street' },
];

export default function Demo() {
  return (
    <div className="relative h-[700px] w-full overflow-hidden">
      <GlideGrid items={PHOTOS} />
    </div>
  );
}
