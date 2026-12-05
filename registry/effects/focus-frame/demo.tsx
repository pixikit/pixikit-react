import { FocusFrame } from '@/components/effects/focus-frame';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center justify-center p-10">
      <FocusFrame
        sentence="True Focus"
        focusStyle="brackets"
        borderColor="var(--primary)"
        glowColor="transparent"
        focusScale={1}
        blurAmount={5}
        unfocusedOpacity={1}
        easing="smooth"
        order="sequential"
        manualMode={false}
        animationDuration={0.5}
        pauseBetweenAnimations={1}
        cornerSize={16}
        borderWidth={3}
        className="text-5xl font-bold tracking-tight"
      />
    </div>
  );
}
