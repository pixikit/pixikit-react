import type { ItemMeta } from '../../types';

export default {
  name: 'shader-canvas',
  title: 'Shader Canvas',
  description: 'Draws a fragment shader over a canvas with no library: resizing, pausing off screen, reduced motion, the pointer and image textures are handled.',
  kind: 'lib',
  category: 'lib',
  categories: ['lib'],
  access: 'free',
  order: 1,
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'shader-canvas.ts', target: 'lib/pixikit/shader-canvas.ts' }],
  props: [],
} satisfies ItemMeta;
