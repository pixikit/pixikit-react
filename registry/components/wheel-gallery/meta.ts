import type { ItemMeta } from '../../types';

export default {
  name: 'wheel-gallery',
  title: 'Wheel Gallery',
  description: 'Pictures set evenly on a full circle that you drag and throw: it coasts to a stop, can turn on its own, and a click brings one picture forward while the rest blur.',
  kind: 'component',
  category: 'media',
  categories: [
    'media'
  ],
  access: 'free',
  order: 921,
  prompt: 'Use <WheelGallery images={[...urls]} /> in a container; it fills the width and is 600px tall unless className sets a height. radiusPercent sets the circle size as a share of the width, itemWidth, itemHeight, itemScale and borderRadius shape the pictures. Drag or throw to spin (enableDrag, throwResistance), autoSpin turns it in degrees per second, a click opens a picture and a second click, Escape or a click outside closes it. onItemClick receives the index and the URL.',
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      source: 'wheel-gallery.tsx',
      target: 'components/pixikit/wheel-gallery.tsx'
    }
  ],
  component: 'WheelGallery',
  props: [
    {
      name: 'images',
      type: 'string | string[]',
      optional: true,
      description: 'The pictures, as URLs (one URL is a circle of one). They sit evenly around the circle.',
      defaultCode: 'DEFAULT_IMAGES',
      control: {
        type: 'file'
      }
    },
    {
      name: 'radiusPercent',
      type: 'number',
      optional: true,
      description: 'Radius of the circle as a percentage of the width.',
      default: 15,
      control: {
        type: 'slider',
        min: 15,
        max: 45,
        step: 1,
        unit: '%'
      }
    },
    {
      name: 'itemWidth',
      type: 'number',
      optional: true,
      description: 'Width of each picture in pixels, before the scale.',
      default: 200,
      control: {
        type: 'slider',
        min: 150,
        max: 400,
        step: 5,
        unit: 'px'
      }
    },
    {
      name: 'itemHeight',
      type: 'number',
      optional: true,
      description: 'Height of each picture in pixels, before the scale.',
      default: 250,
      control: {
        type: 'slider',
        min: 200,
        max: 600,
        step: 5,
        unit: 'px'
      }
    },
    {
      name: 'itemScale',
      type: 'number',
      optional: true,
      description: 'Scale applied to every picture.',
      default: 0.85,
      control: {
        type: 'slider',
        min: 0.5,
        max: 1.2,
        step: 0.05
      }
    },
    {
      name: 'borderRadius',
      type: 'number',
      optional: true,
      description: 'Corner radius of the pictures in pixels.',
      default: 16,
      control: {
        type: 'slider',
        min: 0,
        max: 32,
        step: 1,
        unit: 'px'
      }
    },
    {
      name: 'enableDrag',
      type: 'boolean',
      optional: true,
      description: 'Drag to turn the circle. It keeps turning after a throw.',
      default: true,
      control: {
        type: 'switch'
      }
    },
    {
      name: 'throwResistance',
      type: 'number',
      optional: true,
      description: 'How quickly a throw slows down, from 0 to 1; lower keeps more momentum.',
      default: 0.35,
      control: {
        type: 'slider',
        min: 0.1,
        max: 0.9,
        step: 0.05
      }
    },
    {
      name: 'animationDuration',
      type: 'number',
      optional: true,
      description: 'Length of the opening animation in seconds.',
      default: 0.9,
      control: {
        type: 'slider',
        min: 0.3,
        max: 2,
        step: 0.1,
        unit: 's'
      }
    },
    {
      name: 'showNumbers',
      type: 'boolean',
      optional: true,
      description: "Show each picture's number in its corner.",
      default: true,
      control: {
        type: 'switch'
      }
    },
    {
      name: 'autoSpin',
      type: 'number',
      optional: true,
      description: 'Turn on its own, in degrees per second. 0 keeps it still.',
      default: 5,
      control: {
        type: 'slider',
        min: 0,
        max: 180,
        step: 1,
        unit: '°/s'
      }
    },
    {
      name: 'onItemClick',
      type: '(index: number, image: string) => void',
      optional: true,
      description: 'Called when a picture is clicked, before it opens.',
      control: null
    },
    {
      name: 'className',
      type: 'string',
      optional: true,
      control: null
    },
    {
      name: 'itemClassName',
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
