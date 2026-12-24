import { SnowDrift } from '@/components/effects/snow-drift';
import { Button } from '@/components/pixikit/button';
import { Textarea } from '@/components/pixikit/textarea';

export default function Demo() {
  return (
    <SnowDrift className="grid h-[520px] w-full place-items-center rounded-xl border border-border bg-background px-6">
      <div className="grid w-full max-w-xl justify-items-center gap-10">
        <h2 className="text-center text-3xl font-semibold tracking-tight text-foreground">What are we posting today?</h2>
        <div data-ledge className="w-full rounded-lg">
          <Textarea label="Post" labelStyle="hidden" placeholder="Write a post for FoPost" rows={4} resize="none" />
        </div>
        <Button data-ledge size="lg">Schedule post</Button>
      </div>
    </SnowDrift>
  );
}
