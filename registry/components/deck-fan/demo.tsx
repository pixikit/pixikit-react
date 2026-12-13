import { DeckFan } from '@/components/pixikit/deck-fan';

const CARDS = [
  { src: '/media/photos/temple.webp', alt: 'Wooden pavilion among autumn maples' },
  { src: '/media/photos/tram.webp', alt: 'Yellow tram on a sunset cobbled street' },
  { src: '/media/photos/pond.webp', alt: 'Koi among lily pads in a pond' },
  { src: '/media/photos/peony.webp', alt: 'Pink peony on a dark background' },
  { src: '/media/photos/persimmon.webp', alt: 'A ripe persimmon on white' },
  { src: '/media/photos/market.webp', alt: 'Aerial view of a busy colourful market' },
  { src: '/media/photos/temple-winter.webp', alt: 'Wooden pavilion beside a snowy pond' },
];

export default function Demo() {
  return (
    <div className="w-full">
      <DeckFan cards={CARDS} />
    </div>
  );
}
