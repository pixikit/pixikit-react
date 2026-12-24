'use client';

import type { CSSProperties, ElementType, MouseEvent, ReactNode } from 'react';
import { matchCurrent } from '@/lib/pixikit/nav-tree';

export type TabBarProps = {
  /** The destinations, in order; the action takes the middle slot. `exact` matches a path only when it is the item's href itself. An item with `onClick` and no href is a button that runs the handler (for example to open a sheet) instead of navigating. A badge is a count or a short text; 0 and empty hide it. */
  items?: { id: string; label: string; icon: ReactNode; href?: string; exact?: boolean; badge?: number | string; onClick?: () => void }[];
  /** The open destination, by id or by path (the item whose href is the longest match wins). */
  current?: string;
  /** Called with the id of the item a plain click lands on. */
  onNavigate?: (id: string) => void;
  /** What items with an href render as, such as a framework's Link. */
  linkComponent?: ElementType;
  /** The raised round button in the middle. */
  action?: { label: string; icon: ReactNode; onClick?: () => void; active?: boolean };
  /** `static` sits in the flow, `sticky` sticks to the bottom of its scroll area, `fixed` sticks to the bottom of the screen. */
  position?: 'static' | 'sticky' | 'fixed';
  /** Colour of the open item's icon and label. */
  accentColor?: string;
  /** Colour of the bar that glides to the open item. */
  indicatorColor?: string;
  /** Fill of the number badge. */
  badgeColor?: string;
  /** Text colour of the number badge. */
  badgeForeground?: string;
  /** Fill of the round action button; a gradient works. */
  actionColor?: string;
  /** Icon colour of the round action button. */
  actionForeground?: string;
  /** Name for the bar, read by screen readers. */
  ariaLabel?: string;
  className?: string;
};

const icon = (path: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>
);

const DEFAULT_ITEMS = [
  { id: 'home', label: 'Home', icon: icon('M4 11l8-7 8 7v8a2 2 0 0 1-2 2h-3v-6H9v6H6a2 2 0 0 1-2-2v-8Z') },
  { id: 'saved', label: 'Saved', icon: icon('M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z') },
  { id: 'insights', label: 'Insights', icon: icon('M4 20V10M10 20V4M16 20v-7M22 20H2') },
  { id: 'more', label: 'More', icon: icon('M5 12h.01M12 12h.01M19 12h.01') },
];

const KEYFRAMES = '@keyframes pk-tab-bar-halo{0%{transform:scale(1);opacity:.8}100%{transform:scale(1.35);opacity:0}}';

const S = {
  root: 'box-border w-full border-0 border-t border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_82%,transparent)] px-1.5 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-[18px] backdrop-saturate-[1.4] data-[position=fixed]:fixed data-[position=fixed]:inset-x-0 data-[position=fixed]:bottom-0 data-[position=fixed]:z-40 data-[position=sticky]:sticky data-[position=sticky]:bottom-0 data-[position=sticky]:z-40',
  row: 'relative grid h-16 items-center',
  mark: 'pointer-events-none absolute -top-px h-[3px] w-7 rounded-b-[3px] bg-[var(--pk-tb-indicator)] transition-[left,opacity] duration-[350ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:transition-none',
  item: 'group relative flex h-full min-h-11 min-w-0 cursor-pointer select-none flex-col items-center justify-center gap-[3px] border-0 bg-transparent p-0 font-[inherit] text-[11px] font-medium leading-none text-[color:var(--muted-foreground)] no-underline outline-none transition-colors duration-150 [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] data-[current=true]:font-semibold data-[current=true]:text-[color:var(--pk-tb-accent)] motion-reduce:transition-none',
  glyph: 'inline-flex size-[22px] shrink-0 items-center justify-center transition-transform duration-[250ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-active:scale-[0.88] group-data-[current=true]:-translate-y-px group-data-[current=true]:scale-110 motion-reduce:transition-none [&>svg]:size-full',
  badge: 'absolute left-[calc(50%+6px)] top-1.5 h-4 min-w-4 rounded-lg bg-[var(--pk-tb-badge)] px-1 text-center text-[10px] font-semibold leading-4 text-[color:var(--pk-tb-badge-ink)]',
  fab: 'group relative flex h-full min-w-0 cursor-pointer flex-col items-center justify-start gap-[3px] border-0 bg-transparent p-0 font-[inherit] text-[11px] font-semibold leading-none text-[color:var(--foreground)] outline-none [-webkit-tap-highlight-color:transparent]',
  fabBtn: "relative -mt-4 grid size-[52px] place-items-center rounded-full border-4 border-solid border-[var(--background)] bg-[var(--pk-tb-action)] text-[color:var(--pk-tb-action-ink)] shadow-[0_10px_22px_-8px_rgb(0_0_0/0.35)] transition-transform duration-[250ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] before:pointer-events-none before:absolute before:-inset-1 before:animate-[pk-tab-bar-halo_2.8s_ease-out_infinite] before:rounded-full before:border-2 before:border-solid before:border-[color-mix(in_oklab,var(--pk-tb-accent)_50%,transparent)] before:content-[''] group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[var(--ring)] group-active:scale-[0.92] group-data-[current=true]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--pk-tb-accent)_45%,transparent),0_10px_22px_-8px_rgb(0_0_0/0.35)] motion-reduce:transition-none motion-reduce:before:animate-none [&>svg]:size-[26px]",
  sr: 'sr-only',
};

