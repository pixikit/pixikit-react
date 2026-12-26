'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Menu, type MenuEntry } from '@/components/pixikit/menu';
import { GlideTabs } from '@/components/blocks/glide-tabs';
import { Skeleton } from '@/components/pixikit/skeleton';

export type MastheadCrumb = {
  /** Names the crumb; unique in the trail. */
  id: string;
  label: string;
  /** Where the crumb links to; a crumb without it is plain text. */
  href?: string;
};

export type MastheadMeta = {
  /** Names the item; unique in the row. */
  id: string;
  label: string;
  /** A small icon before the label. */
  icon?: ReactNode;
};

export type MastheadStatus = {
  label: string;
  /** The colour of the dot. */
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
};

export type MastheadAction = {
  /** Names the action; unique in the list. */
  id: string;
  label: string;
  /** `primary` is always kept visible; `danger` colours the button for a destructive action. */
  kind?: 'primary' | 'secondary' | 'danger';
  /** A small icon before the label. */
  icon?: ReactNode;
  /** A higher number stays visible longer when the buttons do not fit. Default 0. */
  priority?: number;
  /** Called when the action is chosen. */
  onSelect?: () => void;
  disabled?: boolean;
};

export type MastheadTab = {
  /** What `tab` and `onTabChange` name the tab by. */
  id: string;
  label: string;
  /** A number shown after the label. */
  count?: number;
};

export type PageMastheadProps = {
  /** The page title. */
  title: string;
  /** A line under the title. */
  subtitle?: string;
  /** The trail to this page: the full trail when wide, one Back link to the parent when narrow. */
  breadcrumbs?: MastheadCrumb[];
  /** Small facts under the title, such as an owner or a date. */
  meta?: MastheadMeta[];
  /** A badge with a dot after the title. */
  status?: MastheadStatus;
  /** A round leading visual: a picture, or the initials of the name. */
  avatar?: { name: string; src?: string };
  /** A leading icon in a tile; used when there is no avatar. */
  icon?: ReactNode;
  /** The buttons; the ones that do not fit move into a More menu, lowest priority first. */
  actions?: MastheadAction[];
  /** Tabs under the heading. */
  tabs?: MastheadTab[];
  /** The open tab's id, when you hold the state. */
  tab?: string;
  /** The tab open at first, when the tabs hold the state. */
  defaultTab?: string;
  /** Called with the id of the tab the user opens. */
  onTabChange?: (id: string) => void;
  /** Keeps the masthead at the top and condenses it into a slim bar once the page scrolls past it. */
  sticky?: boolean;
  /** The element that scrolls the page, when it is not the window. */
  scrollContainer?: RefObject<HTMLElement | null>;
  /** Draws a line under the masthead. */
  divider?: boolean;
  /** `solid` paints the page colour behind the masthead, `none` leaves it clear and without side padding, for a heading on a banner or a tinted page. */
  surface?: 'solid' | 'none';
  /** The size of the title and the line under it. */
  size?: 'md' | 'lg';
  /** The heading element: 1 is an h1, 2 an h2. */
  level?: 1 | 2;
  /** Shows a skeleton for the title, meta and actions. */
  loading?: boolean;
  /** Renders the More menu in a portal on the page body; turn off to keep it inline. */
  portal?: boolean;
  className?: string;
};

