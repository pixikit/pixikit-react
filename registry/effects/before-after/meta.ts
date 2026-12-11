import type { ItemMeta } from '../../types';

export default {
  name: "before-after",
  title: "Before After",
  description: "Splits two photos with a draggable divider that slides on with inertia, follows the pointer on hover, sweeps gently while idle and works from the keyboard.",
  kind: "effect",
  category: "image",
  categories: [
    "image"
  ],
  access: "free",
  order: 400,
  thumb: {
    "props": {
      "beforeImage": "/media/photos/temple.webp",
      "afterImage": "/media/photos/temple-winter.webp",
      "dragOnHover": true,
      "showLabels": true,
      "labelText": {
        "before": "Autumn",
        "after": "Winter"
      },
      "className": "h-80 w-full"
    },
    "script": [
      {
        "type": "move",
        "from": [
          15,
          50
        ],
        "to": [
          85,
          50
        ],
        "ms": 1100
      },
      {
        "type": "move",
        "from": [
          85,
          50
        ],
        "to": [
          30,
          50
        ],
        "ms": 800
      },
      {
        "type": "wait",
        "ms": 600
      }
    ]
  },
  prompt: "Give <BeforeAfter beforeImage=\"...\" afterImage=\"...\" className=\"aspect-video w-full\" /> two images of the same size; the before image shows on the left (or top) of the divider. Drag the divider, use the arrow keys (Shift steps by 10, Home and End jump to the ends, PageUp and PageDown step by 10), or set dragOnHover to make it follow the pointer and ease back to initialPosition on leave. orientation switches between a vertical and a horizontal divider; enableInertia lets it glide after release and autoAnimate sweeps it gently while nobody touches it. showLabels adds two labels (labelText sets the words, labelPosition the corner for the first one, the second takes the opposite corner) and showPercentage adds a pill that travels with the divider. dividerWidth, dividerColor, showHandle, handleSize, handleColor and handleIcon restyle the divider. onPositionChange, onDragStart and onDragEnd report what the user does. Inertia, easing and the sweep stop for reduced motion or when reducedMotion is set.",
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      "source": "before-after.tsx",
      "target": "components/effects/before-after.tsx"
    },
    {
      "source": "before-after-motion.ts",
      "target": "components/effects/before-after-motion.ts"
    }
  ],
  component: "BeforeAfter",
  props: [
    {
      "name": "beforeImage",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "The image shown on the left (or top).",
      "control": {
        "type": "file"
      }
    },
    {
      "name": "afterImage",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "The image shown on the right (or bottom).",
      "control": {
        "type": "file"
      }
    },
    {
      "name": "beforeAlt",
      "type": "string",
      "optional": true,
      "default": "Before",
      "description": "Alt text of the before image.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "afterAlt",
      "type": "string",
      "optional": true,
      "default": "After",
      "description": "Alt text of the after image.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "initialPosition",
      "type": "number",
      "optional": true,
      "default": 50,
      "description": "Where the divider rests, 0 to 100.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 100,
        "step": 1
      }
    },
    {
      "name": "orientation",
      "type": "'horizontal' | 'vertical'",
      "optional": true,
      "default": "horizontal",
      "description": "Divider runs up and down, or across.",
      "control": {
        "type": "select",
        "options": [
          "horizontal",
          "vertical"
        ]
      }
    },
    {
      "name": "enableInertia",
      "type": "boolean",
      "optional": true,
      "default": true,
      "description": "The divider keeps sliding for a moment after you let go.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "dragOnHover",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "The divider follows the pointer without pressing, and eases back on leave.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "autoAnimate",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "The divider sweeps gently around its resting position while idle.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "dividerWidth",
      "type": "number",
      "optional": true,
      "default": 3,
      "description": "Thickness of the divider line, in pixels.",
      "control": {
        "type": "slider",
        "min": 1,
        "max": 10,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "showHandle",
      "type": "boolean",
      "optional": true,
      "default": true,
      "description": "Shows the round grip on the divider.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "handleSize",
      "type": "number",
      "optional": true,
      "default": 48,
      "description": "Size of the grip, in pixels.",
      "control": {
        "type": "slider",
        "min": 24,
        "max": 80,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "handleIcon",
      "type": "ReactNode",
      "optional": true,
      "description": "Replaces the dots on the grip.",
      "control": null
    },
    {
      "name": "dividerColor",
      "type": "string",
      "optional": true,
      "default": "white",
      "description": "Colour of the divider line.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "handleColor",
      "type": "string",
      "optional": true,
      "default": "white",
      "description": "Colour of the grip.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "onPositionChange",
      "type": "(position: number) => void",
      "optional": true,
      "description": "Called with the divider position, 0 to 100, as it moves.",
      "control": null
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "control": null
    },
    {
      "name": "imageClassName",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "Extra classes for both images.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "showLabels",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Shows a label on each image.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "labelText",
      "type": "{ before: string; after: string }",
      "optional": true,
      "defaultCode": "{ before: 'Before', after: 'After' }",
      "description": "The words on the two labels.",
      "control": null
    },
    {
      "name": "labelPosition",
      "type": "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'",
      "optional": true,
      "default": "top-left",
      "description": "Corner of the before label; the after label takes the opposite one.",
      "control": {
        "type": "select",
        "options": [
          "top-left",
          "top-right",
          "bottom-left",
          "bottom-right"
        ]
      }
    },
    {
      "name": "labelClassName",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "Extra classes for both labels.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "beforeLabelClassName",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "Extra classes for the before label.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "afterLabelClassName",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "Extra classes for the after label.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "showPercentage",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Shows the divider position as a percentage that travels with it.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "percentagePosition",
      "type": "'top' | 'bottom'",
      "optional": true,
      "default": "top",
      "description": "Which edge the percentage sits on; in vertical mode, left or right.",
      "control": {
        "type": "select",
        "options": [
          "top",
          "bottom"
        ]
      }
    },
    {
      "name": "onDragStart",
      "type": "() => void",
      "optional": true,
      "description": "Called when a drag starts.",
      "control": null
    },
    {
      "name": "onDragEnd",
      "type": "() => void",
      "optional": true,
      "description": "Called when a drag ends.",
      "control": null
    },
    {
      "name": "ariaLabel",
      "type": "string",
      "optional": true,
      "default": "Image comparison slider",
      "description": "Accessible name of the divider.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "reducedMotion",
      "type": "boolean",
      "optional": true,
      "default": false,
      "description": "Turns off inertia, easing and the idle sweep, whatever the system setting says.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "style",
      "type": "CSSProperties",
      "optional": true,
      "control": null
    }
  ],
} satisfies ItemMeta;
