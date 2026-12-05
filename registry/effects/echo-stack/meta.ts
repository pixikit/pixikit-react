import type { ItemMeta } from '../../types';

export default {
  name: 'echo-stack',
  title: 'Echo Stack',
  description: 'A heading with a trail of ghost copies: the echoes settle in on entrance, lag behind as the text leans toward the pointer, drift on their own or stretch with the scroll, and burst out from a click.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 166,
  thumb: { props: { fontSize: '3.25rem', trail: 'auto', mode: 'pointer' } },
  prompt: 'Render <EchoStack text="Motion Echo" />. echoes is how many ghost copies, lag how slowly the deeper ones catch up, offset how far they spread, fade and blur how they dim. mode is entrance, pointer (live trail only) or both; trail picks what drives the live trail: pointer, auto (a slow figure-eight when the pointer is away) or scroll. tint colours the echoes toward the back, or pass echoColors with two colours. echoStyle outline draws them as outlines; clickBurst releases echoes from the click point.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'echo-stack.tsx', target: 'components/effects/echo-stack.tsx' }],
  component: 'EchoStack',
  props: [
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The text of the crisp front copy and every echo.',
      default: 'Motion Echo',
      control: { type: 'text' }
    },
    {
      name: 'echoes',
      type: 'number',
      optional: true,
      description: 'How many ghost copies trail behind the text, up to 24.',
      default: 12,
      control: {type: 'slider', min: 2, max: 18, step: 1}
    },
    {
      name: 'lag',
      type: 'number',
      optional: true,
      description: 'How slowly the deeper echoes catch up with the text, 0 to 1.',
      default: 0.24,
      control: {type: 'slider', min: 0.05, max: 0.3, step: 0.01}
    },
    {
      name: 'offset',
      type: 'number',
      optional: true,
      description: 'How far the echoes spread on entrance and how far the text leans toward the pointer, in pixels.',
      default: 36,
      control: {type: 'slider', min: 8, max: 56, step: 1, unit: 'px'}
    },
    {
      name: 'direction',
      type: '\'right\' | \'left\' | \'up\' | \'down\' | \'diagonal\'',
      optional: true,
      description: 'The side the entrance trail settles in from.',
      default: 'right',
      control: { type: 'select', options: ['right', 'left', 'up', 'down', 'diagonal'] }
    },
    {
      name: 'fade',
      type: 'number',
      optional: true,
      description: 'How much opacity each echo keeps from the one in front of it.',
      default: 0.72,
      control: {type: 'slider', min: 0.35, max: 0.85, step: 0.01}
    },
    {
      name: 'blur',
      type: 'number',
      optional: true,
      description: 'The blur of the deepest echo, in pixels.',
      default: 3,
      control: {type: 'slider', min: 0, max: 7, step: 0.25, unit: 'px'}
    },
    {
      name: 'tint',
      type: 'string | false',
      optional: true,
      description: 'A colour blended into the echoes, stronger toward the back. Pass false for plain echoes.',
      default: '#7dd3fc',
      control: {type: 'color'}
    },
    {
      name: 'echoColors',
      type: '[string, string]',
      optional: true,
      description: 'Two colours the echoes run between, nearest to deepest. Replaces the tint.',
      control: {type: 'colors'}
    },
    {
      name: 'echoStyle',
      type: '\'solid\' | \'outline\'',
      optional: true,
      description: 'Draws the echoes as filled text or thin outlines.',
      default: 'solid',
      control: { type: 'select', options: ['solid', 'outline'] }
    },
    {
      name: 'echoScale',
      type: 'number',
      optional: true,
      description: 'The size of the deepest echo relative to the text. Below 1 the trail recedes, above 1 it looms.',
      default: 1,
      control: {type: 'slider', min: 0.5, max: 1.6, step: 0.05}
    },
    {
      name: 'mode',
      type: '\'entrance\' | \'pointer\' | \'both\'',
      optional: true,
      description: 'Whether the echoes play on entrance, run the live trail, or both.',
      default: 'both',
      control: { type: 'select', options: ['entrance', 'pointer', 'both'] }
    },
    {
      name: 'trail',
      type: '\'pointer\' | \'auto\' | \'scroll\'',
      optional: true,
      description: 'What drives the live trail: the pointer, a slow figure-eight while the pointer is away, or the page scroll.',
      default: 'pointer',
      control: { type: 'select', options: ['pointer', 'auto', 'scroll'] }
    },
    {
      name: 'clickBurst',
      type: 'boolean',
      optional: true,
      description: 'Clicking the text releases a burst of echoes from the click point.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'cursorRadius',
      type: 'number',
      optional: true,
      description: 'The distance over which the pointer pulls the text to its full offset, in pixels.',
      default: 320,
      control: {type: 'slider', min: 80, max: 900, step: 10, unit: 'px'}
    },
    {
      name: 'duration',
      type: 'number',
      optional: true,
      description: 'How long the entrance takes to settle, in milliseconds.',
      default: 900,
      control: {type: 'slider', min: 300, max: 1600, step: 50, unit: 'ms'}
    },
    {
      name: 'ease',
      type: '\'linear\' | \'ease-out\' | \'ease-in-out\' | \'snappy\'',
      optional: true,
      description: 'The timing curve of the entrance.',
      default: 'ease-out',
      control: { type: 'select', options: ['linear', 'ease-out', 'ease-in-out', 'snappy'] }
    },
    {
      name: 'fontSize',
      type: 'string | number',
      optional: true,
      description: 'The font size.',
      default: 'clamp(3rem, 9vw, 7rem)',
      control: {type: 'select', options: ['clamp(2.5rem,  7vw,  5.5rem)', 'clamp(3rem,  9vw,  7rem)', 'clamp(4rem,  12vw,  9rem)']}
    },
    {
      name: 'fontWeight',
      type: 'string | number',
      optional: true,
      description: 'The font weight.',
      default: 800,
      control: {type: 'slider', min: 500, max: 950, step: 50}
    },
    {
      name: 'color',
      type: 'string',
      optional: true,
      description: 'The colour of the front copy. Follows the surrounding text by default.',
      default: 'currentColor',
      control: { type: 'color' }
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
