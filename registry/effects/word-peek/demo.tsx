import { WordPeek } from '@/components/effects/word-peek';

export default function Demo() {
  return (
    <WordPeek
      className="mx-auto max-w-3xl py-24 text-center text-3xl"
      content="Notes from a slow year: a tram ride in Lisbon, a quiet garden in Kyoto and a morning market in Oaxaca."
      targets={[
        { text: 'Lisbon', image: '/media/photos/tram.webp', alt: 'A yellow tram on a hillside street at golden hour' },
        { text: 'Kyoto', image: '/media/photos/temple.webp', alt: 'A garden pavilion by a pond in autumn' },
        { text: 'Oaxaca', image: '/media/photos/market.webp', alt: 'A dense, colourful market seen from above' },
      ]}
    />
  );
}
