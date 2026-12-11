import type { ItemMeta } from '../../types';

export default {
  name: 'image-atlas',
  title: 'Image Atlas',
  description: 'Packs a list of photos into one grid image, each cover-cropped into a tile, so a shader can sample them as a single texture.',
  kind: 'lib',
  category: 'lib',
  categories: ['lib'],
  access: 'free',
  order: 3,
  prompt: 'Import loadAtlas from @/lib/pixikit/image-atlas. loadAtlas(sources, { tileW, tileH, cols, circle }, (image, layout) => ...) draws each source cover-cropped into a tile of a grid and calls back with one image and its layout (cols, rows, count); return value cancels it. Pass the image to mountShader as a texture.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'image-atlas.ts', target: 'lib/pixikit/image-atlas.ts' }],
  props: [],
} satisfies ItemMeta;
