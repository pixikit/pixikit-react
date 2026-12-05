import type { ItemMeta } from '../../types';

export default {
  name: 'cursor-text-trail',
  title: 'Cursor Text Trail',
  description: 'A trail of text or emoji behind the pointer: copies stamped along its path, a chain that follows like a snake, or the letters laid along the path as a ribbon. Copies turn to face the movement, shrink and fade toward the end and pull back in when the pointer stops.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 164,
  thumb: {
    props: { className: 'h-80' },
    script: [
      { type: 'move', from: [12, 30], to: [50, 62], ms: 700 },
      { type: 'move', from: [50, 62], to: [88, 34], ms: 700 },
      { type: 'wait', ms: 600 }
    ]
  },
  prompt: 'Wrap an area: <CursorTextTrail text="Hello" className="h-80">...</CursorTextTrail>. mode is stamp (copies left along the path), chain (copies follow each other) or ribbon (letters along the path). spacing is the distance between copies and maxPoints the most shown. shrink and fade taper the trail, smoothing softens the path. followMouseDirection turns copies to the movement, keepUpright stops them going upside down, randomFloat adds sway, popIn an overshoot. exitDuration and removalInterval set how the trail clears once the pointer stops.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'cursor-text-trail.tsx', target: 'components/effects/cursor-text-trail.tsx' }],
  component: 'CursorTextTrail',
  props: [
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The text or emoji the trail is made of.',
      default: 'Hello',
      control: { type: 'text' }
    },
    {
      name: 'mode',
      type: '\'stamp\' | \'chain\' | \'ribbon\'',
      optional: true,
      description: 'Stamp leaves copies along the path, chain makes copies follow each other like a snake, ribbon lays the letters along the path.',
      default: 'stamp',
      control: { type: 'select', options: ['stamp', 'chain', 'ribbon'] }
    },
    {
      name: 'spacing',
      type: 'number',
      optional: true,
      description: 'The distance between copies, in pixels. In ribbon mode, extra space between letters.',
      default: 88,
      control: {type: 'slider', min: 0, max: 200, step: 1, unit: 'px'}
    },
    {
      name: 'maxPoints',
      type: 'number',
      optional: true,
      description: 'The most copies shown at once in stamp and chain modes.',
      default: 7,
      control: {type: 'slider', min: 1, max: 30, step: 1}
    },
    {
      name: 'color',
      type: 'string',
      optional: true,
      description: 'The colour of the text.',
      default: 'currentColor',
      control: { type: 'color' }
    },
    {
      name: 'fontSize',
      type: 'number',
      optional: true,
      description: 'The font size, in pixels.',
      default: 28,
      control: {type: 'slider', min: 12, max: 72, step: 1, unit: 'px'}
    },
    {
      name: 'fontWeight',
      type: 'number | string',
      optional: true,
      description: 'The font weight.',
      default: 600,
      control: {type: 'slider', min: 100, max: 900, step: 100}
    },
    {
      name: 'fontFamily',
      type: 'string',
      optional: true,
      description: 'The font family.',
      default: 'inherit',
      control: { type: 'text' }
    },
    {
      name: 'shrink',
      type: 'number',
      optional: true,
      description: 'How much smaller the trail gets toward its end, 0 to 1.',
      default: 0.5,
      control: {type: 'slider', min: 0, max: 1, step: 0.05}
    },
    {
      name: 'fade',
      type: 'number',
      optional: true,
      description: 'How much the trail fades toward its end, 0 to 1.',
      default: 0.6,
      control: {type: 'slider', min: 0, max: 1, step: 0.05}
    },
    {
      name: 'smoothing',
      type: 'number',
      optional: true,
      description: 'Softens the path the trail follows, 0 to 1. Higher values lag a little behind the pointer.',
      default: 0.3,
      control: {type: 'slider', min: 0, max: 1, step: 0.05}
    },
    {
      name: 'followMouseDirection',
      type: 'boolean',
      optional: true,
      description: 'Turns the text to face the direction the pointer moves.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'randomFloat',
      type: 'boolean',
      optional: true,
      description: 'Lets stamped copies sway gently, and makes chains and ribbons ripple.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'popIn',
      type: 'boolean',
      optional: true,
      description: 'Makes new copies pop in with a little overshoot.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'keepUpright',
      type: 'boolean',
      optional: true,
      description: 'Keeps copies from turning upside down when the pointer moves left.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'exitDuration',
      type: 'number',
      optional: true,
      description: 'How long a stamped copy takes to shrink away, in seconds.',
      default: 0.5,
      control: {type: 'slider', min: 0.1, max: 2, step: 0.05, unit: 's'}
    },
    {
      name: 'removalInterval',
      type: 'number',
      optional: true,
      description: 'How quickly the trail pulls back once the pointer stops, in milliseconds per copy.',
      default: 30,
      control: {type: 'slider', min: 5, max: 200, step: 5, unit: 'ms'}
    },
    {
      name: 'hideCursor',
      type: 'boolean',
      optional: true,
      description: 'Hides the system cursor over the element.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'children',
      type: 'ReactNode',
      optional: true,
      description: 'Content shown inside the area, under the trail.',
      control: null
    },
    {
      name: 'className',
      type: 'string',
      optional: true,
      control: null
    },
    {
      name: 'style',
      type: 'CSSProperties',
      optional: true,
      control: null
    }
  ]
} satisfies ItemMeta;
