import type { ItemMeta } from '../../types';

export default {
  name: 'tab-fit',
  title: 'Tab Fit',
  description: 'Keeps a row of tabs on one line. It folds the parts you mark first, then says which tabs belong in a More menu.',
  kind: 'lib',
  category: 'lib',
  categories: ['lib'],
  access: 'free',
  order: 6,
  prompt: 'Import useTabFit from @/lib/pixikit/tab-fit. Give it refs to the row and to the role="tablist" element, the number of tabs, the open index and a shape string that changes with the labels. Render the tabs in shown, put those in rest in a Menu labelled More, and hide elements marked data-fold as fold says. The open tab always stays in the row.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'tab-fit.ts', target: 'lib/pixikit/tab-fit.ts' }],
  props: [],
} satisfies ItemMeta;
