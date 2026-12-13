import type { ItemMeta } from '../../types';

export default {
  "name": "sparkle-tunnel",
  "title": "Sparkle Tunnel",
  "description": "A glittering starfield warp tunnel: sparkles streak out from a vanishing point, with turbulence that swirls the tunnel.",
  "kind": "effect",
  "category": "background",
  "categories": [
    "background"
  ],
  "access": "free",
  "order": 846,
  "prompt": "Put <SparkleTunnel className=\"absolute inset-0\" /> first inside a relative, overflow-hidden section, or give it width and height. color tints the sparkles; speed, turbulence, density, starSize, focalDepth and brightness shape the tunnel; autoPlay false freezes it.",
  "thumb": {
    "props": {
      "density": 22, className: 'h-80', brightness: 1.8, starSize: 0.25, color: '#8b5cf6' }
  },
  "dependencies": [],
  "registryDependencies": [
    "shader-canvas"
  ],
  "files": [
    {
      "source": "sparkle-tunnel.tsx",
      "target": "components/effects/sparkle-tunnel.tsx"
    }
  ],
  "component": "SparkleTunnel",
  "props": [
    {
      "name": "width",
      "type": "number | string",
      "optional": true,
      "default": "100%",
      "description": "Width of the tunnel, a number of pixels or any CSS length.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "height",
      "type": "number | string",
      "optional": true,
      "default": "100%",
      "description": "Height of the tunnel, a number of pixels or any CSS length.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "speed",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "How fast the stars rush toward you.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "color",
      "type": "string",
      "optional": true,
      "default": "#B19EEF",
      "description": "The colour of the stars.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "density",
      "type": "number",
      "optional": true,
      "default": 20,
      "description": "How many stars fill the tunnel.",
      "control": {
        "type": "slider",
        "min": 5,
        "max": 30,
        "step": 0.5
      }
    },
    {
      "name": "brightness",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "Brightness of the stars.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "starSize",
      "type": "number",
      "optional": true,
      "default": 0.1,
      "description": "Size of the stars.",
      "control": {
        "type": "slider",
        "min": 0.05,
        "max": 0.3,
        "step": 0.005
      }
    },
    {
      "name": "focalDepth",
      "type": "number",
      "optional": true,
      "default": 0.05,
      "description": "How far from the centre the stars fade in. Higher values leave a wider dark core.",
      "control": {
        "type": "slider",
        "min": 0.01,
        "max": 0.2,
        "step": 0.005
      }
    },
    {
      "name": "turbulence",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "How much the tunnel swirls and bends.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 2,
        "step": 0.05
      }
    },
    {
      "name": "autoPlay",
      "type": "boolean",
      "optional": true,
      "default": true,
      "description": "Animate on its own. Off holds a still frame.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "description": "Classes for the container. It fills its parent, with a 240px minimum height.",
      "control": null
    },
    {
      "name": "children",
      "type": "ReactNode",
      "optional": true,
      "description": "Content placed over the tunnel.",
      "control": null
    }
  ]
} satisfies ItemMeta;
