import type { ItemMeta } from '../../types';

export default {
  name: 'silk-trail',
  title: 'Silk Trail',
  description: 'Flat silk ribbons stream behind the pointer, one per colour, and fold back into it when it stops.',
  kind: 'effect',
  category: 'interaction',
  categories: ['interaction'],
  access: 'free',
  order: 228,
  prompt: 'Drop <SilkTrail /> inside a relative section (scope "container") or set scope "page" for the whole viewport. colors draws one ribbon per colour, back to front. shape picks the width profile: lens swells in the middle, comet is widest at the pointer, even stays level. thickness and spread are pixels; length makes the trail longer and lazier; stiffness is how tightly it chases and bounce how far it overshoots when the pointer stops. wave rolls a ripple along each ribbon, softness blurs the edges into light trails, fade thins the tail out. The ribbons collapse to nothing when the pointer rests and it never takes clicks. taper narrows the tail; twist, spin, shade and backColors turn the ribbons over like silk; follow smooths the head; flick twirls on click; autoplay keeps an invisible hand moving (autoplaySpeed, idleDelay); interactive and paused switch the pointer and the motion; ref gives flick() and reset().',
  thumb: {
    props: { className: 'relative h-80 w-full rounded-xl' },
    script: [
      { type: 'move', from: [15, 65], to: [85, 35], ms: 900 },
      { type: 'move', from: [85, 35], to: [30, 55], ms: 900 },
    ],
  },
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      source: 'silk-trail.tsx',
      target: 'components/effects/silk-trail.tsx',
    },
  ],
  component: 'SilkTrail',
  props: [
    {
      name: 'scope',
      type: "'container' | 'page'",
      optional: true,
      description: 'Where the ribbons follow the pointer: the nearest positioned parent, or the whole page.',
      default: 'container',
      control: { type: 'select', options: ['container', 'page'] },
    },
    {
      name: 'colors',
      type: 'string[]',
      optional: true,
      description: 'One ribbon is drawn for each colour, from back to front; any CSS colours.',
      default: ['#3847ff', '#7c84ff', '#c7cbff'],
      control: { type: 'colors' },
    },
    {
      name: 'shape',
      type: "'lens' | 'comet' | 'even'",
      optional: true,
      description: 'Width along each ribbon: `lens` swells in the middle, `comet` is widest at the pointer, `even` stays level.',
      default: 'lens',
      control: { type: 'select', options: ['lens', 'comet', 'even'] },
    },
    {
      name: 'thickness',
      type: 'number',
      optional: true,
      description: 'Width of each ribbon at its widest, in pixels.',
      default: 30,
      control: {
        type: 'slider',
        min: 4,
        max: 80,
        step: 1,
        unit: 'px',
      },
    },
    {
      name: 'length',
      type: 'number',
      optional: true,
      description: 'How far the ribbons trail behind the pointer; higher values leave longer, lazier trails.',
      default: 1.4,
      control: { type: 'slider', min: 0.3, max: 3, step: 0.1 },
    },
    {
      name: 'spread',
      type: 'number',
      optional: true,
      description: 'Space between the ribbons, in pixels.',
      default: 18,
      control: {
        type: 'slider',
        min: 0,
        max: 60,
        step: 1,
        unit: 'px',
      },
    },
    {
      name: 'stiffness',
      type: 'number',
      optional: true,
      description: 'How tightly the ribbons chase the pointer, 0 to 1.',
      default: 0.5,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'bounce',
      type: 'number',
      optional: true,
      description: 'How far the ribbons overshoot and swing back when the pointer stops or turns, 0 to 1.',
      default: 0.5,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'wave',
      type: 'number',
      optional: true,
      description: 'A wave that rolls along each ribbon, 0 to 1.',
      default: 0,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'softness',
      type: 'number',
      optional: true,
      description: 'Blurs the ribbon edges into soft light trails, 0 to 1.',
      default: 0,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'opacity',
      type: 'number',
      optional: true,
      description: 'Opacity of the ribbons.',
      default: 1,
      control: { type: 'slider', min: 0.1, max: 1, step: 0.05 },
    },
    {
      name: 'fade',
      type: 'boolean',
      optional: true,
      description: 'Fades each ribbon out toward its tail.',
      default: false,
      control: { type: 'switch' },
    },
    {
      name: 'backgroundColor',
      type: 'string',
      optional: true,
      description: 'Colour behind the ribbons; transparent by default.',
      default: 'transparent',
      control: { type: 'color' },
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
      "name": "taper",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How much each ribbon narrows towards its tail, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "twist",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Degrees the ribbons twist along their length; where they turn edge-on they narrow to a line.",
      "control": {
        "type": "slider",
        "min": -360,
        "max": 360,
        "step": 5,
        "unit": "°"
      }
    },
    {
      "name": "spin",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Degrees per second the twist keeps turning.",
      "control": {
        "type": "slider",
        "min": -120,
        "max": 120,
        "step": 5,
        "unit": "°/s"
      }
    },
    {
      "name": "shade",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Darkens the ribbons where they twist away from view, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "backColors",
      "type": "string[]",
      "optional": true,
      "default": [],
      "description": "The colour each ribbon shows on its back where it twists over; empty darkens the front colour.",
      "control": {
        "type": "colors"
      }
    },
    {
      "name": "follow",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Seconds the head of the ribbons takes to catch up with the pointer; 0 follows at once.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 0.3,
        "step": 0.01,
        "unit": "s"
      }
    },
    {
      "name": "flick",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Clicking twirls the head in a small loop, throwing a curl down the ribbons. The direction alternates with each click.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "autoplay",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Until the pointer arrives, and again after it rests, an invisible hand keeps the ribbons flowing.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "autoplaySpeed",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "How fast the invisible hand moves.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 3,
        "step": 0.1
      }
    },
    {
      "name": "idleDelay",
      "type": "number",
      "optional": true,
      "default": 1.5,
      "description": "Seconds the pointer rests before the invisible hand takes over.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 3,
        "step": 0.1,
        "unit": "s"
      }
    },
    {
      "name": "interactive",
      "type": "boolean",
      "optional": true,
      "default": true,
      "description": "Let the pointer and touch lead the ribbons.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "paused",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Freezes the ribbons.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "children",
      "type": "ReactNode",
      "optional": true,
      "description": "Content shown in the same area, under the ribbons.",
      "control": null
    },
    {
      "name": "ref",
      "type": "Ref<SilkTrailHandle>",
      "optional": true,
      "description": "Imperative controls: flick() twirls the ribbons and reset() gathers them into the pointer.",
      "control": null
    },
  ],
} satisfies ItemMeta;