const S = {
  root: 'pointer-events-none relative z-20 w-full min-w-0 data-[sticky=true]:sticky data-[sticky=true]:top-0',
  bar: 'pointer-events-auto box-border w-full min-w-0 bg-[var(--background)] px-5 text-[color:var(--foreground)] transition-shadow duration-[250ms] data-[surface=none]:data-[condensed=false]:bg-transparent data-[surface=none]:px-0 data-[divider=true]:border-0 data-[divider=true]:border-b data-[divider=true]:border-solid data-[divider=true]:border-[var(--border)] data-[condensed=true]:shadow-[0_1px_0_var(--border),0_10px_18px_-14px_rgb(0_0_0/0.28)] motion-reduce:transition-none',
  sentinel: 'pointer-events-none -mb-px block h-px w-full',
  full: 'grid transition-[grid-template-rows,opacity] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] [grid-template-rows:1fr] data-[condensed=true]:pointer-events-none data-[condensed=true]:opacity-0 data-[condensed=true]:[grid-template-rows:0fr] motion-reduce:!transition-none',
  fullin: 'min-h-0 overflow-hidden',
  pad: 'px-0.5 pt-4',
  trail: 'min-w-0',
  crumbs: 'm-0 flex min-w-0 list-none flex-wrap items-center gap-1 p-0 text-sm text-[color:var(--muted-foreground)]',
  crumb: 'inline-flex min-w-0 items-center gap-1',
  link: 'inline-flex max-w-[16rem] items-center gap-1 truncate rounded-sm text-[color:var(--muted-foreground)] no-underline outline-none transition-colors duration-150 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] aria-[current=page]:font-medium aria-[current=page]:text-[color:var(--foreground)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 min-h-6',
  sep: 'size-3.5 shrink-0 opacity-60',
  glyph: 'size-4',
  head: 'relative mt-3 flex items-start gap-4 data-[narrow=true]:flex-col data-[narrow=true]:gap-3',
  lead: 'inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--muted)] text-sm font-medium text-[color:var(--foreground)] data-[shape=tile]:rounded-xl data-[shape=tile]:border data-[shape=tile]:border-solid data-[shape=tile]:border-[var(--border)] data-[shape=tile]:bg-[var(--card)] data-[shape=tile]:text-[color:var(--muted-foreground)] [&_svg]:size-6',
  photo: 'size-full object-cover',
  text: 'flex min-w-0 flex-1 flex-col gap-1 data-[narrow=true]:w-full',
  line: 'm-0 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1',
  title: 'm-0 min-w-0 text-balance text-2xl font-semibold leading-8 tracking-tight text-[color:var(--foreground)] data-[size=lg]:text-4xl data-[size=lg]:leading-[1.15] data-[size=lg]:data-[narrow=true]:text-[1.75rem]',
  sub: 'm-0 text-sm text-[color:var(--muted-foreground)] data-[size=lg]:text-base',
  badge: 'inline-flex h-6 items-center gap-1.5 rounded-full border border-solid border-[var(--border)] bg-[var(--background)] px-2.5 text-xs font-medium text-[color:var(--foreground)]',
  dot: 'size-1.5 rounded-full bg-[var(--muted-foreground)] data-[tone=success]:bg-[var(--success,oklch(0.6_0.15_155))] data-[tone=warning]:bg-[var(--warning,oklch(0.72_0.16_70))] data-[tone=danger]:bg-[var(--destructive,oklch(0.58_0.2_27))] data-[tone=info]:bg-[var(--info,oklch(0.6_0.15_250))]',
  facts: 'm-0 mt-3 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0 text-sm text-[color:var(--muted-foreground)]',
  fact: 'inline-flex items-center gap-1.5 [&_svg]:size-3.5',
  actions: 'flex shrink-0 items-center justify-end gap-2 data-[ready=false]:invisible data-[narrow=true]:w-full data-[narrow=true]:justify-start',
  btn: 'inline-flex h-9 shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45 data-[kind=secondary]:hover:bg-[var(--muted)] data-[kind=primary]:border-transparent data-[kind=primary]:bg-[var(--primary)] data-[kind=primary]:text-[color:var(--primary-foreground)] data-[kind=primary]:hover:opacity-90 data-[kind=danger]:border-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_40%,var(--border))] data-[kind=danger]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] data-[kind=danger]:hover:bg-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_10%,transparent)] [&_svg]:size-4 motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  probe: 'pointer-events-none invisible absolute left-0 top-0 flex h-0 w-max items-center gap-2 overflow-hidden whitespace-nowrap',
  slim: 'grid transition-[grid-template-rows,opacity] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] [grid-template-rows:0fr] opacity-0 data-[condensed=true]:pointer-events-auto data-[condensed=true]:opacity-100 data-[condensed=true]:[grid-template-rows:1fr] motion-reduce:!transition-none',
  slimin: 'min-h-0 overflow-hidden',
  slimrow: 'flex min-w-0 items-center gap-3 py-2',
  slimtrail: 'flex min-w-0 shrink items-center gap-1 [&_ol]:flex-nowrap',
  compact:
    'min-w-0 flex-1 translate-y-1.5 truncate text-sm font-semibold text-[color:var(--foreground)] opacity-0 transition-[opacity,transform] delay-100 duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[condensed=true]:translate-y-0 data-[condensed=true]:opacity-100 motion-reduce:!transition-none',
  tabs: 'pb-0 pt-2',
  boneTitle: 'my-1',
  boneText: 'my-1',
  boneButton: 'rounded-lg',
};

