import { StepTrack } from '@/components/marketing/steps/step-track';

export default function Demo() {
  return (
    <StepTrack
      eyebrow="How it works"
      heading="Go from idea to live in three steps"
      lead="Connect your tools, tune the details and publish when you are ready."
      steps={[
        { title: 'Connect', text: 'Link the tools you already use. There is nothing to install and nothing to move.' },
        { title: 'Set up', text: 'Choose the options that fit your team. The defaults work well to start with.' },
        { title: 'Publish', text: 'Review the result, press publish and share the link with your team.' },
      ]}
      orientation="auto"
      autoplay
      interval={3200}
      loop
    />
  );
}
