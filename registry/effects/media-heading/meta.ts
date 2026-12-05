import type { ItemMeta } from '../../types';

export default {
  name: 'media-heading',
  title: 'Media Heading',
  description: 'A heading whose letters are windows onto an image or looping video. The media drifts and slides under the letters with the pointer, and the heading arrives by rising, scaling, focusing, wiping or fading in, with an optional spotlight, outline and duotone tint.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 168,
  thumb: { props: { reveal: 'none' } },
  prompt: 'Render <MediaHeading text="Designed in the details" src="/your-image.jpg" /> in a container with a width; the type scales with it (textScale is the share of the width). mediaType is image or video (poster for the loading frame); with no src it shows a built-in moving gradient. reveal is rise, scale, blur, wipe, fade or none and trigger is view, mount or hover. parallax, drift, hoverZoom and fillScale move the media; brightness, saturation, grayscale and tint grade it. spotlight dims everything but a pool of light that follows the pointer; outline strokes the letters.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'media-heading.tsx', target: 'components/effects/media-heading.tsx' }],
  component: 'MediaHeading',
  props: [
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The heading.',
      default: 'Designed in the details',
      control: {type: 'select', options: ['Designed in the details', 'Made for the web', 'Shot on location']}
    },
    {
      name: 'tag',
      type: 'string',
      optional: true,
      description: 'The element the heading renders as.',
      default: 'h2',
      control: {type: 'select', options: ['h1', 'h2', 'h3', 'h4', 'p', 'div']}
    },
    {
      name: 'mediaType',
      type: '\'image\' | \'video\'',
      optional: true,
      description: 'Whether the source behind the letters is an image or a looping muted video. Videos stay paused for reduced motion.',
      default: 'image',
      control: { type: 'select', options: ['image', 'video'] }
    },
    {
      name: 'src',
      type: 'string',
      optional: true,
      description: 'The image or video URL. Without one, a built-in gradient shows through.',
      default: '',
      control: { type: 'file' }
    },
    {
      name: 'poster',
      type: 'string',
      optional: true,
      description: 'A poster frame used while a video loads.',
      default: '',
      control: { type: 'file' }
    },
    {
      name: 'reveal',
      type: '\'rise\' | \'scale\' | \'blur\' | \'wipe\' | \'fade\' | \'none\'',
      optional: true,
      description: 'The entrance: words rise into place, letters grow in one after another, the letters draw together while the heading comes into focus, a wipe sweeps across, or the block fades up.',
      default: 'rise',
      control: { type: 'select', options: ['rise', 'scale', 'blur', 'wipe', 'fade', 'none'] }
    },
    {
      name: 'trigger',
      type: '\'view\' | \'mount\' | \'hover\'',
      optional: true,
      description: 'When the entrance runs.',
      default: 'view',
      control: { type: 'select', options: ['view', 'mount', 'hover'] }
    },
    {
      name: 'duration',
      type: 'number',
      optional: true,
      description: 'The entrance duration, in seconds.',
      default: 1.1,
      control: {type: 'slider', min: 0.3, max: 2.4, step: 0.05, unit: 's'}
    },
    {
      name: 'stagger',
      type: 'number',
      optional: true,
      description: 'The delay between words for the rise reveal, in seconds. The scale reveal steps letter by letter at a third of it.',
      default: 0.09,
      control: {type: 'slider', min: 0, max: 0.3, step: 0.01, unit: 's'}
    },
    {
      name: 'spotlight',
      type: 'boolean',
      optional: true,
      description: 'Dims and desaturates the media except for a pool of light that follows the pointer, or wanders without one.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'spotlightRadius',
      type: 'number',
      optional: true,
      description: 'The radius of the spotlight, in pixels.',
      default: 160,
      control: {type: 'slider', min: 60, max: 400, step: 10, unit: 'px'}
    },
    {
      name: 'outline',
      type: 'boolean',
      optional: true,
      description: 'Draws a thin stroke around every letter. It shows before the entrance, so the media fills the outlines as it arrives.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'outlineColor',
      type: 'string',
      optional: true,
      description: 'The colour of the outline. Empty follows the surrounding text.',
      default: '',
      control: { type: 'color' }
    },
    {
      name: 'outlineWidth',
      type: 'number',
      optional: true,
      description: 'The thickness of the outline, in pixels.',
      default: 1,
      control: {type: 'slider', min: 0.5, max: 4, step: 0.5, unit: 'px'}
    },
    {
      name: 'fillScale',
      type: 'number',
      optional: true,
      description: 'How far the media is zoomed past the heading. The overscan is what parallax moves into.',
      default: 1.25,
      control: {type: 'slider', min: 1, max: 2, step: 0.05}
    },
    {
      name: 'parallax',
      type: 'number',
      optional: true,
      description: 'How far the media slides under the letters as the pointer moves, in pixels.',
      default: 26,
      control: {type: 'slider', min: 0, max: 80, step: 1, unit: 'px'}
    },
    {
      name: 'drift',
      type: 'number',
      optional: true,
      description: 'The size of the slow idle motion, in pixels. 0 holds the media still.',
      default: 18,
      control: {type: 'slider', min: 0, max: 60, step: 1, unit: 'px'}
    },
    {
      name: 'hoverZoom',
      type: 'number',
      optional: true,
      description: 'Extra zoom the media eases into while the pointer is over the heading. 0.1 is 10% closer.',
      default: 0,
      control: {type: 'slider', min: 0, max: 0.3, step: 0.01}
    },
    {
      name: 'brightness',
      type: 'number',
      optional: true,
      description: 'The brightness of the media.',
      default: 1,
      control: {type: 'slider', min: 0.4, max: 2, step: 0.05}
    },
    {
      name: 'saturation',
      type: 'number',
      optional: true,
      description: 'The saturation of the media.',
      default: 1,
      control: {type: 'slider', min: 0, max: 2, step: 0.05}
    },
    {
      name: 'grayscale',
      type: 'boolean',
      optional: true,
      description: 'Renders the media in black and white.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'tint',
      type: 'string',
      optional: true,
      description: 'Colours the media in one colour while keeping its light and shadow, like a duotone print.',
      default: '',
      control: { type: 'color' }
    },
    {
      name: 'align',
      type: '\'left\' | \'center\' | \'right\'',
      optional: true,
      description: 'The text alignment.',
      default: 'center',
      control: { type: 'select', options: ['left', 'center', 'right'] }
    },
    {
      name: 'weight',
      type: 'number',
      optional: true,
      description: 'The font weight.',
      default: 700,
      control: {type: 'slider', min: 300, max: 900, step: 100}
    },
    {
      name: 'tracking',
      type: 'number',
      optional: true,
      description: 'The letter spacing, in em.',
      default: -0.03,
      control: {type: 'slider', min: -0.08, max: 0.06, step: 0.005, unit: 'em'}
    },
    {
      name: 'lineHeight',
      type: 'number',
      optional: true,
      description: 'The line height.',
      default: 1.06,
      control: {type: 'slider', min: 0.85, max: 1.6, step: 0.03}
    },
    {
      name: 'textScale',
      type: 'number',
      optional: true,
      description: 'The type size as a share of the container width, so the heading stays responsive.',
      default: 0.115,
      control: {type: 'slider', min: 0.05, max: 0.15, step: 0.005}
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
