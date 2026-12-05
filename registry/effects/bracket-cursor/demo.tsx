import { BracketCursor } from '@/components/effects/bracket-cursor';

export default function Demo() {
  return (
    <div className="relative grid h-[360px] w-full place-content-center justify-items-center gap-5 overflow-hidden rounded-xl bg-[#0f0e14]">
      <div
        data-cursor-label="View"
        className="cursor-target h-40 w-72 rounded-2xl bg-[radial-gradient(120%_120%_at_20%_10%,#3b5bdb,#1b2559_55%,#0b1026)]"
      />
      <div className="flex items-center gap-3">
        <button type="button" data-cursor-label="Play" className="cursor-target rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-neutral-950">
          Play
        </button>
        <button type="button" data-cursor-label="Like" className="cursor-target size-10 rounded-full border border-white/15 bg-white/5 text-white">
          ♥
        </button>
      </div>
      <BracketCursor cursorColorOnTarget="#ffffff" />
    </div>
  );
}
