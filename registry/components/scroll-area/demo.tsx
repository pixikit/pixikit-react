'use client';

import { ScrollArea } from '@/components/pixikit/scroll-area';

const ROWS = ['Launch checklist', 'Brand review', 'Weekly digest', 'Campaign brief', 'Customer interviews', 'Pricing page copy', 'Roadmap sync', 'Onboarding emails', 'Release notes', 'Analytics audit', 'Help centre', 'Partner outreach'];

const CAMPAIGNS = [
  ['Spring launch', 'Scheduled', '12 posts', '4 platforms', '2.4k reach', 'Mia Lopez'],
  ['Product tour', 'Draft', '6 posts', '3 platforms', '1.1k reach', 'Noah Reed'],
  ['Customer stories', 'Live', '18 posts', '5 platforms', '8.7k reach', 'Ava Chen'],
  ['Holiday sale', 'Scheduled', '9 posts', '4 platforms', '3.2k reach', 'Liam Park'],
  ['Webinar series', 'Draft', '5 posts', '2 platforms', '640 reach', 'Zoe Hart'],
  ['Changelog week', 'Live', '14 posts', '6 platforms', '5.9k reach', 'Eli Stone'],
];

const COLUMNS = ['Campaign', 'Status', 'Posts', 'Platforms', 'Reach', 'Owner'];

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6 p-8 text-sm text-foreground">
      <section className="grid gap-2">
        <h3 className="m-0 text-xs font-medium text-muted-foreground">Vertical</h3>
        <ScrollArea maxHeight={200} className="rounded-xl border border-border bg-card" ariaLabel="Projects" viewportClassName="p-1">
          {ROWS.map((row) => (
            <div key={row} className="rounded-md px-3 py-2 hover:bg-muted">
              {row}
            </div>
          ))}
        </ScrollArea>
      </section>
      <section className="grid gap-2">
        <h3 className="m-0 text-xs font-medium text-muted-foreground">Horizontal</h3>
        <ScrollArea orientation="horizontal" className="rounded-xl border border-border bg-card" viewportClassName="pb-3">
          <table className="w-[56rem] border-collapse text-start">
            <thead>
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column} className="px-4 py-2 text-start text-xs font-medium text-muted-foreground">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CAMPAIGNS.slice(0, 3).map((row) => (
                <tr key={row[0]} className="border-t border-border">
                  {row.map((cell) => (
                    <td key={cell} className="px-4 py-2.5">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      </section>
      <section className="grid gap-2">
        <h3 className="m-0 text-xs font-medium text-muted-foreground">Both</h3>
        <ScrollArea orientation="both" height={180} type="auto" className="rounded-xl border border-border bg-card">
          <table className="w-[56rem] border-collapse text-start">
            <thead>
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column} className="sticky top-0 bg-card px-4 py-2 text-start text-xs font-medium text-muted-foreground">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...CAMPAIGNS, ...CAMPAIGNS].map((row, i) => (
                <tr key={i} className="border-t border-border">
                  {row.map((cell) => (
                    <td key={cell} className="px-4 py-2.5">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      </section>
    </div>
  );
}
