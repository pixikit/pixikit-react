import type { ItemMeta } from '../../types';

export default {
  name: 'lens-text',
  title: 'Lens Text',
  description: 'A headline seen through moving glass, drawn with WebGL: it undulates gently at rest, bulges, pinches or swirls under a lens that follows the pointer, splits into colour fringes and sends a shockwave through the letters on click.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 172,
  thumb: { props: { fontSize: '3.5rem', idleDrift: 1, chromatic: 0.35 } },
  prompt: 'Render <LensText text="Bend the moment" />. warpStrength, warpScale and speed set the resting distortion. lens is bulge, pinch or swirl, with pointerInfluence as its radius and pointerStrength as its force; idleDrift keeps the lens wandering when the pointer is away. chromatic adds colour fringing inside the lens and the click ripple, refraction a small channel split. ripple and clickRipple toggle the waves, intro the settle-in. Use \\n for line breaks. The colour follows the surrounding text by default.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'lens-text.tsx', target: 'components/effects/lens-text.tsx' }],
  component: 'LensText',
  props: [
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The headline. Use \\n for line breaks.',
      default: 'Bend the moment',
      control: { type: 'text' }
    },
    {
      name: 'color',
      type: 'string',
      optional: true,
      description: 'The text colour before the glass pass. Follows the surrounding text by default.',
      default: 'currentColor',
      control: { type: 'color' }
    },
    {
      name: 'warpStrength',
      type: 'number',
      optional: true,
      description: 'The amount of ambient distortion at rest.',
      default: 0.08,
      control: {type: 'slider', min: 0, max: 0.2, step: 0.01}
    },
    {
      name: 'warpScale',
      type: 'number',
      optional: true,
      description: 'The size of the moving distortion cells.',
      default: 1.7,
      control: {type: 'slider', min: 0.8, max: 3, step: 0.1}
    },
    {
      name: 'speed',
      type: 'number',
      optional: true,
      description: 'The speed of the ambient motion.',
      default: 0.55,
      control: {type: 'slider', min: 0, max: 1.5, step: 0.05}
    },
    {
      name: 'lens',
      type: '\'bulge\' | \'pinch\' | \'swirl\'',
      optional: true,
      description: 'How the pointer bends the text: magnify it, pull it inward or twist it.',
      default: 'bulge',
      control: { type: 'select', options: ['bulge', 'pinch', 'swirl'] }
    },
    {
      name: 'pointerInfluence',
      type: 'number',
      optional: true,
      description: 'The radius of the lens, as a share of the height.',
      default: 0.42,
      control: {type: 'slider', min: 0.18, max: 0.75, step: 0.01}
    },
    {
      name: 'pointerStrength',
      type: 'number',
      optional: true,
      description: 'The strength of the lens.',
      default: 0.38,
      control: {type: 'slider', min: 0, max: 0.8, step: 0.01}
    },
    {
      name: 'idleDrift',
      type: 'number',
      optional: true,
      description: 'How strongly the lens keeps wandering over the text while the pointer is away, 0 to 1.',
      default: 0.2,
      control: {type: 'slider', min: 0, max: 1, step: 0.05}
    },
    {
      name: 'chromatic',
      type: 'number',
      optional: true,
      description: 'Colour fringing inside the lens and click ripples, 0 to 1.',
      default: 0,
      control: {type: 'slider', min: 0, max: 1, step: 0.05}
    },
    {
      name: 'refraction',
      type: 'number',
      optional: true,
      description: 'A subtle channel split wherever the glass bends.',
      default: 0.018,
      control: {type: 'slider', min: 0, max: 0.05, step: 0.001}
    },
    {
      name: 'ripple',
      type: 'boolean',
      optional: true,
      description: 'Adds a soft ripple to the pointer lens.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'clickRipple',
      type: 'boolean',
      optional: true,
      description: 'Clicking sends a shockwave ring through the text.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'intro',
      type: 'boolean',
      optional: true,
      description: 'Fades the text in from a strong warp that settles once it comes into view.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'fontSize',
      type: 'string | number',
      optional: true,
      description: 'The font size. Numbers are pixels. The text shrinks to fit its container.',
      default: 'clamp(3rem, 10vw, 9rem)',
      control: {type: 'text'}
    },
    {
      name: 'fontWeight',
      type: 'string | number',
      optional: true,
      description: 'The font weight.',
      default: 800,
      control: {type: 'select', options: [600, 700, 800, 900]}
    },
    {
      name: 'fontFamily',
      type: 'string',
      optional: true,
      description: 'The font family.',
      default: 'inherit',
      control: {type: 'select', options: ['inherit', 'Georgia,  serif', 'ui-monospace,  monospace']}
    },
    {
      name: 'letterSpacing',
      type: 'string | number',
      optional: true,
      description: 'The tracking.',
      default: '-0.06em',
      control: {type: 'text'}
    },
    {
      name: 'lineHeight',
      type: 'string | number',
      optional: true,
      description: 'The line height for text with line breaks.',
      default: 0.9,
      control: {type: 'slider', min: 0.78, max: 1.2, step: 0.01}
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
