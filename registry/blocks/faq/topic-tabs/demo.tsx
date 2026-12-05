import { TopicTabs } from '@/components/marketing/faq/topic-tabs';

export default function Demo() {
  return (
    <TopicTabs
      heading="Answers by topic"
      lead="Pick a topic to see its questions."
      defaultTopic={0}
    />
  );
}
