import type { ItemMeta } from '../../types';

export default {
  "name": "nudge-grid",
  "title": "Nudge Grid",
  "description": "A grid of tiny coloured shapes that swell and turn under the pointer, with a ring of swelling that rolls out from every click.",
  "kind": "effect",
  "category": "background",
  "categories": [
    "background"
  ],
  "access": "free",
  "order": 831,
  "prompt": "Put it first inside a relative, overflow-hidden section as <NudgeGrid className=\"absolute inset-0 size-full\" /> and the content after it sits on top. cellSize sets the spacing, shapes picks circle, triangle or square, colors takes CSS colours or { stops: [a, b] } gradients. influenceRadiusVmin is how far the pointer reaches; idleScale, minPeakScale and maxPeakScale set how small shapes rest and how large they swell, attackTime and releaseTime how quickly. A click sends a ring out at burstSpeed and burstThickness, and ref.burst(x, y) sends one from code (the centre when left out); Touch works like the pointer.",
  "thumb": {
    "props": {
      "className": "h-80",
      "cellSize": 64,
      "idleScale": 0.5
    },
    "script": [
      {
        "type": "move",
        "from": [
          15,
          70
        ],
        "to": [
          60,
          40
        ],
        "ms": 1000
      },
      {
        "type": "click",
        "at": [
          60,
          40
        ]
      },
      {
        "type": "move",
        "from": [
          60,
          40
        ],
        "to": [
          85,
          65
        ],
        "ms": 900
      }
    ]
  },
  "dependencies": [],
  "registryDependencies": [],
  "files": [
    {
      "source": "nudge-grid.tsx",
      "target": "components/effects/nudge-grid.tsx"
    }
  ],
  "component": "NudgeGrid",
  "props": [
    {
      "name": "width",
      "type": "string | number",
      "optional": true,
      "default": "100%",
      "description": "The width of the grid, any CSS length or a number of pixels.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "height",
      "type": "string | number",
      "optional": true,
      "default": "100%",
      "description": "The height of the grid, any CSS length or a number of pixels. It never goes under 240px.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "cellSize",
      "type": "number",
      "optional": true,
      "default": 40,
      "description": "The distance between shapes, in pixels.",
      "control": {
        "type": "slider",
        "min": 16,
        "max": 96,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "influenceRadiusVmin",
      "type": "number",
      "optional": true,
      "default": 30,
      "description": "How far the pointer reaches, as a percentage of the shorter side, 5 to 80.",
      "control": {
        "type": "slider",
        "min": 5,
        "max": 80,
        "step": 1
      }
    },
    {
      "name": "attackTime",
      "type": "number",
      "optional": true,
      "default": 0.5,
      "description": "Seconds a shape takes to swell once the pointer or a ring reaches it.",
      "control": {
        "type": "slider",
        "min": 0.05,
        "max": 2,
        "step": 0.05,
        "unit": "s"
      }
    },
    {
      "name": "releaseTime",
      "type": "number",
      "optional": true,
      "default": 0.6,
      "description": "Seconds a shape takes to shrink back once it is let go.",
      "control": {
        "type": "slider",
        "min": 0.05,
        "max": 2,
        "step": 0.05,
        "unit": "s"
      }
    },
    {
      "name": "idleScale",
      "type": "number",
      "optional": true,
      "default": 0.09,
      "description": "How large a resting shape is; 1 is a shape swollen to its smallest peak.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 0.5,
        "step": 0.01
      }
    },
    {
      "name": "minPeakScale",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "The smallest scale a shape swells to; each one picks its own between this and the largest.",
      "control": {
        "type": "slider",
        "min": 0.5,
        "max": 4,
        "step": 0.05
      }
    },
    {
      "name": "maxPeakScale",
      "type": "number",
      "optional": true,
      "default": 3,
      "description": "The largest scale a shape swells to.",
      "control": {
        "type": "slider",
        "min": 1,
        "max": 6,
        "step": 0.05
      }
    },
    {
      "name": "burstSpeed",
      "type": "number",
      "optional": true,
      "default": 1200,
      "description": "How fast a click's ring spreads, in pixels per second.",
      "control": {
        "type": "slider",
        "min": 200,
        "max": 4000,
        "step": 50,
        "unit": "px/s"
      }
    },
    {
      "name": "burstThickness",
      "type": "number",
      "optional": true,
      "default": 180,
      "description": "How wide a click's ring is, in pixels.",
      "control": {
        "type": "slider",
        "min": 40,
        "max": 600,
        "step": 10,
        "unit": "px"
      }
    },
    {
      "name": "backgroundColor",
      "type": "string",
      "optional": true,
      "default": "transparent",
      "description": "The colour behind the shapes. Transparent by default.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "shapes",
      "type": "('circle' | 'triangle' | 'square')[]",
      "optional": true,
      "default": [
        "circle",
        "triangle",
        "square"
      ],
      "description": "Which shapes the grid is made of; each cell draws one of them.",
      "control": null
    },
    {
      "name": "colors",
      "type": "NudgeGridColor[]",
      "optional": true,
      "description": "The colours cells pick from: a CSS colour, or two colours for a gradient. Seventeen bright colours and gradients by default.",
      "control": null,
      "defaultCode": "DEFAULT_COLORS"
    },
    {
      "name": "dpr",
      "type": "number",
      "optional": true,
      "default": 2,
      "description": "The highest device pixel ratio drawn.",
      "control": {
        "type": "slider",
        "min": 0.5,
        "max": 2,
        "step": 0.25
      }
    },
    {
      "name": "opacity",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "The opacity of the whole grid.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "children",
      "type": "ReactNode",
      "optional": true,
      "description": "Content layered above the grid.",
      "control": null
    },
    {
      "name": "ref",
      "type": "Ref<NudgeGridHandle>",
      "optional": true,
      "description": "Handle with burst(x, y): sends a ring out from a point in pixels, the centre when left out.",
      "control": null
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "description": "Classes for the container. It fills its parent, with a 240px minimum height.",
      "control": null
    },
    {
      "name": "style",
      "type": "CSSProperties",
      "optional": true,
      "description": "Inline styles for the container.",
      "control": null
    }
  ]
} satisfies ItemMeta;
