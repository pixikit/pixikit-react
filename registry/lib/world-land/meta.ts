import type { ItemMeta } from '../../types';

export default {
  name: 'world-land',
  title: 'World Land',
  description: 'A one-degree land mask of the world and a list of large cities, for dotted maps and globes.',
  kind: 'lib',
  category: 'lib',
  categories: ['lib'],
  access: 'free',
  order: 3,
  prompt: 'Import from @/lib/pixikit/world-land. isLand(lon, lat) tells whether a point is on land (degrees). WORLD_CITIES is a list of { id, label, lon, lat }.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'world-land.ts', target: 'lib/pixikit/world-land.ts' }],
  props: [],
} satisfies ItemMeta;
