import type { ItemMeta } from '../../types';

export default {
  name: 'glyph-canvas',
  title: 'Glyph Canvas',
  description: 'Draws a field of glyphs on a 2D canvas with no library: glyph atlases, colour ramps, bloom, noise, presets, resizing, pausing off screen, reduced motion and the pointer are handled.',
  kind: 'lib',
  category: 'lib',
  categories: ['lib'],
  access: 'free',
  order: 2,
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'glyph-canvas.ts', target: 'lib/pixikit/glyph-canvas.ts' }],
  props: [],
} satisfies ItemMeta;
