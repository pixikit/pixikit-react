import type { ItemMeta } from '../../types';

export default {
  "name": "button",
  "title": "Button",
  "description": "A button with five variants, four sizes, icon slots and a loading state that keeps its width.",
  "kind": "component",
  "category": "forms",
  "categories": [
    "forms"
  ],
  "access": "free",
  "order": 700,
  "prompt": "Use <Button variant size shape leading trailing loading>Label</Button> for every action. Pass loading while a request runs: it shows a spinner, keeps the width and ignores clicks. Use shape=\"square\" with a leading icon and an aria-label for icon-only buttons. It accepts every native button prop.",
  "thumb": { "demo": true },
  "dependencies": [],
  "registryDependencies": [],
  "files": [
    {
      "source": "button.tsx",
      "target": "components/pixikit/button.tsx"
    }
  ],
  "component": "Button",
  "extends": [
    "ComponentProps<'button'>"
  ],
  "props": [
    {
      "name": "variant",
      "type": "'solid' | 'outline' | 'soft' | 'ghost' | 'danger'",
      "description": "The look of the button.",
      "default": "solid",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "solid",
          "outline",
          "soft",
          "ghost",
          "danger"
        ]
      }
    },
    {
      "name": "size",
      "type": "'xs' | 'sm' | 'md' | 'lg'",
      "description": "How big the button is.",
      "default": "md",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "xs",
          "sm",
          "md",
          "lg"
        ]
      }
    },
    {
      "name": "shape",
      "type": "'rounded' | 'pill' | 'square'",
      "description": "The corners; `square` is for a button with only an icon.",
      "default": "rounded",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "rounded",
          "pill",
          "square"
        ]
      }
    },
    {
      "name": "loading",
      "type": "boolean",
      "description": "Shows a spinner in place of the leading icon, keeps the width and ignores clicks.",
      "default": false,
      "optional": true,
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "leading",
      "type": "ReactNode",
      "description": "An icon before the label.",
      "optional": true,
      "control": null
    },
    {
      "name": "trailing",
      "type": "ReactNode",
      "description": "An icon after the label.",
      "optional": true,
      "control": null
    },
    {
      "name": "fullWidth",
      "type": "boolean",
      "description": "Stretches the button to the width of its container.",
      "default": false,
      "optional": true,
      "control": {
        "type": "switch"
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
