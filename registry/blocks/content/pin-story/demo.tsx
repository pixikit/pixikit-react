import { ScrollArea } from '@/components/pixikit/scroll-area';
import { PinStory } from '@/components/marketing/content/pin-story';

export default function Demo() {
  return (
    <ScrollArea className="mx-auto h-[560px] w-full overflow-hidden rounded-xl border border-border bg-background">
      <PinStory
        heading="From first draft to final check"
        lead="Four short chapters that follow one piece of work from start to finish."
        side="right"
        scrollTarget="parent"
        progress
      />
    </ScrollArea>
  );
}
