import { DocScan } from '@/components/marketing/illustrations/doc-scan';

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center justify-center px-4 py-12">
      <div className="w-full">
        <DocScan
          title="Tax invoice"
          doneLabel="All fields read"
          autoplay
          loop
          speed={1}
          height={360}
          width={560}
          replayLabel="Replay"
        />
      </div>
    </div>
  );
}
