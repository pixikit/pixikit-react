import { GuideLines } from '@/components/effects/guide-lines';

export default function Demo() {
  return (
    <div className="relative w-full overflow-hidden" style={{ height: 360 }}>
      <GuideLines
        className="absolute inset-0 size-full"
        width={560}
        columns={1}
        rows={1}
        inset={56}
        lineColor="var(--border)"
        lineWidth={1}
        lineStyle="solid"
        horizontal="bleed"
        dots
        dotSize={4}
        dotColor="var(--foreground)"
        dotShape="circle"
        minHeight={320}
      >
        <div className="px-8 text-center">
          <p className="text-2xl font-semibold">Every section sits on the same lines</p>
          <p className="mt-2 text-sm opacity-60">Two rails run down the page and a dot marks each crossing.</p>
        </div>
      </GuideLines>
    </div>
  );
}