const NARROW = 560;
const GAP = 8;

const back = 'M9.5 3.5L5 8l4.5 4.5';
const chevron = 'M6 3.5L10.5 8 6 12.5';
const dots = 'M3.5 8h.01M8 8h.01M12.5 8h.01';

function Glyph({ path, className }: { path: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={path} />
    </svg>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

type Widths = { items: Record<string, number>; more: number };

/** Splits the actions into the buttons that stay and the ones that go to the More menu. */
function divide(actions: MastheadAction[], mode: 'fit' | 'min', budget: number, widths: Widths | null) {
  if (!actions.length) return { shown: [] as MastheadAction[], hidden: [] as MastheadAction[] };
  const primary =
    actions.find((action) => action.kind === 'primary') ??
    [...actions].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))[0]!;
  const others = actions.filter((action) => action !== primary);
  const hidden = new Set<string>();
  if (mode === 'min') for (const action of others) hidden.add(action.id);
  else if (widths) {
    const order = others
      .map((action, index) => ({ action, index }))
      .sort((a, b) => (a.action.priority ?? 0) - (b.action.priority ?? 0) || b.index - a.index);
    const total = () => {
      const shown = actions.filter((action) => !hidden.has(action.id));
      let sum = shown.reduce((all, action) => all + (widths.items[action.id] ?? 0), 0) + GAP * Math.max(0, shown.length - 1);
      if (hidden.size) sum += widths.more + (shown.length ? GAP : 0);
      return sum;
    };
    for (const { action } of order) {
      if (total() <= budget) break;
      hidden.add(action.id);
    }
  }
  return {
    shown: actions.filter((action) => !hidden.has(action.id)),
    hidden: actions.filter((action) => hidden.has(action.id)),
  };
}

