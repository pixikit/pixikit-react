import type { ItemMeta } from '../../types';

export default {
  name: 'scramble-decode',
  title: 'Scramble Decode',
  description: 'Text that decodes from scrambled glyphs into the real letters, on hover, in view or on click, all at once or near the cursor.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 144,
  thumb: { props: { text: 'Decoding the signal', animateOn: 'view', loop: true, sequential: true, parentClassName: 'text-4xl font-medium' } },
  prompt: 'Render <ScrambleDecode text="A short line" /> inside a heading or paragraph. animateOn is hover (default), view, inViewHover (once in view, then on every hover) or click (clickMode once or toggle). speed is the milliseconds per step and maxIterations the steps before letters settle; sequential reveals one letter per step from revealDirection. effect is scramble, flip or fade; scrambleColor tints scrambled letters. characters is the scramble pool, or set useOriginalCharsOnly. hoverRadius scrambles only the letters near the cursor. loop repeats with loopDelay between. className styles revealed letters, encryptedClassName scrambled ones, parentClassName the wrapper. as, fontSize, fontWeight, letterSpacing, lineHeight, align and color style the text. duration, scramble and rate time the reveal in seconds, from lays letters out blank, hover picks trail, replay or none, and ref.replay() decrypts again (animateOn mount or manual). The real text stays readable to screen readers; reduced motion shows it plain.',
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      source: 'scramble-decode.tsx',
      target: 'components/effects/scramble-decode.tsx',
    },
  ],
  component: 'ScrambleDecode',
  props: [
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The text to decrypt.',
      default: '',
      control: { type: 'text' },
    },
    {
      name: 'effect',
      type: "'scramble' | 'flip' | 'fade'",
      optional: true,
      description: 'How letters decode: scramble swaps glyphs in place, flip rolls each glyph in vertically and lands with a soft bounce, fade keeps scrambled glyphs faint and brightens them as they resolve.',
      default: 'scramble',
      control: { type: 'select', options: ['scramble', 'flip', 'fade'] },
    },
    {
      name: 'scrambleColor',
      type: 'string',
      optional: true,
      description: 'The colour of letters while they are scrambled; empty keeps the text colour.',
      default: '',
      control: { type: 'color' },
    },
    {
      name: 'speed',
      type: 'number',
      optional: true,
      description: 'Milliseconds between steps.',
      default: 50,
      control: {
        type: 'slider',
        min: 20,
        max: 200,
        step: 5,
        unit: 'ms',
      },
    },
    {
      name: 'maxIterations',
      type: 'number',
      optional: true,
      description: 'How many steps the letters scramble before settling when not sequential; with hoverRadius, how long letters keep scrambling after the cursor passes.',
      default: 10,
      control: { type: 'slider', min: 1, max: 40, step: 1 },
    },
    {
      name: 'sequential',
      type: 'boolean',
      optional: true,
      description: 'Reveal one letter per step instead of all at once.',
      default: false,
      control: { type: 'switch' },
    },
    {
      name: 'revealDirection',
      type: "'start' | 'end' | 'center' | 'random'",
      optional: true,
      description: 'Where the sequential reveal starts; random uncovers the letters in a shuffled order.',
      default: 'start',
      control: { type: 'select', options: ['start', 'end', 'center', 'random'] },
    },
    {
      name: 'useOriginalCharsOnly',
      type: 'boolean',
      optional: true,
      description: 'Scramble using only the letters already in the text.',
      default: false,
      control: { type: 'switch' },
    },
    {
      name: 'characters',
      type: 'string',
      optional: true,
      description: 'The pool of characters used while scrambling.',
      defaultCode: 'POOL',
      control: {
        type: 'select',
        options: [
          'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%^&*()_+',
          '0123456789ABCDEF',
          '01',
          '█▓▒░',
          '!@#$%^&*()_+-=[]{}<>?/',
          'auto',
        ],
      },
    },
    {
      name: 'animateOn',
      type: "'view' | 'hover' | 'inViewHover' | 'click' | 'mount' | 'manual'",
      optional: true,
      description: 'What starts the decryption; everything but hover starts scrambled, so the real text never flashes first. mount decrypts as soon as it renders, manual only through the ref.',
      default: 'hover',
      control: { type: 'select', options: ['view', 'hover', 'inViewHover', 'click', 'mount', 'manual'] },
    },
    {
      name: 'clickMode',
      type: "'once' | 'toggle'",
      optional: true,
      description: 'With click: decrypt once, or toggle back and forth.',
      default: 'once',
      control: { type: 'select', options: ['once', 'toggle'] },
    },
    {
      name: 'hoverRadius',
      type: 'number',
      optional: true,
      description: 'With hover: only letters within this many pixels of the cursor scramble, and settle once it passes. 0 decrypts the whole text.',
      default: 0,
      control: {
        type: 'slider',
        min: 0,
        max: 240,
        step: 10,
        unit: 'px',
      },
    },
    {
      name: 'loop',
      type: 'boolean',
      optional: true,
      description: 'After decrypting, hold, scramble again and repeat.',
      default: false,
      control: { type: 'switch' },
    },
    {
      name: 'loopDelay',
      type: 'number',
      optional: true,
      description: 'Milliseconds the decrypted text holds before scrambling again when looping.',
      default: 2000,
      control: {
        type: 'slider',
        min: 400,
        max: 5000,
        step: 100,
        unit: 'ms',
      },
    },
    {
      name: 'className',
      type: 'string',
      optional: true,
      description: 'Class names for revealed letters.',
      control: null,
    },
    {
      name: 'parentClassName',
      type: 'string',
      optional: true,
      description: 'Class names for the wrapper around all letters.',
      control: null,
    },
    {
      name: 'encryptedClassName',
      type: 'string',
      optional: true,
      description: 'Class names for letters that are still scrambled.',
      control: null,
    },
    {
      "name": "as",
      "type": "'span' | 'div' | 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'",
      "optional": true,
      "description": "The element the text renders in.",
      "default": "span",
      "control": {
        "type": "select",
        "options": [
          "span",
          "div",
          "p",
          "h1",
          "h2",
          "h3",
          "h4",
          "h5",
          "h6"
        ]
      }
    },
    {
      "name": "fontSize",
      "type": "number | string",
      "optional": true,
      "description": "Text size in pixels, or any CSS size; 0 inherits.",
      "default": 0,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 160,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "fontWeight",
      "type": "number",
      "optional": true,
      "description": "Text weight; 0 inherits.",
      "default": 0,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 900,
        "step": 100
      }
    },
    {
      "name": "letterSpacing",
      "type": "string",
      "optional": true,
      "description": "Space between letters as a CSS length; empty inherits.",
      "default": "",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "lineHeight",
      "type": "number",
      "optional": true,
      "description": "Line height as a multiple of the size; 0 inherits.",
      "default": 0,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 2,
        "step": 0.05
      }
    },
    {
      "name": "align",
      "type": "'inherit' | 'left' | 'center' | 'right'",
      "optional": true,
      "description": "Text alignment inside the element; inherit keeps the surrounding one.",
      "default": "inherit",
      "control": {
        "type": "select",
        "options": [
          "inherit",
          "left",
          "center",
          "right"
        ]
      }
    },
    {
      "name": "color",
      "type": "string",
      "optional": true,
      "description": "The text colour; empty inherits.",
      "default": "",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "scrambleOpacity",
      "type": "number",
      "optional": true,
      "description": "How visible letters are while scrambled, from 0 to 1.",
      "default": 1,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "from",
      "type": "'scrambled' | 'blank'",
      "optional": true,
      "description": "Where letters start: scrambled glyphs, or blank until each one begins to scramble.",
      "default": "scrambled",
      "control": {
        "type": "select",
        "options": [
          "scrambled",
          "blank"
        ]
      }
    },
    {
      "name": "duration",
      "type": "number",
      "optional": true,
      "description": "Seconds the whole reveal takes; 0 uses speed and maxIterations instead.",
      "default": 0,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 5,
        "step": 0.1,
        "unit": "s"
      }
    },
    {
      "name": "scramble",
      "type": "number",
      "optional": true,
      "description": "With duration: seconds each letter scrambles before it settles.",
      "default": 0.45,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 2,
        "step": 0.05,
        "unit": "s"
      }
    },
    {
      "name": "rate",
      "type": "number",
      "optional": true,
      "description": "With duration: glyph swaps per second.",
      "default": 14,
      "control": {
        "type": "slider",
        "min": 2,
        "max": 60,
        "step": 1
      }
    },
    {
      "name": "hover",
      "type": "'auto' | 'trail' | 'replay' | 'none'",
      "optional": true,
      "description": "What the pointer does: auto follows hoverRadius, trail scrambles the letters it crosses, replay decrypts the whole text again on entering, none ignores it.",
      "default": "auto",
      "control": {
        "type": "select",
        "options": [
          "auto",
          "trail",
          "replay",
          "none"
        ]
      }
    },
    {
      "name": "onComplete",
      "type": "() => void",
      "optional": true,
      "description": "Called each time the text has fully decrypted.",
      "control": null
    },
    {
      "name": "ref",
      "type": "Ref<ScrambleDecodeHandle>",
      "optional": true,
      "description": "Imperative control: replay() decrypts the text again.",
      "control": null
    },
  ],
} satisfies ItemMeta;
