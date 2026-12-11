import { GrowCards } from '@/components/pixikit/grow-cards';

const CARDS = [
  { id: 'market', imageUrl: '/media/photos/market.webp', title: 'Night market', description: 'Stalls open as the light drops, and the lane fills with the smell of grilled fruit and the sound of coins.' },
  { id: 'pond', imageUrl: '/media/photos/pond.webp', title: 'Still pond', description: 'A flat pond holds the whole sky at dusk, broken only where a leaf lands and sends out a slow ring.' },
  { id: 'temple', imageUrl: '/media/photos/temple.webp', title: 'Temple gate', description: 'The gate stands open at dawn, its beams dark against a pale sky and the path swept clean.' },
];

export default function Demo() {
  return (
    <div className="w-full">
      <GrowCards cards={CARDS} />
    </div>
  );
}
