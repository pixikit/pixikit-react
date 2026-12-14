import type { ItemMeta } from '../../types';

export default {
  name: 'signal-glitch',
  title: 'Signal Glitch',
  description: 'Text that tears into shifted slices, split colours, a scanning band or swapped glyphs, all the time, on hover or on click.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 147,
  thumb: { props: { children: 'Glitch', fontSize: 110 } },
  prompt: 'Render <SignalGlitch>Word</SignalGlitch> for a hero word, an error state or a logo. mode is slices, rgb, scan or noise. trigger is always, hover or click (a burst of burstDuration seconds); enableOnHover is the same as trigger hover. intensity (0 to 1) sets how often and how far it glitches and speed slows the refresh. offset is the sideways shift in pixels, skew shears the text during a jolt, flicker adds dips in opacity. shadowColors are the glitch colours (a third is used by noise and scan) and enableShadows turns them off. radius makes hover work by distance from the text; letterSpacing, lineHeight and textAlign shape it, fadeIn fades it in and autoFit shrinks it to its container. color, fontSize and fontWeight style the text; color follows the surrounding text. The text stays readable to screen readers; reduced motion shows it still.',
  dependencies: [],
  registryDependencies: [],
  files: [
    { source: 'signal-glitch.tsx', target: 'components/effects/signal-glitch.tsx' },
  ],
  component: 'SignalGlitch',
  props: [
    {
      name: 'children',
      type: 'string',
      optional: true,
      description: 'The text that glitches.',
      default: '',
      control: null,
    },
    {
      name: 'mode',
      type: "'slices' | 'rgb' | 'scan' | 'noise'",
      optional: true,
      description: 'The style of glitch: slices shifts bands sideways, rgb splits it into jittering colour channels, scan sweeps a displaced band down through it, noise briefly swaps letters for glyphs.',
      default: 'slices',
      control: { type: 'select', options: ['slices', 'rgb', 'scan', 'noise'] },
    },
    {
      name: 'trigger',
      type: "'always' | 'hover' | 'click'",
      optional: true,
      description: 'When it glitches: all the time, while hovered, or in a short burst on each click.',
      default: 'always',
      control: { type: 'select', options: ['always', 'hover', 'click'] },
    },
    {
      name: 'speed',
      type: 'number',
      optional: true,
      description: 'A multiplier for the refresh delay; higher values slow the glitch down.',
      default: 0.5,
      control: { type: 'slider', min: 0.1, max: 5, step: 0.1 },
    },
    {
      name: 'intensity',
      type: 'number',
      optional: true,
      description: 'How often and how far it glitches, 0 (calm) to 1 (constant, wide jolts).',
      default: 0.5,
      control: { type: 'slider', min: 0, max: 1, step: 0.05 },
    },
    {
      name: 'burstDuration',
      type: 'number',
      optional: true,
      description: 'Seconds the burst lasts on each click, with the click trigger.',
      default: 0.6,
      control: {
        type: 'slider',
        min: 0.2,
        max: 3,
        step: 0.1,
        unit: 's',
      },
    },
    {
      name: 'flicker',
      type: 'boolean',
      optional: true,
      description: 'Add quick, subtle dips in opacity while it glitches.',
      default: false,
      control: { type: 'switch' },
    },
    {
      name: 'offset',
      type: 'number',
      optional: true,
      description: 'How far the glitched slices shift sideways, in pixels; the coloured shadows grow with it.',
      default: 10,
      control: {
        type: 'slider',
        min: 0,
        max: 40,
        step: 1,
        unit: 'px',
      },
    },
    {
      name: 'skew',
      type: 'number',
      optional: true,
      description: 'How far the text shears sideways during a jolt, in degrees.',
      default: 0,
      control: {
        type: 'slider',
        min: 0,
        max: 30,
        step: 1,
        unit: 'deg',
      },
    },
    {
      name: 'enableShadows',
      type: 'boolean',
      optional: true,
      description: 'Show the glitch colours; without them every mode stays in the text colour.',
      default: true,
      control: { type: 'switch' },
    },
    {
      name: 'shadowColors',
      type: 'string[]',
      optional: true,
      description: 'The glitch colours; the first two shift the slices and channels, a third joins the swapped glyphs and the scan.',
      default: ['#ff0000', '#00ffff'],
      control: { type: 'colors' },
    },
    {
      name: 'color',
      type: 'string',
      optional: true,
      description: 'The text colour; follows the surrounding text by default.',
      default: 'currentColor',
      control: { type: 'color' },
    },
    {
      name: 'fontSize',
      type: 'number | string',
      optional: true,
      description: 'The font size; numbers are pixels and 0 sizes it to the viewport.',
      default: 'clamp(2rem, 10vw, 8rem)',
      control: {
        type: 'slider',
        min: 0,
        max: 160,
        step: 4,
        unit: 'px',
      },
    },
    {
      name: 'fontWeight',
      type: 'number | string',
      optional: true,
      description: 'The font weight.',
      default: 900,
      control: { type: 'slider', min: 100, max: 900, step: 100 },
    },
    {
      name: 'enableOnHover',
      type: 'boolean',
      optional: true,
      description: 'Same as trigger hover: the glitch only runs while the text is hovered.',
      default: false,
      control: { type: 'switch' },
    },
    { name: 'className', type: 'string', optional: true, control: null },
    {
      "name": "radius",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "With hover: the glitch runs while the pointer is within this many pixels of the text, and swapped glyphs only appear in letters in reach. 0 keeps it to hovering the text itself.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 400,
        "step": 10,
        "unit": "px"
      }
    },
    {
      "name": "letterSpacing",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Space between letters, in pixels.",
      "control": {
        "type": "slider",
        "min": -10,
        "max": 50,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "lineHeight",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "Line height as a multiple of the size.",
      "control": {
        "type": "slider",
        "min": 0.5,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "textAlign",
      "type": "'left' | 'center' | 'right'",
      "optional": true,
      "default": "left",
      "description": "Text alignment when the text has several lines.",
      "control": {
        "type": "select",
        "options": [
          "left",
          "center",
          "right"
        ]
      }
    },
    {
      "name": "fadeIn",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "The text fades in when it first appears.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "autoFit",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Shrink the text to fit the width of its container.",
      "control": {
        "type": "switch"
      }
    },
  ],
} satisfies ItemMeta;
