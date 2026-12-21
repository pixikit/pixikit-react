export type NavTreeNode = {
  id: string;
  href?: string;
  exact?: boolean;
  count?: number;
  badge?: 'dot';
  children?: NavTreeNode[];
};

const clean = (path: string) => path.replace(/[?#].*$/, '').replace(/\/+$/, '');

function score(item: NavTreeNode, path: string): number {
  if (item.id === path) return Infinity;
  if (!item.href) return -1;
  const base = clean(item.href);
  const here = clean(path);
  if (here === base) return base.length + 1;
  if (!item.exact && base && here.startsWith(`${base}/`)) return base.length;
  return -1;
}

/** The id of the item `current` names: by id, else the item whose `href` is the path or a parent of it (the longest wins; `exact` items match only the path itself). */
export function matchCurrent(items: NavTreeNode[], current: string | undefined): string | undefined {
  if (!current) return undefined;
  let best: string | undefined;
  let top = -1;
  const walk = (list: NavTreeNode[]) => {
    for (const item of list) {
      const s = score(item, current);
      if (s === Infinity) {
        best = item.id;
        top = s;
      } else if (s >= 0 && s >= top) {
        best = item.id;
        top = s;
      }
      if (item.children) walk(item.children);
    }
  };
  walk(items);
  return best;
}

/** The ids from the top-level item down to `id`, itself included; empty when it is not in the tree. */
export function pathTo(items: NavTreeNode[], id: string | undefined): string[] {
  if (!id) return [];
  for (const item of items) {
    if (item.id === id) return [item.id];
    const below = item.children ? pathTo(item.children, id) : [];
    if (below.length) return [item.id, ...below];
  }
  return [];
}

/** Every item of the tree, parents before their children. */
export function flatten<T extends NavTreeNode>(items: T[]): T[] {
  return items.flatMap((item) => [item, ...flatten((item.children ?? []) as T[])]);
}

/** The first item without children, where a shell starts when nothing is current. */
export function firstLeaf<T extends NavTreeNode>(items: T[]): T | undefined {
  for (const item of items) {
    const found = item.children?.length ? firstLeaf(item.children as T[]) : item;
    if (found) return found;
  }
  return undefined;
}

const total = (item: NavTreeNode): number =>
  item.count ?? (item.children ?? []).reduce((sum, child) => sum + total(child), 0);

const dotted = (item: NavTreeNode): boolean => item.badge === 'dot' || (item.children ?? []).some(dotted);

/** The number a row shows: its own `count`, and on a closed section the sum of its children's counts when it has none. */
export function shownCount(item: NavTreeNode, open: boolean): number | undefined {
  if (item.count !== undefined) return item.count;
  if (open || !item.children?.length) return undefined;
  const sum = total(item);
  return sum > 0 ? sum : undefined;
}

/** Whether a row shows the dot: its own `badge`, and on a closed section any dot below it. */
export function shownDot(item: NavTreeNode, open: boolean): boolean {
  return item.badge === 'dot' || (!open && (item.children ?? []).some(dotted));
}
