import type { ItemMeta } from '../../types';

export default {
  name: 'rise-on-scroll',
  title: 'Rise On Scroll',
  description: 'A big heading that assembles with the scroll: letters or words float up stretched out of a slot, roll in on a drum, gather from scattered spots, pull into focus or swell in on a wave, staggered in any order and tied to the scroll position.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 161,
  thumb: { props: { text: 'Float in' } },
  prompt: 'Render <RiseOnScroll>Heading</RiseOnScroll> (or pass text). effect is float, flip, scatter, blur or wave; splitBy chars or words; direction up or down; order start, end, center, edges or random. stagger and animationDuration shape the cascade, ease takes names like "back.inOut(2)" or "power3.out", distance is how far pieces travel (percent of their height) and stretch how tall they are pulled. scrollStart and scrollEnd are "<element edge> <viewport edge>" positions. For a scrolling box pass its ref as scrollContainerRef.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'rise-on-scroll.tsx', target: 'components/effects/rise-on-scroll.tsx' }],
  component: 'RiseOnScroll',
  props: [
    {
      name: 'children',
      type: 'ReactNode',
      optional: true,
      description: 'The text to animate. Plain text is split into letters or words; anything else moves in as one piece.',
      control: null
    },
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The text, when no children are given.',
      default: 'Float into view',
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
      name: 'effect',
      type: '\'float\' | \'flip\' | \'scatter\' | \'blur\' | \'wave\'',
      optional: true,
      description: 'How the pieces arrive: stretched up out of a slot, rolled in on a drum, gathered from random spots, pulled into focus, or growing in on a wave.',
      default: 'float',
      control: { type: 'select', options: ['float', 'flip', 'scatter', 'blur', 'wave'] }
    },
    {
      name: 'splitBy',
      type: '\'chars\' | \'words\'',
      optional: true,
      description: 'Animate each letter on its own or each word as one piece.',
      default: 'chars',
      control: { type: 'select', options: ['chars', 'words'] }
    },
    {
      name: 'direction',
      type: '\'up\' | \'down\'',
      optional: true,
      description: 'Whether the pieces come in from below or from above.',
      default: 'up',
      control: { type: 'select', options: ['up', 'down'] }
    },
    {
      name: 'order',
      type: '\'start\' | \'end\' | \'center\' | \'edges\' | \'random\'',
      optional: true,
      description: 'Which pieces go first. Random looks the same on every visit.',
      default: 'start',
      control: { type: 'select', options: ['start', 'end', 'center', 'edges', 'random'] }
    },
    {
      name: 'fromColor',
      type: 'string',
      optional: true,
      description: 'The colour the pieces start in before they settle into the text colour.',
      default: 'currentColor',
      control: { type: 'color' }
    },
    {
      name: 'animationDuration',
      type: 'number',
      optional: true,
      description: 'The length of each piece\'s move compared to the stagger. Higher values move the pieces more together.',
      default: 1,
      control: {type: 'slider', min: 0.2, max: 3, step: 0.1, unit: 's'}
    },
    {
      name: 'ease',
      type: 'string',
      optional: true,
      description: 'The easing: \'power1\' to \'power4\', \'sine\', \'expo\', \'circ\', \'back\' or \'elastic\' with \'.in\', \'.out\' or \'.inOut\', or \'none\'.',
      default: 'back.inOut(2)',
      control: {type: 'select', options: ['back.inOut(2)', 'power3.out', 'power2.inOut', 'expo.out', 'back.out(1.7)', 'elastic.out(1,  0.45)', 'none']}
    },
    {
      name: 'stagger',
      type: 'number',
      optional: true,
      description: 'The delay between pieces. Higher values form the text one piece at a time.',
      default: 0.03,
      control: {type: 'slider', min: 0.01, max: 0.2, step: 0.01, unit: 's'}
    },
    {
      name: 'distance',
      type: 'number',
      optional: true,
      description: 'How far the pieces travel, as a percentage of their height.',
      default: 120,
      control: {type: 'slider', min: 0, max: 300, step: 10, unit: '%'}
    },
    {
      name: 'stretch',
      type: 'number',
      optional: true,
      description: 'How tall the pieces are stretched while they rise in the float effect. 1 keeps their shape.',
      default: 2.3,
      control: {type: 'slider', min: 1, max: 4, step: 0.1}
    },
    {
      name: 'smoothing',
      type: 'number',
      optional: true,
      description: 'How long the pieces take to catch up with the scroll, in seconds. 0 ties them to it directly.',
      default: 0,
      control: {type: 'slider', min: 0, max: 2, step: 0.1, unit: 's'}
    },
    {
      name: 'scrollStart',
      type: 'string',
      optional: true,
      description: 'The scroll position where the animation starts, as "<element edge> <viewport edge>".',
      default: 'center bottom+=50%',
      control: { type: 'text' }
    },
    {
      name: 'scrollEnd',
      type: 'string',
      optional: true,
      description: 'The scroll position where the pieces settle. Text near the end of the page still settles fully.',
      default: 'bottom bottom-=40%',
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
