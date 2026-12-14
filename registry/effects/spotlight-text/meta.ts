import type { ItemMeta } from '../../types';

export default {
  name: 'spotlight-text',
  title: 'Spotlight Text',
  description: 'Outlined text that fills with ink under a spotlight that follows the pointer.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 2,
  prompt: 'Render <SpotlightText /> as an oversized wordmark, often the last thing in a footer. Set text, fontSize (a pixel number or a CSS length such as "clamp(4rem, 20vw, 14rem)"; the line shrinks to fit its container), fontFamily and fontWeight. strokeColor draws the outline and fillColor the ink the spotlight reveals; radius sets the spotlight size. Turn on riseOnScroll for the letters to rise into place as the footer scrolls in. baseOpacity fills the text dimly outside the spotlight, tint adds a glow, softness and trail shape the edge and fade, follow smooths the pointer, idle (drift or center) keeps a light on without a pointer, clickToReveal lights the whole text, maxWidth wraps it, and ref gives lightsOn() and lightsOff().',
  thumb: {
    props: { fontSize: 72, radius: 70 },
    script: [
      { type: 'move', from: [15, 50], to: [85, 50], ms: 1400 },
      { type: 'move', from: [85, 50], to: [40, 50], ms: 900 },
    ],
  },
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'spotlight-text.tsx', target: 'components/effects/spotlight-text.tsx' }],
  component: 'SpotlightText',
  props: [
    {
      name: 'text',
      type: 'string',
      optional: true,
      default: 'Spotlight',
      description: 'The words drawn in outline.',
      control: { type: 'text' },
    },
    {
      name: 'radius',
      type: 'number',
      optional: true,
      default: 160,
      description: 'How far the spotlight reaches from the pointer, in pixels.',
      control: { type: 'slider', min: 40, max: 400, step: 10, unit: 'px' },
    },
    {
      name: 'strokeColor',
      type: 'string',
      optional: true,
      default: 'var(--muted-foreground)',
      description: 'The outline of the letters.',
      control: { type: 'color' },
    },
    {
      name: 'fillColor',
      type: 'string',
      optional: true,
      default: 'currentColor',
      description: 'The ink the spotlight reveals. `currentColor` follows the text colour.',
      control: { type: 'color' },
    },
    {
      name: 'fontSize',
      type: 'number | string',
      optional: true,
      default: 160,
      description: 'The letters\' size: a number in pixels or any CSS length. It shrinks to fit a narrower container.',
      control: { type: 'slider', min: 24, max: 400, step: 4, unit: 'px' },
    },
    {
      name: 'fontFamily',
      type: 'string',
      optional: true,
      default: 'inherit',
      description: 'Any CSS font-family; `inherit` keeps the page font.',
      control: {
        type: 'select',
        options: [
          'inherit',
          'ui-sans-serif, system-ui, sans-serif',
          'ui-serif, Georgia, serif',
          'ui-monospace, SFMono-Regular, Menlo, monospace',
          'ui-rounded, system-ui, sans-serif',
        ],
      },
    },
    {
      name: 'fontWeight',
      type: 'number',
      optional: true,
      default: 700,
      description: 'The letters\' weight, 100 to 900.',
      control: { type: 'slider', min: 100, max: 900, step: 100 },
    },
    {
      name: 'riseOnScroll',
      type: 'boolean',
      optional: true,
      default: false,
      description: 'The letters rise into place as the text scrolls into view.',
      control: { type: 'switch' },
    },
    {
      name: 'className',
      type: 'string',
      optional: true,
      control: null,
    },
    {
      "name": "as",
      "type": "'div' | 'p' | 'span' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'",
      "optional": true,
      "default": "div",
      "description": "The element the text renders in.",
      "control": {
        "type": "select",
        "options": [
          "div",
          "p",
          "span",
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
      "name": "letterSpacing",
      "type": "string",
      "optional": true,
      "default": "-0.03em",
      "description": "Space between letters as a CSS length.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "lineHeight",
      "type": "number",
      "optional": true,
      "default": 1.1,
      "description": "Line height as a multiple of the size.",
      "control": {
        "type": "slider",
        "min": 0.8,
        "max": 2,
        "step": 0.05
      }
    },
    {
      "name": "align",
      "type": "'left' | 'center' | 'right'",
      "optional": true,
      "default": "center",
      "description": "Text alignment.",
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
      "name": "maxWidth",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "A CSS width such as 20ch; the text wraps inside it instead of staying on one line. Empty keeps one line.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "color",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "The text colour the ink follows when fillColor is currentColor; empty inherits.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "tint",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "A glow colour around the lit letters; empty adds none.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "baseOpacity",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How visible the text is outside the spotlight, from 0 (outline only) to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 0.6,
        "step": 0.02
      }
    },
    {
      "name": "softness",
      "type": "number",
      "optional": true,
      "default": 0.6,
      "description": "How soft the spotlight edge is, from 0 (hard) to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "trail",
      "type": "number",
      "optional": true,
      "default": 0.5,
      "description": "How slowly the light fades out when the pointer leaves, from 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "follow",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "How tightly the light follows the pointer, from 0 (lazy) to 1 (immediate).",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "idle",
      "type": "'none' | 'drift' | 'center'",
      "optional": true,
      "default": "none",
      "description": "What the light does without a pointer: wander across the text, rest at its centre, or stay off.",
      "control": {
        "type": "select",
        "options": [
          "none",
          "drift",
          "center"
        ]
      }
    },
    {
      "name": "driftSpeed",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "How fast the light wanders when idle is drift.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "clickToReveal",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Clicking switches the lights on, bringing the whole text to full brightness; clicking again returns to the spotlight.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "interactive",
      "type": "boolean",
      "optional": true,
      "default": true,
      "description": "Let the pointer move the light.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "ref",
      "type": "Ref<SpotlightTextHandle>",
      "optional": true,
      "description": "Imperative controls: lightsOn() and lightsOff().",
      "control": null
    },
  ],
} satisfies ItemMeta;
