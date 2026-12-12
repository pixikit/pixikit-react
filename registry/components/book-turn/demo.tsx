import { BookTurn } from '@/components/pixikit/book-turn';

const photos = ['bust', 'market', 'peony', 'persimmon', 'pond', 'portrait-marble', 'portrait', 'temple-winter', 'temple', 'tram'];
const alts = ['A marble bust', 'A busy market', 'A peony in bloom', 'Persimmons on a branch', 'A still pond', 'A marble portrait', 'A portrait', 'A temple in winter', 'A temple', 'A tram in the street'];
const pages = Array.from({ length: 5 }, (_, i) => ({
  front: `/media/photos/${photos[i * 2]}.webp`,
  back: `/media/photos/${photos[i * 2 + 1]}.webp`,
  alt: alts[i * 2],
}));

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center justify-center">
      <BookTurn pages={pages} />
    </div>
  );
}
