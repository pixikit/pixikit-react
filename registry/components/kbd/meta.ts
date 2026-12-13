import type { ItemMeta } from '../../types';

export default {
  name: 'kbd',
  title: 'Kbd',
  description: 'A keyboard key or shortcut drawn as a small keycap that fits inline in text, tooltips and menu rows. Mod becomes Command on Apple systems and Ctrl elsewhere.',
  kind: 'component',
  category: 'text',
  categories: ['text'],
  access: 'free',
  order: 731,
  prompt: 'Use <Kbd keys={["mod", "K"]} /> for a shortcut or <Kbd>Esc</Kbd> for one key. mod shows Command on Apple systems and Ctrl elsewhere; shift, alt, option, enter, esc and the arrow names (up, down, left, right) turn into symbols. size is sm (default) or md. It sits on the text baseline, so it fits in a sentence.',
  thumb: { demo: true },
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'kbd.tsx', target: 'components/pixikit/kbd.tsx' }],
  component: 'Kbd',
  extends: ["Omit<ComponentProps<'kbd'>, keyof KbdProps>"],
  props: [
    {
      name: 'children',
      type: 'ReactNode',
      optional: true,
      description: 'One key as text. Use `keys` for a shortcut with several keys.',
      control: null,
    },
    {
      name: 'keys',
      type: 'string[]',
      optional: true,
      description: "A shortcut as a list of keys, such as `['mod', 'K']`. `mod` is Command on Apple systems and Ctrl elsewhere; `shift`, `alt`, `option`, `enter`, `esc` and the arrow names turn into their symbols.",
      control: null,
    },
    {
      name: 'size',
      type: "'sm' | 'md'",
      optional: true,
      description: 'The size of the keycaps.',
      default: 'sm',
      control: { type: 'select', options: ['sm', 'md'] },
    },
    { name: 'className', type: 'string', optional: true, control: null },
  ],
} satisfies ItemMeta;
