import { RippleText } from '@/components/effects/ripple-text';

export default function Demo() {
  return (
    <div className="w-full py-8">
      <RippleText
        text="FoPost"
        color="currentColor"
        rippleColor="#7c3aed"
        dotSize={4}
        spacing={6}
        dotShape="mixed"
        restOpacity={0.92}
        field="even"
        damping={0.965}
        width={720}
        height={280}
        fontFamily="inherit"
        fontWeight={800}
      />
    </div>
  );
}
