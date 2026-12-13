import type { ItemMeta } from '../../types';

export default {
  "name": "bead-shift",
  "title": "Bead Shift",
  "description": "A field of glowing, grainy beads that swell, thin out and shift across a warped grid.",
  "kind": "effect",
  "category": "background",
  "categories": [
    "background"
  ],
  "access": "free",
  "order": 832,
  "prompt": "Put it first inside a relative, overflow-hidden section as <BeadShift className=\"absolute inset-0 size-full\" /> and the content after it sits on top. The background is transparent, so set the section colour. color is the bead colour (any CSS colour), size and scale set how big and how many, blur how soft and grainy the edges are, and speed how fast it shifts (0 holds it). It ignores the pointer.",
  "thumb": {
    "props": {
      "className": "h-80"
    }
  },
  "dependencies": [],
  "registryDependencies": [
    "shader-canvas"
  ],
  "files": [
    {
      "source": "bead-shift.tsx",
      "target": "components/effects/bead-shift.tsx"
    }
  ],
  "component": "BeadShift",
  "props": [
    {
      "name": "speed",
      "type": "number",
      "optional": true,
      "default": 0.5,
      "description": "How fast the field shifts; 0 holds it still.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 5,
        "step": 0.05
      }
    },
    {
      "name": "scale",
      "type": "number",
      "optional": true,
      "default": 0.6,
      "description": "How coarse the pattern is. Higher values pack in more beads.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "size",
      "type": "number",
      "optional": true,
      "default": 0.6,
      "description": "The size of each bead.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "blur",
      "type": "number",
      "optional": true,
      "default": 0.5,
      "description": "How soft and grainy the bead edges are, 0.1 to 1.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "color",
      "type": "string",
      "optional": true,
      "default": "#FF9FFC",
      "description": "The colour of the beads; any CSS colour.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "description": "Classes for the canvas. It fills its parent, with a 240px minimum height.",
      "control": null
    }
  ]
} satisfies ItemMeta;
