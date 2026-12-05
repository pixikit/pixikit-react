import type { ItemMeta } from '../../types';

export default {
  name: 'scroll-reveal-text',
  title: 'Scroll Reveal Text',
  description: 'Text that reveals piece by piece with the scroll: words, characters or lines brighten, sharpen and settle into place while the whole block levels out. Tie it to the scroll position or play it once on entry, with fade, rise, flip and scale effects and an optional highlight colour.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 160,
  thumb: { props: { mode: 'enter', text: 'Good ideas arrive one word at a time.' } },
  prompt: 'Render <ScrollRevealText>Your paragraph</ScrollRevealText> (or pass text). mode scrub ties the reveal to the scroll, enter plays it once in view. splitBy is words, chars or lines; effect is fade, rise, flip or scale. baseOpacity, blurStrength (with enableBlur), baseOffset and baseRotation set where pieces start. stagger spaces the pieces, smoothing makes the reveal trail the scroll. For a scrolling box pass its ref as scrollContainerRef. wordAnimationEnd and rotationEnd are "<element edge> <viewport edge>" positions such as "bottom bottom".',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'scroll-reveal-text.tsx', target: 'components/effects/scroll-reveal-text.tsx' }],
  component: 'ScrollRevealText',
  props: [
    {
      name: 'children',
      type: 'ReactNode',
      optional: true,
      description: 'The text to reveal. Plain text is split into words, characters or lines; anything else is revealed as one piece.',
      control: null
    },
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The text, when no children are given.',
      default: 'Good ideas rarely arrive all at once. They come into focus one word at a time, the way a room does when your eyes adjust to the dark.',
      control: { type: 'text' }
    },
    {
      name: 'scrollContainerRef',
      type: 'RefObject<HTMLElement | null>',
      optional: true,
      description: 'A ref to the element that scrolls. Leave it out to use the page.',
      control: null
    },
    {
      name: 'highlightColor',
      type: 'string',
      optional: true,
      description: 'An accent each piece lights up to while it is being revealed. Empty for no highlight.',
      default: '',
      control: { type: 'color' }
    },
    {
      name: 'mode',
      type: '\'scrub\' | \'enter\'',
      optional: true,
      description: 'Scrub ties the reveal to the scroll position; enter plays it once when the text scrolls into view.',
      default: 'scrub',
      control: { type: 'select', options: ['scrub', 'enter'] }
    },
    {
      name: 'splitBy',
      type: '\'words\' | \'chars\' | \'lines\'',
      optional: true,
      description: 'What each step of the reveal is. Lines regroup on resize.',
      default: 'words',
      control: { type: 'select', options: ['words', 'chars', 'lines'] }
    },
    {
      name: 'effect',
      type: '\'fade\' | \'rise\' | \'flip\' | \'scale\'',
      optional: true,
      description: 'How each piece appears: brightens in place, slides up from behind its baseline, stands up from flat, or pops up from small.',
      default: 'fade',
      control: { type: 'select', options: ['fade', 'rise', 'flip', 'scale'] }
    },
    {
      name: 'stagger',
      type: 'number',
      optional: true,
      description: 'The spacing between pieces. Higher values reveal them one at a time instead of in a soft wave. In enter mode it is in seconds.',
      default: 0.05,
      control: {type: 'slider', min: 0, max: 0.5, step: 0.005}
    },
    {
      name: 'duration',
      type: 'number',
      optional: true,
      description: 'How long each piece takes to appear in enter mode, in seconds.',
      default: 0.8,
      control: {type: 'slider', min: 0.2, max: 2, step: 0.05, unit: 's'}
    },
    {
      name: 'smoothing',
      type: 'number',
      optional: true,
      description: 'How long the reveal takes to catch up with the scroll, in seconds. 0 ties it to the scroll directly.',
      default: 0,
      control: {type: 'slider', min: 0, max: 2, step: 0.1, unit: 's'}
    },
    {
      name: 'enableBlur',
      type: 'boolean',
      optional: true,
      description: 'Starts each piece out of focus and sharpens it as it appears.',
      default: true,
      control: { type: 'switch' }
    },
    {
      name: 'blurStrength',
      type: 'number',
      optional: true,
      description: 'How blurred the pieces start, in pixels.',
      default: 4,
      control: {type: 'slider', min: 0, max: 20, step: 1, unit: 'px'}
    },
    {
      name: 'baseOpacity',
      type: 'number',
      optional: true,
      description: 'The opacity of the pieces before they are revealed, 0 to 1.',
      default: 0.1,
      control: {type: 'slider', min: 0, max: 1, step: 0.05}
    },
    {
      name: 'baseRotation',
      type: 'number',
      optional: true,
      description: 'The tilt of the whole block before it levels out, in degrees.',
      default: 3,
      control: {type: 'slider', min: 0, max: 10, step: 1, unit: '°'}
    },
    {
      name: 'baseOffset',
      type: 'number',
      optional: true,
      description: 'How far below its place each piece starts, in pixels.',
      default: 0,
      control: {type: 'slider', min: 0, max: 60, step: 1, unit: 'px'}
    },
    {
      name: 'rotationEnd',
      type: 'string',
      optional: true,
      description: 'The scroll position where the block finishes leveling out in scrub mode, as "<element edge> <viewport edge>".',
      default: 'bottom bottom',
      control: { type: 'text' }
    },
    {
      name: 'wordAnimationEnd',
      type: 'string',
      optional: true,
      description: 'The scroll position where every piece is fully revealed in scrub mode. Text near the end of the page still finishes.',
      default: 'bottom bottom',
      control: { type: 'text' }
    },
    {
      name: 'containerClassName',
      type: 'string',
      optional: true,
      description: 'Extra class names for the heading.',
      default: '',
      control: null
    },
    {
      name: 'textClassName',
      type: 'string',
      optional: true,
      description: 'Extra class names for the text.',
      default: '',
      control: null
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
