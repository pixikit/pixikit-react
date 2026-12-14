import type { ItemMeta } from '../../types';

export default {
  name: 'wire-3d',
  title: 'Wire 3D',
  description: 'Draws a 3D line scene on a canvas in orthographic view: back edges dotted, corner markers in an accent colour, lines brightening on hover or when active, paused offscreen and while still. The wire effects build on it.',
  kind: 'lib',
  category: 'lib',
  categories: ['lib'],
  access: 'free',
  order: 5,
  dependencies: [],
  registryDependencies: ['shader-canvas'],
  files: [{ source: 'wire-3d.ts', target: 'lib/pixikit/wire-3d.ts' }],
  props: [],
} satisfies ItemMeta;
