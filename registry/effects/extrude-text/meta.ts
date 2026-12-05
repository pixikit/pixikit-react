import type { ItemMeta } from '../../types';

export default {
  name: 'extrude-text',
  title: 'Extrude Text',
  description: 'Extruded 3D type: a stack of layers behind a crisp face that tilts toward the pointer, orbits on its own when idle, grows out on mount and presses into the page on hover.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 170,
  thumb: { props: { fontSize: '4.5rem' } },
  prompt: 'Render <ExtrudeText text="Elevate" />. layers and depth (pixels between layers) set the extrusion; depthColor tints it toward the back and faceColor is the front (follows the text colour). tilt is the rest angle and the most the pointer can turn it; autoOrbit moves it when the pointer is idle. hoverPush (0 to 1) presses the stack in on hover, float bobs it, outline draws stacked outlines, gradientDepth fades the extrusion out. Keep the text to a word or short phrase.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'extrude-text.tsx', target: 'components/effects/extrude-text.tsx' }],
  component: 'ExtrudeText',
  props: [
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The word or short phrase.',
      default: 'Elevate',
      control: { type: 'text' }
    },
    {
      name: 'layers',
      type: 'number',
      optional: true,
      description: 'How many stacked copies form the extrusion, up to 60.',
      default: 34,
      control: {type: 'slider', min: 4, max: 56, step: 1}
    },
    {
      name: 'depth',
      type: 'number',
      optional: true,
      description: 'The space between layers, in pixels.',
      default: 2.4,
      control: {type: 'slider', min: 0.8, max: 8, step: 0.1, unit: 'px'}
    },
    {
      name: 'faceColor',
      type: 'string',
      optional: true,
      description: 'The colour of the front face. Follows the surrounding text by default.',
      default: 'currentColor',
      control: { type: 'color' }
    },
    {
      name: 'depthColor',
      type: 'string',
      optional: true,
      description: 'The colour the extrusion fades into toward the back.',
      default: '#7c3aed',
      control: { type: 'color' }
    },
    {
      name: 'gradientDepth',
      type: 'boolean',
      optional: true,
      description: 'Paints the extrusion in the depth colour right behind the face and fades it out toward the back.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'tilt',
      type: 'number',
      optional: true,
      description: 'The resting angle and the most the pointer can turn the text, in degrees.',
      default: 7.5,
      control: {type: 'slider', min: 0, max: 12, step: 0.5, unit: '°'}
    },
    {
      name: 'pointerTracking',
      type: 'boolean',
      optional: true,
      description: 'Turns the text toward the pointer on devices with a mouse.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'smoothing',
      type: 'number',
      optional: true,
      description: 'How quickly the rotation catches the pointer, 0 to 1.',
      default: 0.14,
      control: {type: 'slider', min: 0.04, max: 0.3, step: 0.01}
    },
    {
      name: 'perspective',
      type: 'number',
      optional: true,
      description: 'The camera distance, in pixels.',
      default: 900,
      control: {type: 'slider', min: 450, max: 1500, step: 25, unit: 'px'}
    },
    {
      name: 'autoOrbit',
      type: 'boolean',
      optional: true,
      description: 'Orbits gently when the pointer is idle or unavailable.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'orbitSpeed',
      type: 'number',
      optional: true,
      description: 'The speed of the idle orbit, in turns per second.',
      default: 0.35,
      control: {type: 'slider', min: 0.05, max: 1, step: 0.05}
    },
    {
      name: 'hoverPush',
      type: 'number',
      optional: true,
      description: 'How far hovering presses the text into the page, 0 to 1. Pressing pushes deeper and releasing springs back.',
      default: 0,
      control: {type: 'slider', min: 0, max: 1, step: 0.05}
    },
    {
      name: 'float',
      type: 'boolean',
      optional: true,
      description: 'Lets the text bob and sway while it is not hovered.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'fontSize',
      type: 'string',
      optional: true,
      description: 'Any CSS font size.',
      default: 'clamp(3rem, 12vw, 7rem)',
      control: {type: 'select', options: ['clamp(2.5rem,  9vw,  5.5rem)', 'clamp(3rem,  12vw,  7rem)', 'clamp(4rem,  15vw,  8.5rem)']}
    },
    {
      name: 'fontWeight',
      type: 'number | string',
      optional: true,
      description: 'The font weight of every layer.',
      default: 900,
      control: {type: 'select', options: [700, 800, 900]}
    },
    {
      name: 'shadow',
      type: 'boolean',
      optional: true,
      description: 'Casts a soft shadow behind the extrusion.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'outline',
      type: 'boolean',
      optional: true,
      description: 'Draws the extrusion as stacked outlines instead of solid layers.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'intro',
      type: 'boolean',
      optional: true,
      description: 'Grows the extrusion out from the flat face on mount.',
      default: true,
      control: { type: 'switch' }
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
