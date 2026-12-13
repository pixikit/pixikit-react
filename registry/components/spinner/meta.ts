import type { ItemMeta } from '../../types';

export default {
  name: 'spinner',
  title: 'Spinner',
  description: 'A loading indicator for buttons, rows and inline busy states: a spinning arc with a fading tail that draws in the current text colour.',
  kind: 'component',
  category: 'feedback',
  categories: ['feedback'],
  access: 'free',
  order: 730,
  prompt: 'Use <Spinner size="sm" label="Saving" /> for a busy state inside a button, a row or a line of text. It draws in currentColor, so it takes the colour of the text around it. size is xs, sm, md or lg; label is the accessible name (role status). Every other span prop is passed through.',
  thumb: { demo: true },
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'spinner.tsx', target: 'components/pixikit/spinner.tsx' }],
  component: 'Spinner',
  extends: ["Omit<ComponentProps<'span'>, keyof SpinnerProps>"],
  props: [
    {
      name: 'size',
      type: "'xs' | 'sm' | 'md' | 'lg'",
      optional: true,
      description: 'The size, matched to the text beside it.',
      default: 'sm',
      control: { type: 'select', options: ['xs', 'sm', 'md', 'lg'] },
    },
    {
      name: 'label',
      type: 'string',
      optional: true,
      description: 'The accessible name announced for the busy state.',
      default: 'Loading',
      control: { type: 'text' },
    },
    { name: 'className', type: 'string', optional: true, control: null },
  ],
} satisfies ItemMeta;
