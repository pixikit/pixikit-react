import { StatBand } from '@/components/marketing/proof/stat-band';

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center">
      <div className="w-full">
        <StatBand heading="" layout="row" align="center" accent countOnView />
      </div>
    </div>
  );
}
