import { FluidButton } from '@/components/pixikit/fluid-button';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 p-10">
      <FluidButton
        variant="fill"
        hoverEffect="swap"
        colors={['#02defc', '#7ffe00', '#fdf301', '#f66315', '#fc0197', '#fe9efb']}
        borderWidth={2}
        blobSize={100}
        blur={12}
        range={100}
        speed={2}
        hoverDuration={0.5}
        height={46}
        paddingX={25}
        radius={25}
        fontSize={15}
        sheen
        label="Join us"
      />
      <FluidButton variant="border" label="Get pro" />
      <FluidButton variant="outline" label="Sign in" />
    </div>
  );
}
