import type { ItemMeta } from '../../types';

export default {
  name: 'origami-text',
  title: 'Origami Text',
  description: 'Text that unfolds into place like creased paper: every character, word or line is a panel that swings open in 3D, as paper, blinds or a flipped card, with crease shading, a loop and panels that fold away under the pointer.',
  kind: 'effect',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 169,
  thumb: { props: { fontSize: 64, trigger: 'loop' } },
  prompt: 'Render <OrigamiText text="Design unfolds" />. foldStyle picks paper (swings from the hinge edge), blinds (two slats) or flip (turns over like a card); splitBy picks what one panel is; hinge sets the edge and direction. trigger is mount, hover, scroll or loop (loopDelay holds the open text). stagger and staggerFrom shape the cascade. hoverRefold folds the panels near the pointer by refoldAngle within refoldRadius. Size, weight and colour are props; the colour follows the surrounding text by default.',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'origami-text.tsx', target: 'components/effects/origami-text.tsx' }],
  component: 'OrigamiText',
  props: [
    {
      name: 'text',
      type: 'string',
      optional: true,
      description: 'The text to split and fold into place. Line breaks are kept.',
      default: 'Design unfolds',
      control: { type: 'text' }
    },
    {
      name: 'foldStyle',
      type: '\'paper\' | \'blinds\' | \'flip\'',
      optional: true,
      description: 'How each panel folds: paper swings open from its hinge edge, blinds turns two slats open one after the other, flip turns it over like a card.',
      default: 'paper',
      control: { type: 'select', options: ['paper', 'blinds', 'flip'] }
    },
    {
      name: 'splitBy',
      type: '\'char\' | \'word\' | \'line\'',
      optional: true,
      description: 'Whether each character, word or line folds as its own panel.',
      default: 'char',
      control: { type: 'select', options: ['char', 'word', 'line'] }
    },
    {
      name: 'hinge',
      type: '\'top\' | \'bottom\' | \'left\' | \'right\'',
      optional: true,
      description: 'The edge each panel folds around. For blinds and flip it picks the axis and the turning direction.',
      default: 'top',
      control: { type: 'select', options: ['top', 'bottom', 'left', 'right'] }
    },
    {
      name: 'foldAngle',
      type: 'number',
      optional: true,
      description: 'How far the panels start folded away, in degrees. Past 90 they come over from behind.',
      default: 92,
      control: {type: 'slider', min: 30, max: 180, step: 1, unit: '°'}
    },
    {
      name: 'duration',
      type: 'number',
      optional: true,
      description: 'How long each panel takes to unfold, in seconds.',
      default: 0.65,
      control: {type: 'slider', min: 0.3, max: 1.6, step: 0.05, unit: 's'}
    },
    {
      name: 'stagger',
      type: 'number',
      optional: true,
      description: 'The delay between panels, in seconds.',
      default: 0.045,
      control: {type: 'slider', min: 0.01, max: 0.2, step: 0.005, unit: 's'}
    },
    {
      name: 'staggerFrom',
      type: '\'start\' | \'center\' | \'end\' | \'edges\' | \'random\'',
      optional: true,
      description: 'Where the cascade starts.',
      default: 'start',
      control: { type: 'select', options: ['start', 'center', 'end', 'edges', 'random'] }
    },
    {
      name: 'ease',
      type: 'string',
      optional: true,
      description: 'The easing of the unfold: \'power1\' to \'power4\', \'sine\', \'expo\', \'circ\', \'back\' or \'elastic\' with \'.in\', \'.out\' or \'.inOut\', or \'none\'.',
      default: 'power3.out',
      control: {type: 'select', options: ['power3.out', 'power2.out', 'power4.out', 'expo.out', 'circ.out', 'back.out(1.7)', 'elastic.out(1,  0.5)', 'power2.inOut', 'none']}
    },
    {
      name: 'perspective',
      type: 'number',
      optional: true,
      description: 'The camera distance for the fold, in pixels. Lower looks deeper.',
      default: 700,
      control: {type: 'slider', min: 300, max: 1200, step: 25, unit: 'px'}
    },
    {
      name: 'creaseShading',
      type: 'number',
      optional: true,
      description: 'How much a panel fades while it is folded, 0 to 1.',
      default: 0.55,
      control: {type: 'slider', min: 0, max: 1, step: 0.05}
    },
    {
      name: 'trigger',
      type: '\'mount\' | \'hover\' | \'scroll\' | \'loop\'',
      optional: true,
      description: 'When the text unfolds. Scroll replays each time it enters the view; loop holds the text, folds it back and plays again.',
      default: 'mount',
      control: { type: 'select', options: ['mount', 'hover', 'scroll', 'loop'] }
    },
    {
      name: 'loopDelay',
      type: 'number',
      optional: true,
      description: 'How long the open text holds before folding back, in seconds. Only for the loop trigger.',
      default: 1.4,
      control: {type: 'slider', min: 0, max: 4, step: 0.1, unit: 's'}
    },
    {
      name: 'hoverRefold',
      type: 'boolean',
      optional: true,
      description: 'Panels near the pointer fold partly away and ease back open once it passes.',
      default: false,
      control: { type: 'switch' }
    },
    {
      name: 'refoldRadius',
      type: 'number',
      optional: true,
      description: 'How far from the pointer panels react, in pixels.',
      default: 140,
      control: {type: 'slider', min: 40, max: 320, step: 10, unit: 'px'}
    },
    {
      name: 'refoldAngle',
      type: 'number',
      optional: true,
      description: 'How far a panel right under the pointer folds away, in degrees.',
      default: 45,
      control: {type: 'slider', min: 10, max: 120, step: 5, unit: '°'}
    },
    {
      name: 'fontSize',
      type: 'string | number',
      optional: true,
      description: 'The font size. Numbers are pixels.',
      default: 80,
      control: {type: 'slider', min: 44, max: 112, step: 2, unit: 'px'}
    },
    {
      name: 'fontWeight',
      type: 'string | number',
      optional: true,
      description: 'The font weight.',
      default: 800,
      control: {type: 'slider', min: 300, max: 900, step: 50}
    },
    {
      name: 'color',
      type: 'string',
      optional: true,
      description: 'The text colour. Follows the surrounding text by default.',
      default: 'currentColor',
      control: { type: 'color' }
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