const hasBadge = (badge?: number | string) => (typeof badge === 'number' ? badge > 0 : !!badge);

const plain = (event: MouseEvent) => !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0);

/** The bottom bar of a phone layout: destinations with a bar that glides to the open one, number badges, and a raised round action in the middle. */
export function TabBar({
  items = DEFAULT_ITEMS,
  current = 'home',
  onNavigate,
  linkComponent,
  action,
  position = 'static',
  accentColor = 'var(--primary)',
  indicatorColor = 'var(--primary)',
  badgeColor = 'var(--primary)',
  badgeForeground = 'var(--primary-foreground)',
  actionColor = 'var(--primary)',
  actionForeground = 'var(--primary-foreground)',
  ariaLabel = 'Main',
  className,
}: TabBarProps) {
  const Anchor: ElementType = linkComponent ?? 'a';
  const open = matchCurrent(
    items.map(({ id, href, exact }) => ({ id, href, exact })),
    current,
  );
  const middle = action ? Math.floor(items.length / 2) : -1;
  const slots = items.length + (action ? 1 : 0);
  const index = items.findIndex((item) => item.id === open);
  const slot = index < 0 ? -1 : middle >= 0 && index >= middle ? index + 1 : index;

  const entries: ReactNode[] = items.map((item, i) => {
    const on = item.id === open;
    const body = (
      <>
        <span aria-hidden="true" className={S.glyph}>
          {item.icon}
        </span>
        {item.label}
        {hasBadge(item.badge) && (
          <>
            <span aria-hidden="true" className={S.badge}>
              {typeof item.badge === 'number' && item.badge > 99 ? '99+' : item.badge}
            </span>
            <span className={S.sr}>, {item.badge}</span>
          </>
        )}
      </>
    );
    const shared = {
      'data-current': on,
      'aria-current': on ? ('page' as const) : undefined,
      className: S.item,
      onClick: (event: MouseEvent) => {
        if (!plain(event)) return;
        if (item.onClick) item.onClick();
        else onNavigate?.(item.id);
      },
    };
    const node = item.href ? (
      <Anchor key={item.id} href={item.href} {...shared}>
        {body}
      </Anchor>
    ) : (
      <button key={item.id} type="button" {...shared}>
        {body}
      </button>
    );
    return i === middle && action ? [<ActionSlot key="action" action={action} />, node] : node;
  });
  if (action && middle >= items.length) entries.push(<ActionSlot key="action" action={action} />);

  return (
    <nav
      aria-label={ariaLabel}
      data-slot="tab-bar"
      data-position={position}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={
        {
          '--pk-tb-accent': accentColor,
          '--pk-tb-indicator': indicatorColor,
          '--pk-tb-badge': badgeColor,
          '--pk-tb-badge-ink': badgeForeground,
          '--pk-tb-action': actionColor,
          '--pk-tb-action-ink': actionForeground,
        } as CSSProperties
      }
    >
      <style>{KEYFRAMES}</style>
      <div className={S.row} style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}>
        <span
          aria-hidden="true"
          className={S.mark}
          style={{ left: `calc(${(slot * 100) / slots}% + ${50 / slots}% - 14px)`, opacity: slot < 0 ? 0 : 1 }}
        />
        {entries}
      </div>
    </nav>
  );
}

function ActionSlot({ action }: { action: NonNullable<TabBarProps['action']> }) {
  return (
    <button type="button" className={S.fab} data-current={action.active ?? false} aria-pressed={action.active} onClick={action.onClick}>
      <span aria-hidden="true" className={S.fabBtn}>
        {action.icon}
      </span>
      {action.label}
    </button>
  );
}
