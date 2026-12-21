import type { ItemMeta } from '../../types';

export default {
  name: 'nav-tree',
  title: 'Nav Tree',
  description: 'Helpers for a nested navigation list: which item the current path names, the path down to it, and the counts and dots a closed section shows. The shells build on it.',
  kind: 'lib',
  category: 'lib',
  categories: ['lib'],
  access: 'free',
  order: 9,
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'nav-tree.ts', target: 'lib/pixikit/nav-tree.ts' }],
  props: [],
} satisfies ItemMeta;
