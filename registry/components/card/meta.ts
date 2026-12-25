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
  "prompt": "Use <Card header footer>content</Card> to group content. tone=\"muted\" gives a well, footerTone=\"muted\" tints the footer, padding=\"none\" lets media touch the edges. Set bleed for edge to edge on narrow containers and interactive for a hover lift. href (with linkComponent for a framework Link) or onClick makes the whole card one link or button, with a focus ring; buttons and links inside it still work. fill fills the grid cell and stretches the body so footers line up across a row of cards.",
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
      "name": "href",
      "type": "string",
      "description": "Makes the whole card one link to this address. Links or buttons inside the card still work on their own.",
      "optional": true,
      "control": {
        "type": "text"
      }
    },
    {
      "name": "linkComponent",
      "type": "ElementType",
      "description": "What `href` renders as, such as a framework's Link.",
      "optional": true,
      "control": null
    },
    {
      "name": "onClick",
      "type": "() => void",
      "description": "Makes the whole card one button, or runs on the click of the link when `href` is set too.",
      "optional": true,
      "control": null
    },
    {
      "name": "fill",
      "type": "boolean",
      "description": "Fills the height of its grid cell, and the body stretches so a footer or `margin-top: auto` content lines up across cards in a row.",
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
