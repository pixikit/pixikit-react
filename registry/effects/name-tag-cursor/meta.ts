import type { ItemMeta } from '../../types';

export default {
  name: 'name-tag-cursor',
  title: 'Name Tag Cursor',
  description: 'A pointer that replaces the real one: an arrow that follows on springs, turns toward where it is heading and carries a name tag that trails a little behind, like a live collaborator.',
  kind: 'effect',
  category: 'interaction',
  categories: ['interaction'],
  access: 'free',
  order: 895,
  prompt: 'Place <NameTagCursor name="Sophie" /> inside a relatively positioned area; it fills that area, hides the system pointer there and draws its own arrow and name tag, never taking clicks. color and textColor paint the arrow and tag, size the arrow in pixels, tilt its rest angle. directionAwareTilt turns the arrow toward the movement and labelTiltStrength leans the tag with speed. trigger is always, hover or press (only while pressed); showLabel hides the tag, fullScreen follows the pointer over the whole viewport, hideNativeCursor keeps the system pointer. stiffness, damping and mass set the arrow spring, labelStiffness, labelDamping and labelMass the tag spring; spring and labelSpring take all three as an object. offset and labelOffset move them from the pointer, pressScale shrinks the arrow while pressed. arrow and label replace the drawing.',
  thumb: {
    demo: true,
    script: [
      { type: 'move', from: [20, 30], to: [70, 55], ms: 700 },
      { type: 'move', from: [70, 55], to: [40, 70], ms: 600 },
      { type: 'wait', ms: 500 }
    ]
  },
  dependencies: [],
  registryDependencies: ['pointer-field'],
  files: [{ source: 'name-tag-cursor.tsx', target: 'components/effects/name-tag-cursor.tsx' }],
  component: 'NameTagCursor',
  props: [
    {
      name: 'name',
      type: 'string',
      optional: true,
      description: 'The name on the tag.',
      default: 'Sophie',
      control: { type: 'text' },
    },
    {
      name: 'arrow',
      type: 'ReactNode | ((color: string) => ReactNode)',
      optional: true,
      description: 'Replaces the arrow; a function receives the colour.',
      control: null,
    },
    {
      name: 'label',
      type: 'ReactNode',
      optional: true,
      description: 'Replaces the whole tag, name and all.',
      control: null,
    },
    {
      name: 'color',
      type: 'string',
      optional: true,
      description: 'Colour of the arrow and the tag; any CSS colour.',
      default: '#F39C2A',
      control: { type: 'color' }
    },
    {
      name: 'textColor',
      type: 'string',
      optional: true,
      description: 'Colour of the text on the tag.',
      default: '#ffffff',
      control: { type: 'color' }
    },
    {
      name: 'size',
      type: 'number',
      optional: true,
      description: 'Size of the arrow, in pixels.',
      default: 28,
      control: { type: 'slider', min: 14, max: 64, step: 1, unit: 'px' }
    },
    {
      name: 'tilt',
      type: 'number',
      optional: true,
      description: 'Rest angle of the arrow, in degrees.',
      default: -14,
      control: { type: 'slider', min: -45, max: 45, step: 1, unit: '°' }
    },
    {
      name: 'directionAwareTilt',
      type: 'boolean',
      optional: true,
      description: 'Turns the arrow to point the way the pointer is moving.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'labelTiltStrength',
      type: 'number',
      optional: true,
      description: 'Degrees the tag leans with horizontal speed.',
      default: 8,
      control: { type: 'slider', min: 0, max: 30, step: 0.5, unit: '°' }
    },
    {
      name: 'trigger',
      type: "'always' | 'hover' | 'press'",
      optional: true,
      description: 'When the cursor shows: `always` once the pointer is over, `hover` while it is over, `press` only while pressed.',
      default: 'hover',
      control: { type: 'select', options: ['always', 'hover', 'press'] }
    },
    {
      name: 'showLabel',
      type: 'boolean',
      optional: true,
      description: 'Shows the name tag next to the arrow.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'hideNativeCursor',
      type: 'boolean',
      optional: true,
      description: 'Hides the system pointer over the surface.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'fullScreen',
      type: 'boolean',
      optional: true,
      description: 'Fills the viewport so the cursor follows everywhere.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'stiffness',
      type: 'number',
      optional: true,
      description: "How stiff the arrow's spring is; higher follows faster.",
      default: 380,
      control: { type: 'slider', min: 40, max: 800, step: 10 }
    },
    {
      name: 'damping',
      type: 'number',
      optional: true,
      description: 'How quickly the arrow settles; higher overshoots less.',
      default: 32,
      control: { type: 'slider', min: 5, max: 80, step: 1 }
    },
    {
      name: 'mass',
      type: 'number',
      optional: true,
      description: 'Weight of the arrow; higher is lazier.',
      default: 0.6,
      control: { type: 'slider', min: 0.1, max: 3, step: 0.05 }
    },
    {
      name: 'labelStiffness',
      type: 'number',
      optional: true,
      description: "How stiff the tag's spring is.",
      default: 220,
      control: { type: 'slider', min: 40, max: 800, step: 10 }
    },
    {
      name: 'labelDamping',
      type: 'number',
      optional: true,
      description: 'How quickly the tag settles.',
      default: 26,
      control: { type: 'slider', min: 5, max: 80, step: 1 }
    },
    {
      name: 'labelMass',
      type: 'number',
      optional: true,
      description: 'Weight of the tag.',
      default: 0.7,
      control: { type: 'slider', min: 0.1, max: 3, step: 0.05 }
    },
    {
      name: 'spring',
      type: 'SpringOptions',
      optional: true,
      description: 'Replaces the three arrow spring values at once.',
      control: null,
    },
    {
      name: 'labelSpring',
      type: 'SpringOptions',
      optional: true,
      description: 'Replaces the three tag spring values at once.',
      control: null,
    },
    {
      name: 'offset',
      type: '{ x?: number; y?: number }',
      optional: true,
      description: 'Pixels from the pointer to the arrow tip.',
      control: null,
    },
    {
      name: 'labelOffset',
      type: '{ x?: number; y?: number }',
      optional: true,
      description: 'Pixels from the pointer to the tag; follows the size when left out.',
      control: null,
    },
    {
      name: 'pressScale',
      type: 'number',
      optional: true,
      description: 'Scale of the arrow while the pointer is pressed.',
      default: 0.92,
      control: { type: 'slider', min: 0.6, max: 1.2, step: 0.01 }
    },
    {
      name: 'classNames',
      type: '{ root?: string; cursor?: string; arrow?: string; label?: string; labelText?: string }',
      optional: true,
      description: 'Class names for the parts.',
      control: null,
    },
    {
      name: 'hideOnTouch',
      type: 'boolean',
      optional: true,
      description: 'Skips touch pointers.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'zIndex',
      type: 'number',
      optional: true,
      description: 'Stacking order of the cursor.',
      default: 50,
      control: { type: 'slider', min: 0, max: 100, step: 1 }
    },
  ],
} satisfies ItemMeta;
