import type { ItemMeta } from '../../types';

export default {
  "name": "badge",
  "title": "Badge",
  "description": "A small label for a status, a count or a tag, with tones, a pulsing dot and a remove button.",
  "kind": "component",
  "category": "data",
  "categories": [
    "data"
  ],
  "access": "free",
  "order": 701,
  "prompt": "Use <Badge tone variant>Label</Badge> for statuses and tags. icon puts an icon before the label. dot adds a leading dot and pulse makes it ping for live states. Pass onRemove to show a remove button: the badge shrinks away, then onRemove runs, so drop the item from your state there. Set removeLabel to say what is removed.",
  "thumb": { "demo": true },
  "dependencies": [],
  "registryDependencies": [],
  "files": [
    {
      "source": "badge.tsx",
      "target": "components/pixikit/badge.tsx"
    }
  ],
  "component": "Badge",
  "props": [
    {
      "name": "tone",
      "type": "'neutral' | 'success' | 'info' | 'warning' | 'danger'",
      "description": "What the badge says about its subject.",
      "default": "neutral",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "neutral",
          "success",
          "info",
          "warning",
          "danger"
        ]
      }
    },
    {
      "name": "variant",
      "type": "'soft' | 'outline' | 'solid'",
      "description": "`soft` tints the badge, `outline` draws a border, `solid` fills it.",
      "default": "soft",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "soft",
          "outline",
          "solid"
        ]
      }
    },
    {
      "name": "size",
      "type": "'sm' | 'md'",
      "description": "How big the badge is.",
      "default": "md",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "sm",
          "md"
        ]
      }
    },
    {
      "name": "shape",
      "type": "'rounded' | 'pill'",
      "description": "The corners.",
      "default": "pill",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "rounded",
          "pill"
        ]
      }
    },
    {
      "name": "color",
      "type": "string",
      "description": "Any CSS colour for the badge; it replaces the tone's colour.",
      "optional": true,
      "control": {
        "type": "color"
      }
    },
    {
      "name": "dot",
      "type": "boolean",
      "description": "Shows a small dot before the label.",
      "default": false,
      "optional": true,
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "icon",
      "type": "ReactNode",
      "description": "An icon before the label.",
      "optional": true,
      "control": null
    },
    {
      "name": "pulse",
      "type": "boolean",
      "description": "Makes the dot send out a soft ping; needs `dot`.",
      "default": false,
      "optional": true,
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "onRemove",
      "type": "() => void",
      "description": "Shows a remove button; the badge shrinks away, then this is called.",
      "optional": true,
      "control": null
    },
    {
      "name": "removeLabel",
      "type": "string",
      "description": "The words a screen reader hears for the remove button.",
      "default": "Remove",
      "optional": true,
      "control": {
        "type": "text"
      }
    },
    {
      "name": "children",
      "type": "ReactNode",
      "description": "The label.",
      "optional": true,
      "control": null
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "control": null
    }
  ]
} satisfies ItemMeta;
