import { Step, StepFlow } from '@/components/pixikit/step-flow';

export default function Demo() {
  return (
    <StepFlow
      initialStep={1}
      indicator="numbers"
      orientation="horizontal"
      transition="slide"
      accentColor="#f4f4f5"
      width={440}
      radius={24}
      backButtonText="Back"
      nextButtonText="Continue"
      completeButtonText="Complete"
      frame
      linear={false}
      disableStepIndicators={false}
      showFooter
    >
      <Step title="Welcome">
        <h3 className="m-0 text-[17px] font-semibold">Welcome aboard</h3>
        <p className="mb-0 mt-1.5 text-[13.5px] opacity-60">Set up your workspace in a few quick steps. It only takes a minute.</p>
      </Step>
      <Step title="Plan">
        <h3 className="m-0 text-[17px] font-semibold">Choose a plan</h3>
        <p className="mb-0 mt-1.5 text-[13.5px] opacity-60">Start on the free plan. You can change this at any time.</p>
      </Step>
      <Step title="Profile">
        <h3 className="m-0 text-[17px] font-semibold">Tell us about you</h3>
        <p className="mb-0 mt-1.5 text-[13.5px] opacity-60">A name and a photo help your team recognize you.</p>
      </Step>
      <Step title="Review">
        <h3 className="m-0 text-[17px] font-semibold">Ready to go</h3>
        <p className="mb-0 mt-1.5 text-[13.5px] opacity-60">Check the details, then finish the setup.</p>
      </Step>
    </StepFlow>
  );
}
