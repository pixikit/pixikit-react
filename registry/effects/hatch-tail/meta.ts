import type { ItemMeta } from '../../types';

export default {
  "name": "hatch-tail",
  "title": "Hatch Tail",
  "description": "A pointer trail drawn as a fading field of ordered-dither cells.",
  "kind": "effect",
  "category": "interaction",
  "categories": [
    "interaction"
  ],
  "access": "free",
  "order": 876,
  "prompt": "Drop <HatchTail /> inside a relative container; the pointer lays a pixelated dither trail there that fades away and never takes clicks. ditherSize is the cell size in pixels, radius how wide the trail is as a fraction of the container width, exponent how hard its edge falls off, decay how fast it fades per frame and intensity how dense it is. color is any CSS colour.",
  "thumb": {
    "demo": true,
    "props": {
      "className": "h-80 w-full", "ditherSize": 8, "radius": 0.25, "intensity": 1, "color": "#8b5cf6" },
    "script": [
      {
        "type": "move",
        "from": [
          15,
          65
        ],
        "to": [
          85,
          35
        ],
        "ms": 900
      },
      {
        "type": "move",
        "from": [
          85,
          35
        ],
        "to": [
          30,
          55
        ],
        "ms": 900
      }
    ]
  },
  "dependencies": [],
  "registryDependencies": [
    "pointer-field"
  ],
  "files": [
    {
      "source": "hatch-tail.tsx",
      "target": "components/effects/hatch-tail.tsx"
    }
  ],
  "component": "HatchTail",
  "props": [
    {
      "name": "ditherSize",
      "type": "number",
      "optional": true,
      "description": "Size of one dither cell, in pixels.",
      "default": 6,
      "control": {
        "type": "slider",
        "min": 1,
        "max": 16,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "radius",
      "type": "number",
      "optional": true,
      "description": "Radius of the pointer's influence, as a fraction of the width.",
      "default": 0.1,
      "control": {
        "type": "slider",
        "min": 0.01,
        "max": 0.5,
        "step": 0.01
      }
    },
    {
      "name": "exponent",
      "type": "number",
      "optional": true,
      "description": "Falloff of the trail's edge; higher is tighter and harder.",
      "default": 2,
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 5,
        "step": 0.1
      }
    },
    {
      "name": "decay",
      "type": "number",
      "optional": true,
      "description": "How fast the trail fades each frame, 0 to 1.",
      "default": 0.01,
      "control": {
        "type": "slider",
        "min": 0.001,
        "max": 0.1,
        "step": 0.001
      }
    },
    {
      "name": "intensity",
      "type": "number",
      "optional": true,
      "description": "Strength of the trail; higher fills more cells.",
      "default": 0.5,
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 2,
        "step": 0.1
      }
    },
    {
      "name": "color",
      "type": "string",
      "optional": true,
      "description": "Colour of the dither cells; any CSS colour.",
      "default": "#ff9ffc",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "control": null
    },
    {
      "name": "style",
      "type": "CSSProperties",
      "optional": true,
      "control": null
    }
  ]
} satisfies ItemMeta;
