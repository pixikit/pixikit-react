import { PhotoTrail } from '@/components/effects/photo-trail';

const tile = (from: string, to: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="300" viewBox="0 0 240 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="240" height="300" fill="url(#g)"/><circle cx="170" cy="90" r="46" fill="rgba(255,255,255,0.35)"/><rect x="30" y="190" width="120" height="14" rx="7" fill="rgba(255,255,255,0.55)"/><rect x="30" y="216" width="80" height="14" rx="7" fill="rgba(255,255,255,0.35)"/></svg>`,
  )}`;

const IMAGES = [
  tile('#a78bfa', '#4f46e5'),
  tile('#f9a8d4', '#db2777'),
  tile('#fcd34d', '#f97316'),
  tile('#6ee7b7', '#0d9488'),
  tile('#93c5fd', '#2563eb'),
  tile('#fda4af', '#e11d48'),
];

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl border border-border bg-background">
      <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">
        Move your pointer here
      </p>
      <PhotoTrail items={IMAGES} className="bg-[#0f0e14]" />
    </div>
  );
}
