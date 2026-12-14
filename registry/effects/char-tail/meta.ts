import type { ItemMeta } from '../../types';

export default {
  name: 'char-tail',
  title: 'Char Tail',
  description: 'A trail of characters painted on a grid behind the pointer: cells light up under it, each showing one of your characters, and vanish after a moment, with optional glow and colour splitting.',
  kind: 'effect',
  category: 'interaction',
  categories: ['interaction'],
  access: 'free',
  order: 896,
  prompt: 'Wrap an area: <CharTail className="h-96">...</CharTail>; cells light up on a grid under the pointer and never take clicks. size is the cell in pixels, spread the brush size, persistence the seconds a cell stays lit and opacity the strength. color paints the characters, backgroundColor the lit cells, characters is the string each cell picks one from at random (a space leaves a cell empty). enableFade dims cells as they go; enableBloom adds a glow (bloomStrength, bloomRadius); enableChromaticAberration splits the colours apart by chromaticAberrationOffset of the width.',
  thumb: {
    demo: true,
    script: [
      { type: 'move', from: [12, 30], to: [50, 62], ms: 700 },
      { type: 'move', from: [50, 62], to: [88, 34], ms: 700 },
      { type: 'wait', ms: 500 }
    ]
  },
  dependencies: [],
  registryDependencies: ['pointer-field'],
  files: [{ source: 'char-tail.tsx', target: 'components/effects/char-tail.tsx' }],
  component: 'CharTail',
  props: [
    {
      name: 'size',
      type: 'number',
      optional: true,
      description: 'Size of the grid cells, in pixels.',
      default: 40,
      control: { type: 'slider', min: 10, max: 100, step: 1, unit: 'px' }
    },
    {
      name: 'color',
      type: 'string',
      optional: true,
      description: 'Colour of the characters.',
      default: '#00ff00',
      control: { type: 'color' }
    },
    {
      name: 'backgroundColor',
      type: 'string',
      optional: true,
      description: 'Colour of the active cells.',
      default: '#ffffff',
      control: { type: 'color' }
    },
    {
      name: 'enableFade',
      type: 'boolean',
      optional: true,
      description: 'Fades the cells out one by one; off keeps them solid until they vanish.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'spread',
      type: 'number',
      optional: true,
      description: 'Brush size: how far from the pointer cells light up.',
      default: 20,
      control: { type: 'slider', min: 1, max: 20, step: 1 }
    },
    {
      name: 'persistence',
      type: 'number',
      optional: true,
      description: 'Seconds a cell stays lit.',
      default: 2,
      control: { type: 'slider', min: 0.1, max: 5, step: 0.1, unit: 's' }
    },
    {
      name: 'opacity',
      type: 'number',
      optional: true,
      description: 'Opacity of the whole trail.',
      default: 1,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 }
    },
    {
      name: 'enableBloom',
      type: 'boolean',
      optional: true,
      description: 'Adds a soft glow around the lit cells.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'bloomStrength',
      type: 'number',
      optional: true,
      description: 'How strong the glow is.',
      default: 2,
      control: { type: 'slider', min: 0, max: 10, step: 0.1 }
    },
    {
      name: 'bloomRadius',
      type: 'number',
      optional: true,
      description: 'How far the glow spreads, 0 to 1 of a cell.',
      default: 0.4,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 }
    },
    {
      name: 'enableChromaticAberration',
      type: 'boolean',
      optional: true,
      description: 'Splits the colours apart at the edges.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'chromaticAberrationOffset',
      type: 'number',
      optional: true,
      description: 'How far the colours split, as a share of the width.',
      default: 0.005,
      control: { type: 'slider', min: 0, max: 0.05, step: 0.001 }
    },
    {
      name: 'characters',
      type: 'string',
      optional: true,
      description: 'The characters a cell can show; each cell picks one at random.',
      default: '✶✷$☺✦☉∗ϟ▵.;.',
      control: { type: 'text' }
    },
    { name: 'children', type: 'ReactNode', optional: true, control: null },
    { name: 'className', type: 'string', optional: true, control: null },
    { name: 'style', type: 'CSSProperties', optional: true, control: null },
  ],
} satisfies ItemMeta;
