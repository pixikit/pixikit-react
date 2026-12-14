import { CharTail } from '@/components/effects/char-tail';

export default function Demo() {
  return (
    <CharTail className="dark grid h-[360px] w-full place-items-center rounded-xl border border-border bg-background">
      <p className="text-4xl font-semibold tracking-tight text-foreground select-none">MOVE CURSOR</p>
    </CharTail>
  );
}
