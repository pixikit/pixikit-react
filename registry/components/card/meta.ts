import type { ItemMeta } from '../../types';

export default {
  "name": "card",
  "title": "Card",
  "description": "A framed surface with an optional header and footer, a muted well tone and a hover lift.",
  "kind": "component",
  "category": "interaction",
  "categories": [
    "interaction"
  ],
  "access": "free",
  "order": 703,
  "prompt": "Use <Card header footer>content</Card> to group content. tone=\"muted\" gives a well, footerTone=\"muted\" tints the footer, padding=\"none\" lets media touch the edges. Set bleed for edge to edge on narrow containers and interactive when the whole card links somewhere.",
  "thumb": { "demo": true },
  "dependencies": [],
  "registryDependencies": [],
  "files": [
    {
      "source": "card.tsx",
      "target": "components/pixikit/card.tsx"
    }
  ],
  "component": "Card",
  "props": [
    {
      "name": "header",
      "type": "ReactNode",
      "description": "A title row above the content, set off by a line.",
      "optional": true,
      "control": null
    },
    {
      "name": "footer",
      "type": "ReactNode",
      "description": "A row below the content, set off by a line.",
      "optional": true,
      "control": null
    },
    {
      "name": "children",
      "type": "ReactNode",
      "description": "The content.",
      "optional": true,
      "control": null
    },
    {
      "name": "tone",
      "type": "'plain' | 'muted'",
      "description": "`plain` is a card surface, `muted` is a recessed well.",
      "default": "plain",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "plain",
          "muted"
        ]
      }
    },
    {
      "name": "footerTone",
      "type": "'plain' | 'muted'",
      "description": "`muted` tints the footer row.",
      "default": "plain",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "plain",
          "muted"
        ]
      }
    },
    {
      "name": "padding",
      "type": "'none' | 'sm' | 'md' | 'lg'",
      "description": "The space around the content; `none` lets an image or a table touch the edges.",
      "default": "md",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "none",
          "sm",
          "md",
          "lg"
        ]
      }
    },
    {
      "name": "bleed",
      "type": "boolean",
      "description": "Goes edge to edge, with no radius or side borders, when its container is narrow.",
      "default": false,
      "optional": true,
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "interactive",
      "type": "boolean",
      "description": "Lifts a little and strengthens the border on hover, and rings when a link inside has focus.",
      "default": false,
      "optional": true,
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "control": null
    }
  ]
} satisfies ItemMeta;
