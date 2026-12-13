import { CardRing } from '@/components/pixikit/card-ring';

const CARDS = [
  { id: 0, image: '/media/photos/bust.webp', alt: 'Marble bust of a woman against black', content: 1 },
  { id: 1, image: '/media/photos/market.webp', alt: 'Aerial view of a busy colourful market', content: 2 },
  { id: 2, image: '/media/photos/peony.webp', alt: 'Pink peony on a dark background', content: 3 },
  { id: 3, image: '/media/photos/persimmon.webp', alt: 'A ripe persimmon on white', content: 4 },
  { id: 4, image: '/media/photos/pond.webp', alt: 'Koi among lily pads in a pond', content: 5 },
  { id: 5, image: '/media/photos/portrait-marble.webp', alt: 'Man in a white sweater, marble-toned portrait', content: 6 },
  { id: 6, image: '/media/photos/portrait.webp', alt: 'Smiling man in a white sweater', content: 7 },
  { id: 7, image: '/media/photos/temple-winter.webp', alt: 'Wooden pavilion beside a snowy pond', content: 8 },
  { id: 8, image: '/media/photos/temple.webp', alt: 'Wooden pavilion among autumn maples', content: 9 },
  { id: 9, image: '/media/photos/tram.webp', alt: 'Yellow tram on a sunset cobbled street', content: 10 },
];

export default function Demo() {
  return (
    <div className="w-full">
      <CardRing cards={CARDS} />
    </div>
  );
}
