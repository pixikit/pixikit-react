import type { ItemMeta } from '../../types';

export default {
  name: 'hex-dots',
  title: 'Hex Dots',
  description: 'Draws a 3D scene as glowing dots on a hexagonal grid, each dot taking the light of the surface behind it, with sway, pointer lean, focus and dimming handled. The dot objects build on it.',
  kind: 'lib',
  category: 'lib',
  categories: ['lib'],
  access: 'free',
  order: 4,
  dependencies: [],
  registryDependencies: ['shader-canvas'],
  files: [{ source: 'hex-dots.ts', target: 'lib/pixikit/hex-dots.ts' }],
  props: [],
} satisfies ItemMeta;
