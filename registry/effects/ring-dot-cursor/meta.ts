import type { ItemMeta } from '../../types';

export default {
  "name": "ring-dot-cursor",
  "title": "Ring Dot Cursor",
  "description": "A ring and dot cursor on springs; the ring stretches around hovered targets and can show an image inside.",
  "kind": "effect",
  "category": "interaction",
  "categories": [
    "interaction"
  ],
  "access": "free",
  "order": 871,
  "prompt": "Place <RingDotCursor /> inside a relative container; it follows the pointer there and never hides the system cursor. targets is a list of CSS selectors (.card, button); when the pointer is over one the ring springs to its size and corner radius and the dot hides. images gives one picture per target (same order), shown inside the ring at imageScale for imageAnimationDuration seconds. circleSize, dotSize, circleBorderWidth and targetPadding are pixels; circleStiffness/Damping and dotStiffness/Damping tune the springs. circleColor and dotColor default to currentColor so the cursor reads on light and dark; mixBlendMode takes normal, difference or exclusion. elastic stretches the ring along its direction of travel. children render inside the ring. Touch pointers are ignored unless showOnTouch is true.",
  "thumb": {
    "demo": true,
    "props": {
      "targets": [
        ".rd-image",
        ".rd-plain"
      ],
      "className": "h-80 w-full",
      "circleSize": 100,
      "dotSize": 14
    },
    "script": [
      {
        "type": "move",
        "from": [
          20,
          70
        ],
        "to": [
          70,
          40
        ],
        "ms": 800
      },
      {
        "type": "move",
        "from": [
          70,
          40
        ],
        "to": [
          40,
          60
        ],
        "ms": 800
      }
    ]
  },
  "dependencies": [],
  "registryDependencies": [
    "pointer-field"
  ],
  "files": [
    {
      "source": "ring-dot-cursor.tsx",
      "target": "components/effects/ring-dot-cursor.tsx"
    }
  ],
  "component": "RingDotCursor",
  "props": [
    {
      "name": "circleSize",
      "type": "number",
      "optional": true,
      "description": "Diameter of the outer ring at rest, in pixels.",
      "default": 40,
      "control": {
        "type": "slider",
        "min": 20,
        "max": 100,
        "step": 2,
        "unit": "px"
      }
    },
    {
      "name": "dotSize",
      "type": "number",
      "optional": true,
      "description": "Diameter of the inner dot, in pixels.",
      "default": 6,
      "control": {
        "type": "slider",
        "min": 2,
        "max": 20,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "circleColor",
      "type": "string",
      "optional": true,
      "description": "Colour of the ring; any CSS colour.",
      "default": "currentColor",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "dotColor",
      "type": "string",
      "optional": true,
      "description": "Colour of the dot; any CSS colour.",
      "default": "currentColor",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "circleStiffness",
      "type": "number",
      "optional": true,
      "description": "Spring stiffness of the ring; higher follows faster.",
      "default": 150,
      "control": {
        "type": "slider",
        "min": 50,
        "max": 500,
        "step": 10
      }
    },
    {
      "name": "circleDamping",
      "type": "number",
      "optional": true,
      "description": "Spring damping of the ring; higher settles with less overshoot.",
      "default": 20,
      "control": {
        "type": "slider",
        "min": 5,
        "max": 50,
        "step": 1
      }
    },
    {
      "name": "dotStiffness",
      "type": "number",
      "optional": true,
      "description": "Spring stiffness of the dot.",
      "default": 300,
      "control": {
        "type": "slider",
        "min": 50,
        "max": 500,
        "step": 10
      }
    },
    {
      "name": "dotDamping",
      "type": "number",
      "optional": true,
      "description": "Spring damping of the dot.",
      "default": 30,
      "control": {
        "type": "slider",
        "min": 5,
        "max": 50,
        "step": 1
      }
    },
    {
      "name": "circleBorderWidth",
      "type": "number",
      "optional": true,
      "description": "Width of the ring line, in pixels.",
      "default": 2,
      "control": {
        "type": "slider",
        "min": 1,
        "max": 8,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "control": null
    },
    {
      "name": "circleClassName",
      "type": "string",
      "optional": true,
      "control": {
        "type": "text"
      }
    },
    {
      "name": "dotClassName",
      "type": "string",
      "optional": true,
      "control": {
        "type": "text"
      }
    },
    {
      "name": "showOnTouch",
      "type": "boolean",
      "optional": true,
      "description": "Shows the cursor for touch pointers as well.",
      "default": false,
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "zIndex",
      "type": "number",
      "optional": true,
      "default": 9999,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 9999,
        "step": 1
      }
    },
    {
      "name": "elastic",
      "type": "boolean",
      "optional": true,
      "description": "Stretches the ring along its direction of travel.",
      "default": false,
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "imageClassName",
      "type": "string",
      "optional": true,
      "control": {
        "type": "text"
      }
    },
    {
      "name": "targetPadding",
      "type": "number",
      "optional": true,
      "description": "Space between the ring and a hovered target, in pixels.",
      "default": 0,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 50,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "targets",
      "type": "string[]",
      "optional": true,
      "description": "CSS selectors of the elements the ring wraps around when hovered.",
      "default": [],
      "control": null
    },
    {
      "name": "images",
      "type": "(string | undefined)[]",
      "optional": true,
      "description": "One image per target, shown inside the ring while that target is hovered.",
      "default": [],
      "control": null
    },
    {
      "name": "imageScale",
      "type": "number",
      "optional": true,
      "description": "Scale of an image inside the ring, 0 to 1.",
      "default": 0.9,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.05
      }
    },
    {
      "name": "imageAnimationDuration",
      "type": "number",
      "optional": true,
      "description": "Seconds the image takes to appear.",
      "default": 0.6,
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 2,
        "step": 0.1,
        "unit": "s"
      }
    },
    {
      "name": "mixBlendMode",
      "type": "string",
      "optional": true,
      "description": "CSS mix-blend-mode of the ring and dot.",
      "default": "normal",
      "control": {
        "type": "select",
        "options": [
          "normal",
          "difference",
          "exclusion"
        ]
      }
    },
    {
      "name": "children",
      "type": "ReactNode",
      "optional": true,
      "description": "Content drawn in the middle of the ring.",
      "control": null
    }
  ]
} satisfies ItemMeta;
