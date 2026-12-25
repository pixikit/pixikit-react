import { Button } from '@/components/pixikit/button';
import { Card } from '@/components/pixikit/card';
import { Progress } from '@/components/pixikit/progress';
import { ShotFrame } from '@/components/pixikit/shot-frame';

function Screen() {
  return (
    <div className="grid gap-4 bg-muted p-6">
      <Card header="This week">
        <div className="grid gap-3">
          <p className="m-0 text-sm text-muted-foreground">Posts scheduled across 4 accounts</p>
          <Progress value={72} />
          <div>
            <Button size="sm">Open calendar</Button>
          </div>
        </div>
      </Card>
      <Card header="Best time to post">
        <p className="m-0 text-sm text-muted-foreground">Tuesday at 9:00, Thursday at 12:30, Saturday at 10:00.</p>
      </Card>
    </div>
  );
}

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6 p-6">
      <ShotFrame label="The FoPost weekly plan" zoom={0.6} height={220}>
        <Screen />
      </ShotFrame>
      <ShotFrame label="A closer look at the first card" zoom={1.4} offsetX={10} offsetY={10} height={180} radius={20}>
        <Screen />
      </ShotFrame>
      <ShotFrame interactive label="The weekly plan, usable" zoom={0.8} height={240}>
        <Screen />
      </ShotFrame>
    </div>
  );
}
