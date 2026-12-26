import { ScrollArea } from '@/components/pixikit/scroll-area';
import { PillHeader } from '@/components/marketing/navigation/pill-header';

const BLOCKS = [0, 1, 2, 3];

export default function Demo() {
  return (
    <ScrollArea className="h-[520px] w-full overflow-hidden rounded-xl border border-border bg-background text-foreground" viewportClassName="relative">
      <PillHeader
        brandHref="/"
        scrollTarget="parent"
        shrinkAt={24}
        hideOnScroll={false}
        menuLabel="Open menu"
        closeLabel="Close menu"
      />
      <main className="mx-auto flex max-w-3xl flex-col gap-10 px-6 pb-24 pt-16">
        {BLOCKS.map((n) => (
          <section key={n} className="flex flex-col gap-4">
            <div className="h-5 w-2/5 rounded-full bg-muted" />
            <div className="h-3 w-4/5 rounded-full bg-muted" />
            <div className="h-3 w-3/5 rounded-full bg-muted" />
            <div className="grid grid-cols-3 gap-4">
              <div className="h-32 rounded-xl bg-muted" />
              <div className="h-32 rounded-xl bg-muted" />
              <div className="h-32 rounded-xl bg-muted" />
            </div>
          </section>
        ))}
      </main>
    </ScrollArea>
  );
}
