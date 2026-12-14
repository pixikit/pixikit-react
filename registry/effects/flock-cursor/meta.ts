import type { ItemMeta } from '../../types';

export default {
  name: 'flock-cursor',
  title: 'Flock Cursor',
  description: 'A swarm of particles eddies around the pointer, streams behind it when it rushes, pours around the buttons it hovers and bursts on click.',
  kind: 'effect',
  category: 'interaction',
  categories: ['interaction'],
  access: 'free',
  order: 224,
  prompt: 'Use <FlockCursor className="h-96 bg-neutral-950">hero content</FlockCursor>: it is a box that draws the swarm behind its children. The defaults are white on dark; set lightMode on light pages or pass color. count goes up to 2000, size is the particle size in pixels and shape picks dot, streak or square. spread is the swarm radius; speed, swirl and wander shape how it churns at rest; tail is how far it streams behind a fast pointer and trail the motion blur; depth makes near particles bigger and far ones fainter. targets is a selector for the elements the swarm pours around while they are hovered (empty turns it off). idle chooses what it does when the pointer is away: roam, gather in the middle or hide. clickEffect is burst, pulse or none; accentColor tints rushing particles and the click. hideCursor swaps the system cursor for a dot, intro swirls the swarm in on mount and enabled shows or hides it. backgroundColor, opacity and blendMode style the canvas; follow smooths how the swarm chases the pointer, and velocityActivation (with velocityScale, idleStrength, decay) makes pointer speed drive its strength; cursorInteraction off ignores the pointer; seed fixes the layout, resolution snaps particles to a pixel grid, flow expand keeps a ring, and sizeSpread, falloff and falloffCurve shape particle sizes.',
  thumb: {
    props: { className: 'h-80 rounded-xl bg-[#0f0e14]', count: 400 },
    script: [
      { type: 'move', from: [15, 65], to: [70, 40], ms: 900 },
      { type: 'click', at: [70, 40] },
      { type: 'move', from: [70, 40], to: [30, 55], ms: 900 },
    ],
  },
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      source: 'flock-cursor.tsx',
      target: 'components/effects/flock-cursor.tsx',
    },
  ],
  component: 'FlockCursor',
  props: [
    {
      name: 'scope',
      type: "'container' | 'page'",
      optional: true,
      description: 'Fills its own box, or the whole page behind everything.',
      default: 'container',
      control: { type: 'select', options: ['container', 'page'] },
    },
    {
      name: 'children',
      type: 'ReactNode',
      optional: true,
      description: 'Content the swarm flows behind, such as a hero with buttons.',
      control: null,
    },
    {
      name: 'count',
      type: 'number',
      optional: true,
      description: 'Number of particles in the swarm, up to 2000.',
      default: 800,
      control: { type: 'slider', min: 40, max: 2000, step: 10 },
    },
    {
      name: 'size',
      type: 'number',
      optional: true,
      description: 'Size of each particle, in pixels.',
      default: 2.6,
      control: {
        type: 'slider',
        min: 1,
        max: 8,
        step: 0.1,
        unit: 'px',
      },
    },
    {
      name: 'shape',
      type: "'dot' | 'streak' | 'square'",
      optional: true,
      description: 'Shape of each particle.',
      default: 'dot',
      control: { type: 'select', options: ['dot', 'streak', 'square'] },
    },
    {
      name: 'color',
      type: 'string',
      optional: true,
      description: 'Colour of the particles; near black in light mode.',
      default: '#ffffff',
      control: { type: 'color' },
    },
    {
      name: 'accentColor',
      type: 'string',
      optional: true,
      description: 'Colour particles take on when they rush and when you click; the particle colour by default.',
      control: { type: 'color' },
    },
    {
      name: 'spread',
      type: 'number',
      optional: true,
      description: 'Radius of the swarm around the pointer, in pixels.',
      default: 90,
      control: {
        type: 'slider',
        min: 40,
        max: 200,
        step: 5,
        unit: 'px',
      },
    },
    {
      name: 'speed',
      type: 'number',
      optional: true,
      description: 'How lively the swarm churns and turns while the pointer rests.',
      default: 1,
      control: { type: 'slider', min: 0, max: 3, step: 0.1 },
    },
    {
      name: 'swirl',
      type: 'number',
      optional: true,
      description: 'How much the swarm curls into eddies and how long they keep turning, 0 (calm) to 1 (stormy).',
      default: 0.6,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'tail',
      type: 'number',
      optional: true,
      description: 'How far the swarm streams behind a fast pointer, 0 (tight) to 1 (a long trailing tail).',
      default: 0.5,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'trail',
      type: 'number',
      optional: true,
      description: 'Motion blur on fast particles.',
      default: 0.6,
      control: { type: 'slider', min: 0, max: 3, step: 0.05 },
    },
    {
      name: 'wander',
      type: 'number',
      optional: true,
      description: 'How restlessly the swarm folds and drifts on its own.',
      default: 0.5,
      control: { type: 'slider', min: 0, max: 2, step: 0.05 },
    },
    {
      name: 'depth',
      type: 'number',
      optional: true,
      description: 'How much near particles grow and far ones shrink and fade, 0 (flat) to 1 (deep).',
      default: 0.7,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'targets',
      type: 'string',
      optional: true,
      description: 'Elements inside the swarm that it pours around while hovered; an empty string turns this off.',
      default: 'a, button, [data-swarm-target]',
      control: { type: 'text' },
    },
    {
      name: 'idle',
      type: "'roam' | 'gather' | 'hide'",
      optional: true,
      description: 'What the swarm does while the pointer is away: drift around the area, wait in the middle, or fade out.',
      default: 'roam',
      control: { type: 'select', options: ['roam', 'gather', 'hide'] },
    },
    {
      name: 'clickEffect',
      type: "'burst' | 'pulse' | 'none'",
      optional: true,
      description: 'What a click does: `burst` splashes the swarm outward in a curl, `pulse` sends a wave of light through it.',
      default: 'burst',
      control: { type: 'select', options: ['burst', 'pulse', 'none'] },
    },
    {
      name: 'hideCursor',
      type: 'boolean',
      optional: true,
      description: 'Hides the system cursor over the component and marks the pointer with a dot.',
      default: false,
      control: { type: 'switch' },
    },
    {
      name: 'intro',
      type: 'boolean',
      optional: true,
      description: 'Swirls the swarm in from across the area on mount.',
      default: true,
      control: { type: 'switch' },
    },
    {
      name: 'enabled',
      type: 'boolean',
      optional: true,
      description: 'Shows and animates the swarm.',
      default: true,
      control: { type: 'switch' },
    },
    {
      name: 'lightMode',
      type: 'boolean',
      optional: true,
      description: 'Uses near black particles by default and keeps them crisp, for light backgrounds.',
      default: false,
      control: { type: 'switch' },
    },
    {
      name: 'dpr',
      type: 'number',
      optional: true,
      description: 'Highest device pixel ratio drawn; capped at 2.',
      default: 2,
      control: { type: 'slider', min: 0.5, max: 2, step: 0.25 },
    },
    { name: 'className', type: 'string', optional: true, control: null },
    { name: 'style', type: 'CSSProperties', optional: true, control: null },
    {
      "name": "backgroundColor",
      "type": "string",
      "optional": true,
      "default": "transparent",
      "description": "A fill behind the swarm.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "opacity",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "Overall opacity of the swarm, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "blendMode",
      "type": "'auto' | 'normal' | 'additive'",
      "optional": true,
      "default": "auto",
      "description": "How particles blend: auto adds light on dark backgrounds and paints plainly in light mode.",
      "control": {
        "type": "select",
        "options": [
          "auto",
          "normal",
          "additive"
        ]
      }
    },
    {
      "name": "cursorInteraction",
      "type": "boolean",
      "optional": true,
      "default": true,
      "description": "Let the swarm follow the pointer; off, it keeps to its idle behaviour.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "follow",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How quickly the swarm catches up with the pointer; 0 follows at once.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 20,
        "step": 0.5
      }
    },
    {
      "name": "velocityActivation",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Drive the swarm with pointer speed: it fades in as the pointer moves and out as it stops.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "velocityScale",
      "type": "number",
      "optional": true,
      "default": 1.6,
      "description": "Pointer speed, in thousands of pixels per second, needed to reach full strength.",
      "control": {
        "type": "slider",
        "min": 0.2,
        "max": 5,
        "step": 0.1
      }
    },
    {
      "name": "idleStrength",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Strength the swarm holds while the pointer rests, with velocityActivation.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "decay",
      "type": "number",
      "optional": true,
      "default": 1.2,
      "description": "How quickly the swarm fades once the pointer stops, with velocityActivation. Lower values linger.",
      "control": {
        "type": "slider",
        "min": 0.2,
        "max": 6,
        "step": 0.1
      }
    },
    {
      "name": "seed",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Seed for the particles' layout; 0 is random every time.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 5,
        "step": 0.1
      }
    },
    {
      "name": "resolution",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Snap particles to a pixel grid this many cells wide; 0 draws them freely.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 160,
        "step": 4
      }
    },
    {
      "name": "flow",
      "type": "'contract' | 'expand'",
      "optional": true,
      "default": "contract",
      "description": "contract gathers particles around the pointer; expand keeps them in a ring around it.",
      "control": {
        "type": "select",
        "options": [
          "contract",
          "expand"
        ]
      }
    },
    {
      "name": "sizeSpread",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "How much particle size varies, 0 (all alike) and up.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 5,
        "step": 0.1
      }
    },
    {
      "name": "falloff",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How much particles shrink towards the swarm's edge, 0 (not at all) and up.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 2,
        "step": 0.05
      }
    },
    {
      "name": "falloffCurve",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "Shape of the falloff: low values keep the middle large, high values shrink only near the edge.",
      "control": {
        "type": "slider",
        "min": 0.2,
        "max": 4,
        "step": 0.1
      }
    },
  ],
} satisfies ItemMeta;
