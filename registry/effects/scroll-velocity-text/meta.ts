import type { ItemMeta } from '../../types';

export default {
  name: 'scroll-velocity-text',
  title: 'Scroll Velocity Text',
  description: 'Rows of repeated text that drift in alternating directions and react to the scroll: they speed up, flip direction, lean and stretch with it. Rows can be grabbed and thrown, paused on hover, outlined on alternate rows and faded at the edges.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 162,
  prompt: 'Render <ScrollVelocityText texts={["First row", "Second row"]} />. velocity is the base speed in pixels per second; odd rows run the other way. The scroll speed is smoothed by a spring (stiffness, damping) and mapped to a speed multiplier by velocityMappingInput and velocityMappingOutput. skewWithVelocity and scaleWithVelocity lean and stretch the rows at speed. draggable lets people scrub and throw a row, pauseOnHover glides it to a stop. separator sits between copies, gap spaces them, numCopies sets how many repeat. className styles each copy; parallaxClassName and scrollerClassName style the row and its moving track.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'scroll-velocity-text.tsx', target: 'components/effects/scroll-velocity-text.tsx' }],
  component: 'ScrollVelocityText',
  props: [
    {
      name: 'scrollContainerRef',
      type: 'RefObject<HTMLElement | null>',
      optional: true,
      description: 'A ref to a custom scroll container. Leave it out to use the page.',
      control: null
    },
    {
      name: 'texts',
      type: 'ReactNode[]',
      optional: true,
      description: 'The rows. Each item is repeated across its row; strings, elements and icons all work.',
      default: [],
      control: {type: 'list'}
    },
    {
      name: 'velocity',
      type: 'number',
      optional: true,
      description: 'The base speed, in pixels per second. The direction flips for odd rows.',
      default: 100,
      control: {type: 'slider', min: 10, max: 500, step: 5}
    },
    {
      name: 'color',
      type: 'string',
      optional: true,
      description: 'The text colour of the rows. Follows the surrounding text when left out.',
      control: {type: 'color'}
    },
    {
      name: 'fontSize',
      type: 'number | string',
      optional: true,
      description: 'The size of the row text. Numbers are pixels.',
      control: {type: 'slider', min: 24, max: 160, step: 2, unit: 'px'}
    },
    {
      name: 'fontWeight',
      type: 'number | string',
      optional: true,
      description: 'The weight of the row text.',
      control: {type: 'select', options: [400, 500, 700, 800, 900]}
    },
    {
      name: 'skewWithVelocity',
      type: 'number',
      optional: true,
      description: 'How far the rows lean into their motion at full speed, in degrees.',
      default: 0,
      control: {type: 'slider', min: 0, max: 30, step: 1, unit: '°'}
    },
    {
      name: 'scaleWithVelocity',
      type: 'number',
      optional: true,
      description: 'How much taller the rows stretch at full speed, as a fraction of their height. Negative squashes them.',
      default: 0,
      control: {type: 'slider', min: -0.3, max: 0.3, step: 0.02}
    },
    {
      name: 'draggable',
      type: 'boolean',
      optional: true,
      description: 'Lets people grab a row to scrub it, then throw it to glide on.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'outlineAlternate',
      type: 'boolean',
      optional: true,
      description: 'Draws every other row as outlined text.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'gap',
      type: 'number',
      optional: true,
      description: 'Extra space between the repeated copies, in pixels.',
      default: 0,
      control: {type: 'slider', min: 0, max: 120, step: 4, unit: 'px'}
    },
    {
      name: 'damping',
      type: 'number',
      optional: true,
      description: 'The damping of the spring that smooths the scroll speed.',
      default: 50,
      control: {type: 'slider', min: 10, max: 100, step: 5}
    },
    {
      name: 'stiffness',
      type: 'number',
      optional: true,
      description: 'The stiffness of the spring that smooths the scroll speed.',
      default: 400,
      control: {type: 'slider', min: 100, max: 800, step: 50}
    },
    {
      name: 'numCopies',
      type: 'number',
      optional: true,
      description: 'How many copies of the text each row repeats.',
      default: 6,
      control: {type: 'slider', min: 2, max: 12, step: 1}
    },
    {
      name: 'separator',
      type: 'ReactNode',
      optional: true,
      description: 'Shown between the repeated copies, like a dot or a slash. Empty leaves a space.',
      default: '',
      control: {type: 'select', options: ['', '•', '/', '—']}
    },
    {
      name: 'fadeEdges',
      type: 'boolean',
      optional: true,
      description: 'Fades the rows out at the left and right edges.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'pauseOnHover',
      type: 'boolean',
      optional: true,
      description: 'Glides a row to a stop while the pointer is over it.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'velocityMappingInput',
      type: 'number[]',
      optional: true,
      description: 'The scroll speed range, in pixels per second, that maps to the multiplier range.',
      default: [0, 1000],
      control: null
    },
    {
      name: 'velocityMappingOutput',
      type: 'number[]',
      optional: true,
      description: 'The speed multiplier range the scroll speed maps to.',
      default: [0, 5],
      control: null
    },
    {
      name: 'parallaxClassName',
      type: 'string',
      optional: true,
      description: 'Extra class names for each row.',
      default: 'parallax',
      control: null
    },
    {
      name: 'scrollerClassName',
      type: 'string',
      optional: true,
      description: 'Extra class names for the moving track of each row.',
      default: 'scroller',
      control: null
    },
    {
      name: 'parallaxStyle',
      type: 'CSSProperties',
      optional: true,
      description: 'Inline styles for each row.',
      control: null
    },
    {
      name: 'scrollerStyle',
      type: 'CSSProperties',
      optional: true,
      description: 'Inline styles for the moving track of each row.',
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
