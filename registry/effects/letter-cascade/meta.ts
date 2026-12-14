import type { ItemMeta } from '../../types';

export default {
  name: 'letter-cascade',
  title: 'Letter Cascade',
  description: 'Text split into characters, words or lines that reveal one after another, with seven effects, loops and hover reactions.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 140,
  thumb: { props: { text: 'Hello, you!', trigger: 'load', loop: true, className: 'text-6xl font-bold tracking-tight' } },
  prompt: 'Render <LetterCascade text="A headline" tag="h1" /> for a hero line or section title. effect picks the reveal (rise, fade, blur, flip, pop, skew, wave); splitType animates chars, words or lines; delay is the milliseconds between pieces, duration the seconds each takes, staggerFrom where the stagger starts, mask clips each piece so it slides out from behind an edge. trigger is view (default), load, hover or click; loop replays it with loopDelay between. hoverEffect lift raises the pieces near the cursor, wave ripples from where it enters. color sets the text colour and accentColor a colour each piece passes through. from and to replace the effect with custom keyframes. separator splits at a custom string, direction picks the side pieces slide in from, blur adds a focus pull, respectReducedMotion false plays the motion anyway, and exitOnScrollOut animates out when scrolled away (onExitComplete fires after). The full text stays readable to screen readers; reduced motion shows it at once.',
  dependencies: [],
  registryDependencies: [],
  files: [
    { source: 'letter-cascade.tsx', target: 'components/effects/letter-cascade.tsx' },
  ],
  component: 'LetterCascade',
  props: [
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The text to animate.',
      default: '',
      control: { type: 'text' },
    },
    {
      name: 'tag',
      type: "'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span'",
      optional: true,
      description: 'The HTML tag to render.',
      default: 'p',
      control: { type: 'select', options: ['h1', 'h2', 'h3', 'p', 'span'] },
    },
    {
      name: 'effect',
      type: "'rise' | 'fade' | 'blur' | 'flip' | 'pop' | 'skew' | 'wave'",
      optional: true,
      description: 'The reveal: rise slides up, fade dissolves, blur pulls into focus, flip swings up in 3D, pop scales in with an overshoot, skew slides in leaning, wave lets a crest travel across.',
      default: 'rise',
      control: {
        type: 'select',
        options: ['rise', 'fade', 'blur', 'flip', 'pop', 'skew', 'wave'],
      },
    },
    {
      name: 'splitType',
      type: "'chars' | 'words' | 'lines' | 'words, chars'",
      optional: true,
      description: 'What a piece is: a character, a word or a line.',
      default: 'chars',
      control: { type: 'select', options: ['chars', 'words', 'lines'] },
    },
    {
      name: 'trigger',
      type: "'view' | 'load' | 'hover' | 'click'",
      optional: true,
      description: 'When the reveal plays; hover and click play it in view and replay it on every hover or click.',
      default: 'view',
      control: { type: 'select', options: ['view', 'load', 'hover', 'click'] },
    },
    {
      name: 'loop',
      type: 'boolean',
      optional: true,
      description: 'Animate the pieces out and back in, over and over.',
      default: false,
      control: { type: 'switch' },
    },
    {
      name: 'loopDelay',
      type: 'number',
      optional: true,
      description: 'Seconds between the end of a reveal and the next loop.',
      default: 1.5,
      control: {
        type: 'slider',
        min: 0,
        max: 5,
        step: 0.1,
        unit: 's',
      },
    },
    {
      name: 'hoverEffect',
      type: "'none' | 'lift' | 'wave'",
      optional: true,
      description: 'After the reveal: lift raises the pieces near the cursor, wave sends a ripple from where the cursor enters.',
      default: 'none',
      control: { type: 'select', options: ['none', 'lift', 'wave'] },
    },
    {
      name: 'color',
      type: 'string',
      optional: true,
      description: 'The text colour; empty follows the surrounding text.',
      default: '',
      control: { type: 'color' },
    },
    {
      name: 'accentColor',
      type: 'string',
      optional: true,
      description: 'A colour each piece passes through while it reveals.',
      default: '',
      control: { type: 'color' },
    },
    {
      name: 'delay',
      type: 'number',
      optional: true,
      description: 'Milliseconds between one piece and the next.',
      default: 50,
      control: {
        type: 'slider',
        min: 10,
        max: 500,
        step: 5,
        unit: 'ms',
      },
    },
    {
      name: 'duration',
      type: 'number',
      optional: true,
      description: 'Seconds each piece takes.',
      default: 1.25,
      control: {
        type: 'slider',
        min: 0.1,
        max: 3,
        step: 0.05,
        unit: 's',
      },
    },
    {
      name: 'ease',
      type: 'string',
      optional: true,
      description: "A CSS easing for the reveal; empty uses the effect's own.",
      default: '',
      control: {
        type: 'select',
        options: [
          '',
          'cubic-bezier(0.22,1,0.36,1)',
          'cubic-bezier(0.16,1,0.3,1)',
          'cubic-bezier(0.34,1.56,0.64,1)',
          'linear(0,0.36,0.75,0.9,1,0.94,1,0.98,1)',
          'linear(0,1.3,0.87,1.05,0.98,1.01,1)',
        ],
      },
    },
    {
      name: 'staggerFrom',
      type: "'start' | 'center' | 'end' | 'edges' | 'random'",
      optional: true,
      description: 'Where the stagger starts.',
      default: 'start',
      control: {
        type: 'select',
        options: ['start', 'center', 'end', 'edges', 'random'],
      },
    },
    {
      name: 'mask',
      type: 'boolean',
      optional: true,
      description: 'Clip each piece to its own box, so it slides out from behind an edge.',
      default: false,
      control: { type: 'switch' },
    },
    {
      name: 'from',
      type: 'Keyframe',
      optional: true,
      description: 'A custom starting keyframe for each piece; replaces the effect.',
      control: null,
    },
    {
      name: 'to',
      type: 'Keyframe',
      optional: true,
      description: 'A custom final keyframe for each piece; replaces the effect.',
      control: null,
    },
    {
      name: 'threshold',
      type: 'number',
      optional: true,
      description: 'How much of the text must be visible before it plays, 0 to 1.',
      default: 0.1,
      control: null,
    },
    {
      name: 'rootMargin',
      type: 'string',
      optional: true,
      description: 'The margin around the viewport for the visibility check.',
      default: '-100px',
      control: null,
    },
    {
      name: 'textAlign',
      type: "CSSProperties['textAlign']",
      optional: true,
      description: 'The text alignment.',
      default: 'center',
      control: { type: 'select', options: ['left', 'center', 'right'] },
    },
    {
      name: 'onLetterAnimationComplete',
      type: '() => void',
      optional: true,
      description: 'Called when the first reveal completes.',
      control: null,
    },
    { name: 'className', type: 'string', optional: true, control: null },
    {
      "name": "separator",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "Split the text at this string instead of at spaces; each part is one piece. Empty splits at spaces.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "direction",
      "type": "'auto' | 'top' | 'bottom' | 'left' | 'right'",
      "optional": true,
      "default": "auto",
      "description": "The side pieces slide in from; auto uses the effect's own motion.",
      "control": {
        "type": "select",
        "options": [
          "auto",
          "top",
          "bottom",
          "left",
          "right"
        ]
      }
    },
    {
      "name": "blur",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Pieces also pull into focus from a blur, on top of the effect.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "respectReducedMotion",
      "type": "boolean",
      "optional": true,
      "default": true,
      "description": "Show the text at once when the visitor prefers reduced motion.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "exitOnScrollOut",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Animate the pieces out when the text scrolls out of view, and back in when it returns.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "onExitComplete",
      "type": "() => void",
      "optional": true,
      "description": "Called each time the exit animation completes.",
      "control": null
    },
  ],
} satisfies ItemMeta;
