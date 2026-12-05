import type { ItemMeta } from '../../types';

export default {
  name: 'layer',
  title: 'Layer',
  description: 'Hooks for things that float above a page: dismissing on Escape and outside clicks, focus trapping, scroll locking, anchored positioning, exit presence and a portal.',
  kind: 'lib',
  category: 'lib',
  categories: ['lib'],
  access: 'free',
  order: 2,
  prompt: 'Import from @/lib/pixikit/layer. useDismiss(open, onClose, [panelRef, triggerRef]) closes only the topmost open layer on Escape or an outside pointerdown. useFocusTrap(ref, active, { initialFocus, returnFocus }) moves focus in, keeps Tab inside and gives focus back. useScrollLock(active) locks page scroll (counted). usePosition(anchorRef, floatingRef, { open, placement, offset, flip, shift, matchWidth }) returns { style, placement, arrow } for a position: fixed element. usePresence(open, duration) returns { mounted, state } so an exit transition can run; drive CSS with data-state. Also useControlledOpen, usePortal, originFor, tabbables and calm().',
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'layer.ts', target: 'lib/pixikit/layer.ts' }],
  props: [],
} satisfies ItemMeta;
