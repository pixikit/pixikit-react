import type { ItemMeta } from '../../types';

export default {
  name: 'photo-trail',
  title: 'Photo Trail',
  description: 'Images pop up along the pointer path one after another, then shrink and fade away.',
  kind: 'effect',
  category: 'interaction',
  categories: ['interaction'],
  access: 'free',
  order: 227,
  prompt: 'Drop <PhotoTrail items={[...]} /> inside a relative section (scope "container") or set scope "page". items are the image addresses, shown in order and repeat; with none it uses gradient cards. size is the image width in pixels and aspectRatio its width over height; threshold is how far the pointer travels between images and lifetime how many seconds each stays. appearScale, zoom and flash shape the entrance; exitScale and drift the exit; rotation and sizeVariance add randomness; alignToMotion turns each image along the path; tilt leans images in 3D toward the nearest edge. stack keeps that many of the newest images in a pile instead of fading each on its own. Nothing shows at rest, it renders nothing under reduced motion and never takes clicks. frame (border or polaroid) with frameWidth, frameColor and shadow dresses the images; fit and position crop them; toss, friction, gravity, spin, depth, bounce, blur, motionBlur and desaturate shape the motion and look; maxCount, stacking and order control the pile; autoplay draws on its own, burst pops a ring on click, layer puts it behind content, paused stops it, and ref gives burst() and clear().',
  thumb: {
    props: { className: 'relative h-80 w-full rounded-xl bg-[#0f0e14]' },
    script: [
      { type: 'move', from: [15, 65], to: [85, 35], ms: 900 },
      { type: 'move', from: [85, 35], to: [30, 55], ms: 900 },
    ],
  },
  dependencies: [],
  registryDependencies: [],
  files: [
    { source: 'photo-trail.tsx', target: 'components/effects/photo-trail.tsx' },
  ],
  component: 'PhotoTrail',
  props: [
    {
      name: 'scope',
      type: "'container' | 'page'",
      optional: true,
      description: 'Where the trail appears: the nearest positioned parent, or the whole page.',
      default: 'container',
      control: { type: 'select', options: ['container', 'page'] },
    },
    {
      name: 'items',
      type: 'string[]',
      optional: true,
      description: 'The image addresses shown in turn; with none, soft gradient cards are used.',
      default: [],
      control: { type: 'list' },
    },
    {
      name: 'size',
      type: 'number | string',
      optional: true,
      description: 'Width of each image in pixels, or any CSS length.',
      default: 190,
      control: {
        type: 'slider',
        min: 80,
        max: 320,
        step: 5,
        unit: 'px',
      },
    },
    {
      name: 'aspectRatio',
      type: 'number',
      optional: true,
      description: 'Width divided by height for each image.',
      default: 1.1,
      control: { type: 'slider', min: 0.5, max: 2, step: 0.05 },
    },
    {
      name: 'radius',
      type: 'number | string',
      optional: true,
      description: 'Corner radius of the images, in pixels or any CSS length.',
      default: 15,
      control: {
        type: 'slider',
        min: 0,
        max: 60,
        step: 1,
        unit: 'px',
      },
    },
    {
      name: 'threshold',
      type: 'number',
      optional: true,
      description: 'How far the pointer travels, in pixels, before the next image appears.',
      default: 80,
      control: {
        type: 'slider',
        min: 20,
        max: 200,
        step: 5,
        unit: 'px',
      },
    },
    {
      name: 'lifetime',
      type: 'number',
      optional: true,
      description: 'Seconds an image stays before it fades out.',
      default: 0.4,
      control: {
        type: 'slider',
        min: 0.1,
        max: 2,
        step: 0.1,
        unit: 's',
      },
    },
    {
      name: 'appearScale',
      type: 'number',
      optional: true,
      description: 'Size an image starts at as it appears: 0 grows it from nothing, 1 shows it at full size right away.',
      default: 1,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'zoom',
      type: 'number',
      optional: true,
      description: 'How far each picture starts zoomed in before settling inside its frame; 1 turns it off.',
      default: 1,
      control: { type: 'slider', min: 1, max: 3, step: 0.05 },
    },
    {
      name: 'flash',
      type: 'number',
      optional: true,
      description: 'Brightness flash as an image appears, 0 to 1.',
      default: 0,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'exitScale',
      type: 'number',
      optional: true,
      description: 'Size an image shrinks or grows to while it fades out; 1 keeps its size.',
      default: 0.2,
      control: { type: 'slider', min: 0, max: 1.5, step: 0.05 },
    },
    {
      name: 'drift',
      type: 'number',
      optional: true,
      description: "How far images keep flying in the pointer's direction as they fade, 0 to 1.",
      default: 0,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'rotation',
      type: 'number',
      optional: true,
      description: 'Random tilt of each image, in degrees.',
      default: 0,
      control: {
        type: 'slider',
        min: 0,
        max: 30,
        step: 1,
        unit: '°',
      },
    },
    {
      name: 'sizeVariance',
      type: 'number',
      optional: true,
      description: 'Random size variation between images, 0 to 1.',
      default: 0,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'alignToMotion',
      type: 'boolean',
      optional: true,
      description: 'Turns each image to face the direction the pointer is moving.',
      default: false,
      control: { type: 'switch' },
    },
    {
      name: 'stack',
      type: 'number',
      optional: true,
      description: 'Keeps this many of the newest images on screen in a pile instead of fading each on its own; 0 turns it off.',
      default: 0,
      control: { type: 'slider', min: 0, max: 7, step: 1 },
    },
    {
      name: 'tilt',
      type: 'number',
      optional: true,
      description: 'Tilts images in 3D toward the edge where they appear, in degrees.',
      default: 0,
      control: {
        type: 'slider',
        min: 0,
        max: 40,
        step: 1,
        unit: '°',
      },
    },
    { name: 'className', type: 'string', optional: true, control: null },
    {
      "name": "fit",
      "type": "'cover' | 'contain'",
      "optional": true,
      "default": "cover",
      "description": "How the picture fills its frame.",
      "control": {
        "type": "select",
        "options": [
          "cover",
          "contain"
        ]
      }
    },
    {
      "name": "position",
      "type": "'center' | 'top' | 'bottom' | 'left' | 'right'",
      "optional": true,
      "default": "center",
      "description": "Which part of the picture stays in view when it is cropped.",
      "control": {
        "type": "select",
        "options": [
          "center",
          "top",
          "bottom",
          "left",
          "right"
        ]
      }
    },
    {
      "name": "frame",
      "type": "'none' | 'border' | 'polaroid'",
      "optional": true,
      "default": "none",
      "description": "A print frame around each image: a plain border or a polaroid with a wider bottom.",
      "control": {
        "type": "select",
        "options": [
          "none",
          "border",
          "polaroid"
        ]
      }
    },
    {
      "name": "frameWidth",
      "type": "number",
      "optional": true,
      "default": 8,
      "description": "Width of the frame, in pixels.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 24,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "frameColor",
      "type": "string",
      "optional": true,
      "default": "#faf8f4",
      "description": "Colour of the frame.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "shadow",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Strength of the drop shadow under each image, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "maxCount",
      "type": "number",
      "optional": true,
      "default": 40,
      "description": "The most images on screen at once.",
      "control": {
        "type": "slider",
        "min": 1,
        "max": 64,
        "step": 1
      }
    },
    {
      "name": "lean",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How much images lean into the direction the pointer is moving, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "toss",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How much of the pointer's speed an image keeps, so it slides on after it is dropped.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1.2,
        "step": 0.01
      }
    },
    {
      "name": "friction",
      "type": "number",
      "optional": true,
      "default": 0.4,
      "description": "How quickly a tossed image slows down, 0 (glides) to 1 (stops at once).",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "gravity",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Pixels per second squared an image falls by; negative values float up.",
      "control": {
        "type": "slider",
        "min": -1500,
        "max": 3000,
        "step": 50
      }
    },
    {
      "name": "depth",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How far images are scattered in depth, so some sit nearer than others.",
      "control": {
        "type": "slider",
        "min": -1,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "spin",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How far images spin while they last, in half turns.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "bounce",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How much an image overshoots as it lands, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "blur",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Blur an image starts with as it appears, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "motionBlur",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Blur added as an image leaves, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "desaturate",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How far the colour drains from the images, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "stacking",
      "type": "'newest' | 'oldest'",
      "optional": true,
      "default": "newest",
      "description": "Which image sits on top: the newest or the oldest.",
      "control": {
        "type": "select",
        "options": [
          "newest",
          "oldest"
        ]
      }
    },
    {
      "name": "order",
      "type": "'sequence' | 'random'",
      "optional": true,
      "default": "sequence",
      "description": "The order images appear in.",
      "control": {
        "type": "select",
        "options": [
          "sequence",
          "random"
        ]
      }
    },
    {
      "name": "autoplay",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Draw trails on its own with natural strokes while the pointer is away, and three seconds after it stops moving.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "autoplaySpeed",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "How fast the automatic strokes move.",
      "control": {
        "type": "slider",
        "min": 0.2,
        "max": 3,
        "step": 0.1
      }
    },
    {
      "name": "burst",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Images that pop out in a ring when you click or tap; 0 turns it off.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 64,
        "step": 1
      }
    },
    {
      "name": "layer",
      "type": "'front' | 'back'",
      "optional": true,
      "default": "front",
      "description": "Whether the trail sits over the content or behind it.",
      "control": {
        "type": "select",
        "options": [
          "front",
          "back"
        ]
      }
    },
    {
      "name": "backgroundColor",
      "type": "string",
      "optional": true,
      "default": "transparent",
      "description": "A fill behind the images.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "paused",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Stops new images from appearing.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "children",
      "type": "ReactNode",
      "optional": true,
      "description": "Content shown in the same area.",
      "control": null
    },
    {
      "name": "ref",
      "type": "Ref<PhotoTrailHandle>",
      "optional": true,
      "description": "Imperative controls: burst(x, y) throws a ring of images and clear() removes them all.",
      "control": null
    },
  ],
} satisfies ItemMeta;
