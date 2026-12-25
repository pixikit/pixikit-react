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
  "prompt": "Use <Button variant size shape leading trailing loading>Label</Button> for every action. Pass loading while a request runs: it shows a spinner, keeps the width and ignores clicks. Use shape=\"square\" with a leading icon and an aria-label for icon-only buttons. It accepts every native button prop. Pass href (and target, rel, download) to render a link with the same look, or render={Link} to use a framework link. background takes any CSS background (a gradient too) and color the text colour; hover, pressed, focus and disabled still work.",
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
      "name": "href",
      "type": "string",
      "description": "Makes the button a link to this address; it keeps the look, sizes, loading and icon slots.",
      "optional": true,
      "control": null
    },
    {
      "name": "target",
      "type": "string",
      "description": "Where a link opens, such as `_blank`.",
      "optional": true,
      "control": null
    },
    {
      "name": "rel",
      "type": "string",
      "description": "The relationship of a link, such as `noreferrer`.",
      "optional": true,
      "control": null
    },
    {
      "name": "download",
      "type": "string | boolean",
      "description": "Makes a link download its target; a string names the file.",
      "optional": true,
      "control": null
    },
    {
      "name": "render",
      "type": "ElementType",
      "description": "The component to render instead of the button or the plain link, such as a framework's `Link`, so navigation stays client-side. It receives `href` and the button's props.",
      "optional": true,
      "control": null
    },
    {
      "name": "background",
      "type": "string",
      "description": "Any CSS background for the fill, such as a gradient; hover, pressed, focus and disabled keep working over it.",
      "optional": true,
      "control": {
        "type": "text"
      }
    },
    {
      "name": "color",
      "type": "string",
      "description": "The text colour, any CSS colour.",
      "optional": true,
      "control": {
        "type": "color"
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
