import type { ItemMeta } from '../../../types';

export default {
  name: "page-masthead",
  title: "Page Masthead",
  description: "The top of a page: breadcrumbs, title, status, meta, actions and tabs. Actions that do not fit move into a More menu, and a sticky masthead condenses into a slim bar once the page scrolls past it.",
  kind: "app-ui",
  category: "headings",
  categories: [
    "headings"
  ],
  access: "free",
  order: 1,
  prompt: "Use <PageMasthead title=\"...\" breadcrumbs={[{ id, label, href? }]} status={{ label, tone }} meta={[{ id, label, icon? }]} actions={[{ id, label, kind?, priority?, onSelect? }]} tabs={[{ id, label, count? }]} /> at the top of a page. Actions that do not fit the width move into a More menu, lowest priority first; the primary action always stays. Set sticky, and scrollContainer to the ref of the element that scrolls, to condense it into a slim bar on scroll. Hold the tab with tab and onTabChange. loading shows a skeleton.",
  showcase: {
    category: "headings",
    order: 1,
    name: "Page Masthead",
    description: "The top of a page, with actions that fold into a menu and a sticky condensed bar.",
    exports: [
      "PageMasthead"
    ]
  },
  dependencies: [],
  registryDependencies: [
    "menu",
    "glide-tabs"
  ],
  files: [
    {
      source: "page-masthead.tsx",
      target: "components/blocks/page-masthead.tsx"
    }
  ],
  component: "PageMasthead",
  props: [
    {
      name: "title",
      type: "string",
      description: "The page title.",
      control: {
        type: "text"
      }
    },
    {
      name: "subtitle",
      type: "string",
      optional: true,
      description: "A line under the title.",
      control: {
        type: "text"
      }
    },
    {
      name: "breadcrumbs",
      type: "MastheadCrumb[]",
      optional: true,
      description: "The trail to this page: the full trail when wide, one Back link to the parent when narrow.",
      default: [],
      control: null
    },
    {
      name: "meta",
      type: "MastheadMeta[]",
      optional: true,
      description: "Small facts under the title, such as an owner or a date.",
      default: [],
      control: null
    },
    {
      name: "status",
      type: "MastheadStatus",
      optional: true,
      description: "A badge with a dot after the title.",
      control: null
    },
    {
      name: "avatar",
      type: "{ name: string; src?: string }",
      optional: true,
      description: "A round leading visual: a picture, or the initials of the name.",
      control: null
    },
    {
      name: "icon",
      type: "ReactNode",
      optional: true,
      description: "A leading icon in a tile; used when there is no avatar.",
      control: null
    },
    {
      name: "actions",
      type: "MastheadAction[]",
      optional: true,
      description: "The buttons; the ones that do not fit move into a More menu, lowest priority first.",
      default: [],
      control: null
    },
    {
      name: "tabs",
      type: "MastheadTab[]",
      optional: true,
      description: "Tabs under the heading.",
      default: [],
      control: null
    },
    {
      name: "tab",
      type: "string",
      optional: true,
      description: "The open tab's id, when you hold the state.",
      control: null
    },
    {
      name: "defaultTab",
      type: "string",
      optional: true,
      description: "The tab open at first, when the tabs hold the state.",
      control: {
        type: "text"
      }
    },
    {
      name: "onTabChange",
      type: "(id: string) => void",
      optional: true,
      description: "Called with the id of the tab the user opens.",
      control: null
    },
    {
      name: "sticky",
      type: "boolean",
      optional: true,
      description: "Keeps the masthead at the top and condenses it into a slim bar once the page scrolls past it.",
      default: false,
      control: {
        type: "switch"
      }
    },
    {
      name: "scrollContainer",
      type: "RefObject<HTMLElement | null>",
      optional: true,
      description: "The element that scrolls the page, when it is not the window.",
      control: null
    },
    {
      name: "divider",
      type: "boolean",
      optional: true,
      description: "Draws a line under the masthead.",
      default: false,
      control: {
        type: "switch"
      }
    },
    {
      name: 'surface',
      type: "'solid' | 'none'",
      optional: true,
      description: '`solid` paints the page colour behind the masthead, `none` leaves it clear and without side padding, for a heading on a banner or a tinted page.',
      default: 'solid',
      control: { type: 'select', options: ['solid', 'none'] },
    },
    {
      name: 'size',
      type: "'md' | 'lg'",
      optional: true,
      description: 'The size of the title and the line under it.',
      default: 'md',
      control: { type: 'select', options: ['md', 'lg'] },
    },
    {
      name: "level",
      type: "1 | 2",
      optional: true,
      description: "The heading element: 1 is an h1, 2 an h2.",
      default: 1,
      control: {
        type: "select",
        options: [
          1,
          2
        ]
      }
    },
    {
      name: "loading",
      type: "boolean",
      optional: true,
      description: "Shows a skeleton for the title, meta and actions.",
      default: false,
      control: {
        type: "switch"
      }
    },
    {
      name: "portal",
      type: "boolean",
      optional: true,
      description: "Renders the More menu in a portal on the page body; turn off to keep it inline.",
      default: true,
      control: {
        type: "switch"
      }
    },
    {
      name: "className",
      type: "string",
      optional: true,
      control: null
    }
  ]
} satisfies ItemMeta;
