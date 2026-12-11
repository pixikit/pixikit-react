import { BeforeAfter } from '@/components/effects/before-after';

export default function Demo() {
  return (
    <div className="mx-auto w-full max-w-[686px] rounded-3xl border border-border bg-card p-2">
      <BeforeAfter
        beforeImage="/media/photos/temple.webp"
        afterImage="/media/photos/temple-winter.webp"
        beforeAlt="A Japanese garden pavilion in autumn"
        afterAlt="The same pavilion under snow"
        showLabels
        labelText={{ before: 'Autumn', after: 'Winter' }}
        handleSize={36}
        autoAnimate
      />
    </div>
  );
}
