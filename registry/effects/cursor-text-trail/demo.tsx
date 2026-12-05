import { CursorTextTrail } from '@/components/effects/cursor-text-trail';

export default function Demo() {
  return (
    <CursorTextTrail text="Hello" className="h-[392px]">
      <p className="absolute inset-x-0 bottom-6 text-center text-sm text-muted-foreground">Move around</p>
    </CursorTextTrail>
  );
}
