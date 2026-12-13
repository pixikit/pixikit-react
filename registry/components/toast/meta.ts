import type { ItemMeta } from '../../types';

export default {
  name: 'toast',
  title: 'Toast',
  description: 'Short messages from anywhere with toast(): success, error, info, promise and action, stacked at one edge.',
  kind: 'component',
  category: 'feedback',
  categories: ['feedback'],
  access: 'free',
  order: 911,
  prompt: 'Mount <Toaster position offset /> once near the root, then call toast(message, { description, action, duration, id }) from anywhere. Use toast.success, toast.error and toast.info for tones, toast.promise(promise, { loading, success, error }) for one toast that turns into the result, toast.dismiss(id?) to close one or all. The same id updates a toast in place. duration defaults to 4000 ms and Infinity keeps it. At most 3 show at once; they pause on hover and focus and close on a sideways drag.',
  thumb: { demo: true },
  dependencies: [],
  registryDependencies: ['layer'],
  files: [{ source: 'toast.tsx', target: 'components/pixikit/toast.tsx' }],
  component: 'Toaster',
  props: [
    {
      name: 'position',
      type: "'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'",
      optional: true,
      description: 'Where the toasts stack.',
      default: 'bottom-right',
      control: {
        type: 'select',
        options: [
          'top-left',
          'top-center',
          'top-right',
          'bottom-left',
          'bottom-center',
          'bottom-right',
        ],
      },
    },
    {
      name: 'offset',
      type: 'number',
      optional: true,
      description: 'Distance from the edges of the window, in pixels.',
      default: 16,
      control: { type: 'slider', min: 0, max: 64, step: 4, unit: 'px' },
    },
  ],
} satisfies ItemMeta;
