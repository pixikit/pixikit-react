import { PlusAccordion } from '@/components/pixikit/plus-accordion';

export default function Demo() {
  return (
    <div className="w-full p-8">
      <PlusAccordion
        multiple
        defaultOpen={0}
        width={600}
        paddingY={20}
        paddingX={20}
        fontSize={16}
        fontWeight={400}
        answerSize={15}
        answerGap={18}
        duration={0.4}
        iconDuration={0.3}
        icon="plus"
        iconSize={14}
        iconStroke={2}
        iconSide="right"
        hoverOpacity={0.6}
        dividers
      />
    </div>
  );
}