function Trail({ crumbs, narrow }: { crumbs: MastheadCrumb[]; narrow: boolean }) {
  if (!crumbs.length) return null;
  if (narrow) {
    const parent = crumbs[crumbs.length - 2];
    if (!parent) return null;
    return (
      <nav aria-label="Breadcrumb" className={S.trail}>
        {parent.href ? (
          <a href={parent.href} aria-label={`Back to ${parent.label}`} className={S.link}>
            <Glyph path={back} className={S.sep} />
            Back
          </a>
        ) : (
          <span className={S.link}>
            <Glyph path={back} className={S.sep} />
            Back
          </span>
        )}
      </nav>
    );
  }
  return (
    <nav aria-label="Breadcrumb" className={S.trail}>
      <ol className={S.crumbs}>
        {crumbs.map((crumb, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={crumb.id} className={S.crumb}>
              {crumb.href && !last ? (
                <a href={crumb.href} className={S.link}>
                  {crumb.label}
                </a>
              ) : (
                <span aria-current={last ? 'page' : undefined} className={S.link}>
                  {crumb.label}
                </span>
              )}
              {!last && <Glyph path={chevron} className={S.sep} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Button({ action }: { action: MastheadAction }) {
  return (
    <button type="button" data-kind={action.kind ?? 'secondary'} disabled={action.disabled} onClick={action.onSelect} className={S.btn}>
      {action.icon}
      {action.label}
    </button>
  );
}

function MoreMenu({ hidden, portal }: { hidden: MastheadAction[]; portal: boolean }) {
  const items: MenuEntry[] = hidden.map((action) => ({
    id: action.id,
    label: action.label,
    icon: action.icon,
    tone: action.kind === 'danger' ? 'danger' : 'default',
    disabled: action.disabled,
    onSelect: action.onSelect,
  }));
  return (
    <Menu
      portal={portal}
      placement="bottom-end"
      width={208}
      items={items}
      trigger={
        <>
          <Glyph path={dots} className={S.glyph} />
          More
        </>
      }
    />
  );
}

type ActionsProps = {
  actions: MastheadAction[];
  mode: 'fit' | 'min';
  budget: number;
  widths: Widths | null;
  narrow: boolean;
  portal: boolean;
};

function Actions({ actions, mode, budget, widths, narrow, portal }: ActionsProps) {
  const { shown, hidden } = useMemo(() => divide(actions, mode, budget, widths), [actions, mode, budget, widths]);
  return (
    <div data-ready={mode === 'min' || widths !== null} data-narrow={narrow} className={S.actions}>
      {shown.map((action) => (
        <Button key={action.id} action={action} />
      ))}
      {hidden.length > 0 && <MoreMenu hidden={hidden} portal={portal} />}
    </div>
  );
}

/** The top of a page: breadcrumbs, title, status, meta, actions and tabs. Actions that do not fit move into a More menu, and a sticky masthead condenses into a slim bar once the page scrolls past it. */
export function PageMasthead({
  title,
  subtitle,
  breadcrumbs = [],
  meta = [],
  status,
  avatar,
  icon,
  actions = [],
  tabs = [],
  tab,
  defaultTab,
  onTabChange,
  sticky = false,
  scrollContainer,
  divider = false,
  surface = 'solid',
  size = 'md',
  level = 1,
  loading = false,
  portal = true,
  className,
}: PageMastheadProps) {
  const Heading = level === 1 ? 'h1' : 'h2';
  const root = useRef<HTMLElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const lead = useRef<HTMLSpanElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const stuck = useRef(false);
  const [narrow, setNarrow] = useState(false);
  const [budget, setBudget] = useState(0);
  const [widths, setWidths] = useState<Widths | null>(null);
  const [passed, setPassed] = useState(false);
  const [reserve, setReserve] = useState(0);
  const condensed = sticky && passed;
  const shape = actions.map((action) => `${action.id}:${action.label}`).join('\u0001');

  useEffect(() => {
    stuck.current = condensed;
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const watch = new ResizeObserver(() => {
      setNarrow(el.clientWidth < NARROW);
      if (!stuck.current) setReserve(el.offsetHeight);
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const row = head.current;
    if (!row) return;
    const watch = new ResizeObserver(() => {
      const w = row.clientWidth;
      const first = lead.current?.offsetWidth ?? 0;
      const room = w - (first ? first + 16 : 0) - 16 - Math.max(192, w * 0.35);
      setBudget(Math.max(0, Math.floor(room)));
    });
    watch.observe(row);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const el = probe.current;
    if (!el) return;
    const read = () => {
      const kids = Array.from(el.children) as HTMLElement[];
      const items: Record<string, number> = {};
      actions.forEach((action, i) => {
        items[action.id] = kids[i]?.offsetWidth ?? 0;
      });
      const more = kids[actions.length]?.offsetWidth ?? 0;
      setWidths((prev) =>
        prev && prev.more === more && actions.every((action) => prev.items[action.id] === items[action.id]) ? prev : { items, more },
      );
    };
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [shape]);

  useEffect(() => {
    if (!sticky) return;
    const el = sentinel.current;
    if (!el) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        const top = entry.rootBounds?.top ?? 0;
        setPassed(!entry.isIntersecting && entry.boundingClientRect.top < top + 1);
      },
      { root: scrollContainer?.current ?? null },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, [sticky, scrollContainer]);

  const lone = avatar ? (
    <span ref={lead} data-shape="round" className={S.lead}>
      {avatar.src ? <img src={avatar.src} alt="" className={S.photo} /> : initials(avatar.name)}
    </span>
  ) : icon ? (
    <span ref={lead} aria-hidden="true" data-shape="tile" className={S.lead}>
      {icon}
    </span>
  ) : null;

  const mode = narrow ? 'min' : 'fit';
  const hasActions = actions.length > 0;
  const trail = narrow ? breadcrumbs : breadcrumbs.slice(0, -1);

  return (
    <>
      {sticky && <div ref={sentinel} aria-hidden="true" className={S.sentinel} />}
      <header
        ref={root}
        data-slot="page-masthead"
        data-sticky={sticky}
        data-condensed={condensed}
        aria-busy={loading}
        className={[S.root, className].filter(Boolean).join(' ')}
        style={condensed && reserve ? { minHeight: reserve } : undefined}
      >
        <div data-condensed={condensed} data-divider={divider && tabs.length === 0} data-surface={surface} className={S.bar}>
          <div data-condensed={condensed} inert={condensed} aria-hidden={condensed || undefined} className={S.full}>
            <div className={S.fullin}>
              <div className={S.pad}>
              <Trail crumbs={breadcrumbs} narrow={narrow} />
              <div ref={head} data-narrow={narrow} className={S.head}>
                {lone}
                <div data-narrow={narrow} className={S.text}>
                  {loading ? (
                    <>
                      <Skeleton width="14rem" height={size === 'lg' ? '2.25rem' : '1.5rem'} className={S.boneTitle} />
                      <Skeleton width="9rem" className={S.boneText} />
                    </>
                  ) : (
                    <>
                      <div className={S.line}>
                        <Heading data-size={size} data-narrow={narrow} className={S.title}>{title}</Heading>
                        {status && (
                          <span className={S.badge}>
                            <span aria-hidden="true" data-tone={status.tone ?? 'neutral'} className={S.dot} />
                            {status.label}
                          </span>
                        )}
                      </div>
                      {subtitle && <p data-size={size} className={S.sub}>{subtitle}</p>}
                    </>
                  )}
                </div>
                {loading
                  ? hasActions && (
                      <div data-narrow={narrow} data-ready="true" className={S.actions}>
                        <Skeleton shape="block" width="5.5rem" height="2.25rem" className={S.boneButton} />
                        <Skeleton shape="block" width="6.5rem" height="2.25rem" className={S.boneButton} />
                      </div>
                    )
                  : hasActions && <Actions actions={actions} mode={mode} budget={budget} widths={widths} narrow={narrow} portal={portal} />}
                {hasActions && (
                  <div ref={probe} aria-hidden="true" inert className={S.probe}>
                    {actions.map((action) => (
                      <Button key={action.id} action={action} />
                    ))}
                    <Menu
                      portal={false}
                      items={[]}
                      trigger={
                        <>
                          <Glyph path={dots} className={S.glyph} />
                          More
                        </>
                      }
                    />
                  </div>
                )}
              </div>
              {loading ? (
                <div className={S.facts}>
                  <Skeleton width="7rem" className={S.boneText} />
                  <Skeleton width="5rem" className={S.boneText} />
                  <Skeleton width="6rem" className={S.boneText} />
                </div>
              ) : (
                meta.length > 0 && (
                  <ul className={S.facts}>
                    {meta.map((item) => (
                      <li key={item.id} className={S.fact}>
                        {item.icon && <span aria-hidden="true">{item.icon}</span>}
                        {item.label}
                      </li>
                    ))}
                  </ul>
                )
              )}
              </div>
            </div>
          </div>
          {sticky && (
            <div data-condensed={condensed} inert={!condensed} aria-hidden={!condensed || undefined} className={S.slim}>
              <div className={S.slimin}>
                <div className={S.slimrow}>
                  {trail.length > 0 && (
                    <div className={S.slimtrail}>
                      <Trail crumbs={trail} narrow={narrow} />
                      {!narrow && <Glyph path={chevron} className={S.sep} />}
                    </div>
                  )}
                  <span role={condensed ? 'heading' : undefined} aria-level={condensed ? level : undefined} data-condensed={condensed} className={S.compact}>
                    {loading ? '' : title}
                  </span>
                  {hasActions && !loading && <Actions actions={actions} mode="min" budget={0} widths={widths} narrow={false} portal={portal} />}
                </div>
              </div>
            </div>
          )}
          {tabs.length > 0 && (
            <div className={S.tabs}>
              <GlideTabs
                tabs={tabs.map((item) => ({ id: item.id, label: item.label, count: item.count }))}
                value={tab}
                defaultValue={defaultTab}
                onValueChange={onTabChange}
                variant="underline"
                size="md"
                ariaLabel="Page sections"
              />
            </div>
          )}
        </div>
      </header>
    </>
  );
}
