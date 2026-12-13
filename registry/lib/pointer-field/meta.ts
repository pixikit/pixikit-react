import type { ItemMeta } from '../../types';

export default {
  name: 'pointer-field',
  title: 'Pointer Field',
  description: 'Helpers for cursor effects: pointer tracking in a container or the page, canvas fitting, an idle ghost pointer, an animation loop that sleeps, colour parsing and dark-backdrop detection.',
  kind: 'lib',
  category: 'lib',
  categories: ['lib'],
  access: 'free',
  order: 3,
  prompt: 'Import from @/lib/pixikit/pointer-field. trackPointer(el, scope, { enter, move, down, up, leave }) reports pointer positions local to el (or the viewport for scope "page") and ends touch presses with leave. fitCanvas(canvas, scope, maxDpr) sizes a canvas. createLoop(tick) runs requestAnimationFrame only while tick returns true and the item is visible. createAutoplay() yields a wandering ghost pointer while the real one is away. toRgb(css, el) parses any CSS colour. backdropIsDark(el) tells whether the page behind an element is dark.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'pointer-field.ts', target: 'lib/pixikit/pointer-field.ts' }],
  props: [],
} satisfies ItemMeta;
