import { RingDotCursor } from '@/components/effects/ring-dot-cursor';

const card = 'grid place-items-center border border-border bg-card text-sm text-muted-foreground';

export default function Demo() {
  return (
    <div className="relative flex h-[400px] w-full items-center justify-center gap-6 overflow-hidden rounded-xl border border-border bg-background">
      <div className={`rd-image ${card} size-44 overflow-hidden rounded-2xl`}>With Image</div>
      <div className={`rd-plain ${card} size-44 rounded-2xl`}>No Image</div>
      <div className={`rd-circle ${card} size-32 rounded-full`}>Circle</div>
      <RingDotCursor
        targets={['.rd-image', '.rd-plain', '.rd-circle']}
        images={['/media/photos/temple.webp', undefined, undefined]}
      />
    </div>
  );
}
