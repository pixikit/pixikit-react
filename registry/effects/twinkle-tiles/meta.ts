import type { ItemMeta } from '../../types';

export default {
  "name": "twinkle-tiles",
  "title": "Twinkle Tiles",
  "description": "A grid of small squares that quietly twinkle, thickest on one side and thinning out toward the other.",
  "kind": "effect",
  "category": "background",
  "categories": [
    "background"
  ],
  "access": "free",
  "order": 830,
  "prompt": "Put it first inside a relative, overflow-hidden section as <TwinkleTiles className=\"absolute inset-0 size-full\" /> and the content after it sits on top. direction picks the side the tiles gather on; fadeStart, fadeEnd and falloff set how they thin out. gridSize and squareSize set the tile scale, twinkleSpeed, twinkleStrength and minBrightness the shimmer. squareColor takes any CSS colour and the background is transparent, so it suits light and dark pages. It ignores the pointer.",
  "thumb": {
    "props": {
      "className": "h-80",
      "gridSize": 36
    }
  },
  "dependencies": [],
  "registryDependencies": [
    "shader-canvas"
  ],
  "files": [
    {
      "source": "twinkle-tiles.tsx",
      "target": "components/effects/twinkle-tiles.tsx"
    }
  ],
  "component": "TwinkleTiles",
  "props": [
    {
      "name": "direction",
      "type": "'right' | 'left' | 'top' | 'bottom'",
      "optional": true,
      "default": "right",
      "description": "The side the tiles are densest on; they thin out toward the opposite side.",
      "control": {
        "type": "select",
        "options": [
          "right",
          "left",
          "top",
          "bottom"
        ]
      }
    },
    {
      "name": "gridSize",
      "type": "number",
      "optional": true,
      "default": 52,
      "description": "How many tiles fit across the width.",
      "control": {
        "type": "slider",
        "min": 8,
        "max": 200,
        "step": 1
      }
    },
    {
      "name": "squareSize",
      "type": "number",
      "optional": true,
      "default": 0.57,
      "description": "The size of each square inside its cell, 0.1 to 0.98.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 0.98,
        "step": 0.01
      }
    },
    {
      "name": "fadeStart",
      "type": "number",
      "optional": true,
      "default": 0.33,
      "description": "Where the thinning begins, 0 at the dense side to 1 at the far side.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "fadeEnd",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "Where the last tile disappears, 0 at the dense side to 1 at the far side.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "falloff",
      "type": "number",
      "optional": true,
      "default": 1.25,
      "description": "How sharply the density drops between the two. Higher thins out faster.",
      "control": {
        "type": "slider",
        "min": 0.3,
        "max": 6,
        "step": 0.05
      }
    },
    {
      "name": "minBrightness",
      "type": "number",
      "optional": true,
      "default": 0.55,
      "description": "The dimmest a twinkling tile gets, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "twinkleSpeed",
      "type": "number",
      "optional": true,
      "default": 1.4,
      "description": "How fast the tiles twinkle.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 4,
        "step": 0.05
      }
    },
    {
      "name": "twinkleStrength",
      "type": "number",
      "optional": true,
      "default": 0.94,
      "description": "How far each tile swings between dim and bright, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "intensity",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "A gain on every tile's brightness.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 2,
        "step": 0.01
      }
    },
    {
      "name": "opacity",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "The opacity of all the tiles.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "squareColor",
      "type": "string",
      "optional": true,
      "default": "#BB29FF",
      "description": "The colour of the tiles; any CSS colour.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "backgroundColor",
      "type": "string",
      "optional": true,
      "default": "transparent",
      "description": "The colour behind the tiles. Transparent by default, so the page shows through.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "dpr",
      "type": "number",
      "optional": true,
      "default": 1.5,
      "description": "The highest device pixel ratio drawn.",
      "control": {
        "type": "slider",
        "min": 0.5,
        "max": 2,
        "step": 0.25
      }
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "description": "Classes for the canvas. It fills its parent, with a 240px minimum height.",
      "control": null
    },
    {
      "name": "style",
      "type": "CSSProperties",
      "optional": true,
      "description": "Inline styles for the canvas.",
      "control": null
    }
  ]
} satisfies ItemMeta;
