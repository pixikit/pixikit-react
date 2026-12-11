import { SomersaultCarousel } from '@/components/pixikit/somersault-carousel';

const ITEMS = [
  { src: '/media/photos/bust.webp', alt: 'A marble bust against a plain wall', title: 'Marble Bust' },
  { src: '/media/photos/market.webp', alt: 'Stalls at a market lit for the evening', title: 'Night Market' },
  { src: '/media/photos/peony.webp', alt: 'A peony in full bloom', title: 'Peony' },
  { src: '/media/photos/persimmon.webp', alt: 'Persimmons on a branch', title: 'Persimmon' },
  { src: '/media/photos/pond.webp', alt: 'A still pond at dusk', title: 'Still Pond' },
  { src: '/media/photos/portrait-marble.webp', alt: 'A portrait beside a marble wall', title: 'Marble Portrait' },
  { src: '/media/photos/portrait.webp', alt: 'A studio portrait', title: 'Portrait' },
  { src: '/media/photos/temple-winter.webp', alt: 'A temple roof under snow', title: 'Winter Temple' },
  { src: '/media/photos/temple.webp', alt: 'The gate of a temple', title: 'Temple Gate' },
  { src: '/media/photos/tram.webp', alt: 'A tram on a city street', title: 'Tram Line' },
];

export default function Demo() {
  return (
    <div className="w-full py-8">
      <SomersaultCarousel items={ITEMS} />
    </div>
  );
}
