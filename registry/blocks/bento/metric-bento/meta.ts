import type { ItemMeta } from '../../../types';

export default {
  name: 'bento-metric-bento',
  title: 'Metric Bento',
  label: 'Metric Bento',
  description: 'A bento grid of number-led tiles for a by-the-numbers section: rolling numbers and small charts that draw themselves, replay on hover and can be read point by point.',
  kind: 'block',
  category: 'bento',
  categories: ['bento'],
  access: 'free',
  order: 1,
  prompt: "Use <MetricBento /> for a by-the-numbers section with four to eight tiles. Each tile has a label, a numeric value, optional prefix, suffix, decimals and note, and a chart: 'spark' (a line over time), 'bars', 'ring' or 'dots' (both read value as a percent) or 'none'. Pass `series` for the points of spark and bars. Set span to 'wide' or 'tall' on one or two tiles to make the grid uneven. Numbers roll up from 0 when a tile scrolls into view unless countOnView is off. Use only real figures.",
  thumb: {
    script: [
      { type: 'move', from: [50, 95], to: [30, 55], ms: 600 },
      { type: 'move', from: [30, 55], to: [45, 58], ms: 500 },
      { type: 'wait', ms: 900 },
      { type: 'move', from: [45, 58], to: [78, 52], ms: 600 },
      { type: 'wait', ms: 1100 },
      { type: 'move', from: [78, 52], to: [99, 1], ms: 400 },
    ],
  },
  dependencies: [],
  registryDependencies: ['rolling-number'],
  files: [
    {
      source: 'metric-bento.tsx',
      target: 'components/marketing/bento/metric-bento.tsx',
    },
  ],
  component: 'MetricBento',
  props: [
    {
      name: 'heading',
      type: 'string',
      optional: true,
      description: 'The heading above the grid. Leave empty for none.',
      default: 'By the numbers',
      control: { type: 'text' },
    },
    {
      name: 'lead',
      type: 'string',
      optional: true,
      description: 'The line under the heading. Leave empty for none.',
      default: 'A snapshot of how the platform is used.',
      control: { type: 'text' },
    },
    {
      name: 'tiles',
      type: 'MetricBentoTile[]',
      optional: true,
      description: 'The tiles, in reading order.',
      defaultCode: 'DEFAULT_TILES',
      control: null,
    },
    {
      name: 'countOnView',
      type: 'boolean',
      optional: true,
      description: 'Rolls each number up from 0 the first time its tile scrolls into view.',
      default: true,
      control: { type: 'switch' },
    },
    { name: 'className', type: 'string', optional: true, control: null },
  ],
} satisfies ItemMeta;
