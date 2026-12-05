import type { ItemMeta } from '../../types';

export default {
  name: 'outline-draw',
  title: 'Outline Draw',
  description: 'A heading drawn on as outlines: each letter traces itself, then the fill wipes or fades in. Solid, dashed or dotted strokes, marching dashes, a soft shadow, redraw on hover and a loop.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 167,
  thumb: { props: { fontSize: 72, trigger: 'loop' } },
  prompt: 'Render <OutlineDraw text="Draw Attention" />. strokeColor is the outline, fillColor the letters (follows the text colour by default). trigger is mount, hover, scroll or loop. fillMode is wipe (wipeFrom picks the side), fade or none (outline only). strokeStyle dashed or dotted with marching keeps the dashes moving. hoverRedraw redraws the outline on hover. fontSize is the largest size; the heading shrinks to fit its container.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'outline-draw.tsx', target: 'components/effects/outline-draw.tsx' }],
  component: 'OutlineDraw',
  props: [
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The heading.',
      default: 'Draw Attention',
      control: { type: 'text' }
    },
    {
      name: 'strokeColor',
      type: 'string',
      optional: true,
      description: 'The colour of the drawn outline.',
      default: '#A78BFA',
      control: { type: 'color' }
    },
    {
      name: 'fillColor',
      type: 'string',
      optional: true,
      description: 'The colour that floods the letters after the outline. Follows the surrounding text by default.',
      default: 'currentColor',
      control: { type: 'color' }
    },
    {
      name: 'strokeWidth',
      type: 'number',
      optional: true,
      description: 'The width of the outline, in pixels.',
      default: 1.4,
      control: {type: 'slider', min: 0.5, max: 6, step: 0.1, unit: 'px'}
    },
    {
      name: 'drawDuration',
      type: 'number',
      optional: true,
      description: 'How long each letter takes to draw, in seconds.',
      default: 1.6,
      control: {type: 'slider', min: 0.6, max: 3, step: 0.1, unit: 's'}
    },
    {
      name: 'fillDelay',
      type: 'number',
      optional: true,
      description: 'The wait before a letter starts to fill, in seconds.',
      default: 0.2,
      control: {type: 'slider', min: 0, max: 1, step: 0.05, unit: 's'}
    },
    {
      name: 'stagger',
      type: 'number',
      optional: true,
      description: 'The delay between letters, in seconds.',
      default: 0.05,
      control: {type: 'slider', min: 0, max: 0.12, step: 0.005, unit: 's'}
    },
    {
      name: 'ease',
      type: 'string',
      optional: true,
      description: 'The easing of the outline draw: \'power1\' to \'power4\', \'sine\', \'expo\', \'circ\', \'back\' or \'elastic\' with \'.in\', \'.out\' or \'.inOut\', or \'none\'.',
      default: 'power2.out',
      control: {type: 'select', options: ['power2.out', 'power3.out', 'power4.out', 'expo.out', 'sine.inOut', 'power2.inOut', 'none']}
    },
    {
      name: 'trigger',
      type: '\'mount\' | \'hover\' | \'scroll\' | \'loop\'',
      optional: true,
      description: 'When the drawing starts. Loop draws on, plays back out and draws again.',
      default: 'mount',
      control: { type: 'select', options: ['mount', 'hover', 'scroll', 'loop'] }
    },
    {
      name: 'fillMode',
      type: '\'fade\' | \'wipe\' | \'none\'',
      optional: true,
      description: 'Whether the fill fades in, wipes in from one side, or stays off.',
      default: 'wipe',
      control: { type: 'select', options: ['fade', 'wipe', 'none'] }
    },
    {
      name: 'wipeFrom',
      type: '\'left\' | \'right\' | \'top\' | \'bottom\'',
      optional: true,
      description: 'The side the wipe comes from. Bottom fills the letters like rising liquid.',
      default: 'left',
      control: { type: 'select', options: ['left', 'right', 'top', 'bottom'] }
    },
    {
      name: 'fontSize',
      type: 'number',
      optional: true,
      description: 'The largest font size, in pixels. The heading shrinks to fit narrower containers.',
      default: 128,
      control: {type: 'slider', min: 72, max: 170, step: 2, unit: 'px'}
    },
    {
      name: 'fontWeight',
      type: 'number | string',
      optional: true,
      description: 'The font weight.',
      default: 800,
      control: {type: 'slider', min: 300, max: 900, step: 50}
    },
    {
      name: 'fontFamily',
      type: 'string',
      optional: true,
      description: 'The font family. Inherits the surrounding font by default.',
      default: 'inherit',
      control: {type: 'select', options: ['inherit', 'Georgia,  serif', 'ui-monospace,  monospace']}
    },
    {
      name: 'letterSpacing',
      type: 'number',
      optional: true,
      description: 'The tracking, in pixels at the largest size.',
      default: -4,
      control: {type: 'slider', min: -10, max: 8, step: 0.5, unit: 'px'}
    },
    {
      name: 'reverse',
      type: 'boolean',
      optional: true,
      description: 'Draws from the last letter back to the first.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'strokeStyle',
      type: '\'solid\' | \'dashed\' | \'dotted\'',
      optional: true,
      description: 'The line style of the outline. Dashed and dotted outlines still draw on.',
      default: 'solid',
      control: { type: 'select', options: ['solid', 'dashed', 'dotted'] }
    },
    {
      name: 'dashLength',
      type: 'number',
      optional: true,
      description: 'The length of each dash, or the distance between dots, in pixels.',
      default: 10,
      control: {type: 'slider', min: 2, max: 40, step: 1, unit: 'px'}
    },
    {
      name: 'marching',
      type: 'boolean',
      optional: true,
      description: 'Keeps the dashes or dots moving around the letters once they are drawn.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'hoverRedraw',
      type: 'boolean',
      optional: true,
      description: 'Draws the outline again whenever the pointer enters, after the first draw.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'shadow',
      type: 'boolean',
      optional: true,
      description: 'Adds a soft offset shadow under the letters that lifts into place as the fill lands.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'shadowColor',
      type: 'string',
      optional: true,
      description: 'The colour of the shadow. Uses the stroke colour when unset.',
      control: {type: 'color'}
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
