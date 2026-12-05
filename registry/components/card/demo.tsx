import { Card } from '@/components/pixikit/card';

const LINK = 'font-medium text-foreground underline underline-offset-4 outline-none';

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-xl gap-5 p-8">
      <Card
        tone="plain"
        padding="md"
        header="Team plan"
        footer={<span className="text-muted-foreground">Renews on 14 March</span>}
        footerTone="muted"
      >
        <p className="m-0 text-muted-foreground">Up to twelve seats, shared folders and a weekly summary for everyone.</p>
      </Card>
      <Card tone="muted" padding="lg">
        <p className="m-0 text-muted-foreground">A muted card is a well. Use it for notes, code or anything that should sit back from the page.</p>
      </Card>
      <Card interactive padding="md" header="Quarterly review">
        <p className="m-0 text-muted-foreground">
          Slides and notes from the planning meeting. <a href="#review" className={LINK}>Open the review</a>
        </p>
      </Card>
    </div>
  );
}
