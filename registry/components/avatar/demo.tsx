'use client';

import { Avatar } from '@/components/pixikit/avatar';

const PHOTO =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='%23cbd5e1'/><circle cx='32' cy='25' r='11' fill='%2394a3b8'/><path d='M10 64c2-14 12-22 22-22s20 8 22 22z' fill='%2394a3b8'/></svg>";

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-xl gap-6 p-8">
      <div className="flex flex-wrap items-end gap-4">
        {[24, 32, 40, 56, 72].map((size) => (
          <Avatar key={size} name="Maya Lindqvist" src={PHOTO} size={size} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name="Tomas Brandt" size={48} shape="circle" />
        <Avatar name="Ines Okafor" size={48} shape="rounded" />
        <Avatar name="Kenji Aoki" size={48} shape="rounded" />
        <Avatar name="Ravi Menon" src="https://example.invalid/missing.png" size={48} />
        <Avatar size={48} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name="Maya Lindqvist" src={PHOTO} size={48} status="online" pulse />
        <Avatar name="Tomas Brandt" size={48} status="away" />
        <Avatar name="Ines Okafor" size={48} status="busy" statusPosition="top" />
        <Avatar name="Kenji Aoki" size={48} shape="rounded" status="offline" />
        <Avatar name="Lena Moreau" size={72} status="online" />
      </div>
    </div>
  );
}
