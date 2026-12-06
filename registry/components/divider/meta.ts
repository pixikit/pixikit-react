import type { ItemMeta } from '../../types';

export default {
  "name": "divider",
  "title": "Divider",
  "description": "A line between sections or items, with an optional label or button on it.",
  "kind": "component",
  "category": "interaction",
  "categories": [
    "interaction"
  ],
  "access": "free",
  "order": 704,
  "prompt": "Use <Divider /> between sections, or pass children (a word, icon or small button) to put it on the line and align sets where. variant fade softens the ends, vertical stands between inline items. spacing sets the margin around it in px.",
  "thumb": { "demo": true },
  "dependencies": [],
  "registryDependencies": [],
  "files": [
    {
      "source": "divider.tsx",
      "target": "components/pixikit/divider.tsx"
    }
  ],
  "component": "Divider",
  "props": [
    {
      "name": "children",
      "type": "ReactNode",
      "description": "A label, icon or button shown on the line.",
      "optional": true,
      "control": null
    },
    {
      "name": "align",
      "type": "'start' | 'center' | 'end'",
      "description": "Where the children sit along the line.",
      "default": "center",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "start",
          "center",
          "end"
        ]
      }
    },
    {
      "name": "orientation",
      "type": "'horizontal' | 'vertical'",
      "description": "`horizontal` runs across, `vertical` stands between neighbours.",
      "default": "horizontal",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "horizontal",
          "vertical"
        ]
      }
    },
    {
      "name": "variant",
      "type": "'solid' | 'dashed' | 'fade'",
      "description": "`fade` lets the line fade out at its ends.",
      "default": "solid",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "solid",
          "dashed",
          "fade"
        ]
      }
    },
    {
      "name": "spacing",
      "type": "number",
      "description": "Space around the line, in px.",
      "default": 16,
      "optional": true,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 48,
        "step": 2,
        "unit": "px"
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
