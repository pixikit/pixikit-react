import { PaperFolder } from '@/components/pixikit/paper-folder';

export default function Demo() {
  return (
    <div className="grid min-h-[520px] place-items-end justify-center p-10 pb-14">
      <PaperFolder size={1.3} label="Projects" />
    </div>
  );
}
