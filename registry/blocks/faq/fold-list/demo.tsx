import { FoldList } from '@/components/marketing/faq/fold-list';

export default function Demo() {
  return (
    <FoldList
      eyebrow="FAQ"
      heading="Questions, answered"
      lead="Short answers to what people ask us most."
      multiple={false}
      defaultOpen={0}
      searchable
      searchPlaceholder="Search questions"
      emptyText="No question matches"
      countLabel="Questions: {n}"
      layout="split"
      numbered={false}
    />
  );
}
