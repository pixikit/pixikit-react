import type { ItemMeta } from '../../types';

// A worked example of the format. Props were written by
// `node scripts/extract-props.mjs status-dot.tsx`, then the controls chosen by hand.
export default {
  name: 'status-dot',
  title: 'Status dot',
  description: "A colored dot and a word: someone's or something's state at a glance.",
  kind: 'component',
  category: 'feedback',
  categories: ['feedback'],
  access: 'free',
  order: 0,
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'status-dot.tsx', target: 'components/pixikit/status-dot.tsx' }],
  component: 'StatusDot',
  props: [
    {
      name: 'status',
      type: "'online' | 'away' | 'offline'",
      optional: true,
      default: 'online',
      description: 'What the dot says.',
      control: { type: 'select', options: ['online', 'away', 'offline'] },
    },
    {
      name: 'label',
      type: 'string',
      description: 'The words beside the dot; screen readers read them too.',
      control: { type: 'text' },
    },
    {
      name: 'pulse',
      type: 'boolean',
      optional: true,
      default: false,
      description: 'A ring that grows and fades, for a live state.',
      control: { type: 'switch' },
    },
    {
      name: 'size',
      type: 'number',
      optional: true,
      default: 8,
      description: "The dot's size in pixels.",
      control: { type: 'slider', min: 4, max: 24, step: 1, unit: 'px' },
    },
    { name: 'className', type: 'string', optional: true, control: null },
  ],
} satisfies ItemMeta;
