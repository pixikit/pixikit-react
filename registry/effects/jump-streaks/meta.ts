import type { ItemMeta } from '../../types';

export default {
  "name": "jump-streaks",
  "title": "Jump Streaks",
  "description": "A hyperspace jump: glowing streaks of stars rush out from the centre in three colours. Holding a click or touch compresses the tunnel.",
  "kind": "effect",
  "category": "background",
  "categories": [
    "background"
  ],
  "access": "free",
  "order": 847,
  "prompt": "Put <JumpStreaks className=\"absolute inset-0\" /> first inside a relative, overflow-hidden section, or give it width and height. primaryColor, secondaryColor and tertiaryColor tint the streaks; speed, intensity, streakCount, stretchFactor, fadePower, rotation and opacity shape them. interactionEnabled compresses the tunnel while the pointer is held down. quality, maxFPS and pauseWhenOffscreen keep it light.",
  "thumb": {
    "props": {}
  },
  "dependencies": [],
  "registryDependencies": [
    "shader-canvas"
  ],
  "files": [
    {
      "source": "jump-streaks.tsx",
      "target": "components/effects/jump-streaks.tsx"
    }
  ],
  "component": "JumpStreaks",
  "props": [
    {
      "name": "width",
      "type": "number | string",
      "optional": true,
      "default": "100%",
      "description": "Width of the effect, a number of pixels or any CSS length.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "height",
      "type": "number | string",
      "optional": true,
      "default": "100%",
      "description": "Height of the effect, a number of pixels or any CSS length.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "speed",
      "type": "number",
      "optional": true,
      "default": 0.5,
      "description": "How fast the streaks rush out.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "primaryColor",
      "type": "string",
      "optional": true,
      "default": "#5227FF",
      "description": "The main streak colour.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "secondaryColor",
      "type": "string",
      "optional": true,
      "default": "#FF9FFC",
      "description": "The second streak colour.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "tertiaryColor",
      "type": "string",
      "optional": true,
      "default": "#B19EEF",
      "description": "The third streak colour.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "streakCount",
      "type": "number",
      "optional": true,
      "default": 128,
      "description": "Number of streaks around the centre.",
      "control": {
        "type": "slider",
        "min": 32,
        "max": 256,
        "step": 1
      }
    },
    {
      "name": "stretchFactor",
      "type": "number",
      "optional": true,
      "default": 0.05,
      "description": "How long each streak is stretched.",
      "control": {
        "type": "slider",
        "min": 0.01,
        "max": 0.2,
        "step": 0.005
      }
    },
    {
      "name": "intensity",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "Brightness of the streaks.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "interactionEnabled",
      "type": "boolean",
      "optional": true,
      "default": true,
      "description": "Enable compression on mouse click.",
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "rotation",
      "type": "number",
      "optional": true,
      "default": 0,
      "description": "Rotates the whole tunnel, in radians.",
      "control": {
        "type": "slider",
        "min": -3.14,
        "max": 3.14,
        "step": 0.01
      }
    },
    {
      "name": "fadePower",
      "type": "number",
      "optional": true,
      "default": 2,
      "description": "How sharply streaks fade in near the centre. Higher values keep the centre darker.",
      "control": {
        "type": "slider",
        "min": 0.5,
        "max": 4,
        "step": 0.05
      }
    },
    {
      "name": "opacity",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "Opacity of the whole effect.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "quality",
      "type": "'low' | 'medium' | 'high'",
      "optional": true,
      "default": "medium",
      "description": "Render resolution. Lower is cheaper on large screens.",
      "control": {
        "type": "select",
        "options": [
          "low",
          "medium",
          "high"
        ]
      }
    },
    {
      "name": "maxFPS",
      "type": "number",
      "optional": true,
      "default": 60,
      "description": "The most frames drawn a second.",
      "control": {
        "type": "slider",
        "min": 15,
        "max": 120,
        "step": 1
      }
    },
    {
      "name": "pauseWhenOffscreen",
      "type": "boolean",
      "optional": true,
      "default": true,
      "description": "Stop drawing while the effect is scrolled out of view.",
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
      "description": "Content placed over the streaks.",
      "control": null
    }
  ]
} satisfies ItemMeta;
