import { Card } from '@/components/pixikit/card';

const LINK = 'font-medium text-foreground underline underline-offset-4 outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[var(--ring)]';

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
      <Card href="#plan" padding="md" header="Whole card is a link" footer={<span className="text-muted-foreground">Opens the plan</span>}>
        <p className="m-0 text-muted-foreground">Click anywhere on this card. The focus ring shows on the card.</p>
      </Card>
      <Card onClick={() => undefined} padding="md" header="Whole card is a button">
        <p className="m-0 text-muted-foreground">Press Enter or Space when it has focus.</p>
      </Card>
      <div className="grid grid-cols-2 gap-5">
        <Card fill header="Short" footer="Footer row">
          <p className="m-0 text-muted-foreground">One line.</p>
        </Card>
        <Card fill header="Longer" footer="Footer row">
          <p className="m-0 text-muted-foreground">A card with more text, so the row is taller and both footers sit at the bottom of their cells.</p>
        </Card>
      </div>
      <Card interactive padding="md" header="Quarterly review">
        <p className="m-0 text-muted-foreground">
          Slides and notes from the planning meeting. <a href="#review" className={LINK}>Open the review</a>
        </p>
      </Card>
    </div>
  );
}
