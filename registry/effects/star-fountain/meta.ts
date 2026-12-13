import type { ItemMeta } from '../../types';

export default {
  "name": "star-fountain",
  "title": "Star Fountain",
  "description": "A fountain of stars streaming up and out from a point at the bottom of the frame, over a soft flower of light, in two layers with a slow wobble.",
  "kind": "effect",
  "category": "background",
  "categories": [
    "background"
  ],
  "access": "free",
  "order": 845,
  "prompt": "Put <StarFountain className=\"absolute inset-0 size-full\" /> first inside a relative, overflow-hidden section. color tints the stars and the glow; speed, density, starCount, starSize, twinkleSpeed and wobbleAmount shape the stars, innerLayerIntensity and outerLayerIntensity balance the two layers, flowerIntensity is the bloom at the source and fadeHeight how far the stars carry before they fade. centerX and centerY move the source (0.5, 0.5 is the bottom centre of the frame); brightness and opacity finish it.",
  "thumb": {
    "props": {
      "className": "h-80", starSize: 0.6, brightness: 1.8, starCount: 160, flowerIntensity: 1, color: '#a855f7' }
  },
  "dependencies": [],
  "registryDependencies": [
    "shader-canvas"
  ],
  "files": [
    {
      "source": "star-fountain.tsx",
      "target": "components/effects/star-fountain.tsx"
    }
  ],
  "component": "StarFountain",
  "props": [
    {
      "name": "speed",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "How fast the stars stream out.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 5,
        "step": 0.1
      }
    },
    {
      "name": "density",
      "type": "number",
      "optional": true,
      "default": 0.5,
      "description": "How many stars each stream carries.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "starCount",
      "type": "number",
      "optional": true,
      "default": 100,
      "description": "Number of star streams around the source.",
      "control": {
        "type": "slider",
        "min": 10,
        "max": 400,
        "step": 1
      }
    },
    {
      "name": "color",
      "type": "string",
      "optional": true,
      "default": "#e3b3ea",
      "description": "The colour of the stars and the glow.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "centerX",
      "type": "number",
      "optional": true,
      "default": 0.5,
      "description": "Horizontal position of the source, from 0 (left) to 1 (right).",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "centerY",
      "type": "number",
      "optional": true,
      "default": 0.5,
      "description": "Vertical position of the source. 0.5 puts it on the bottom edge of the frame.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "starSize",
      "type": "number",
      "optional": true,
      "default": 0.3,
      "description": "Size of the stars.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "brightness",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "Brightness of the stars and the glow.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 3,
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
      "name": "flowerIntensity",
      "type": "number",
      "optional": true,
      "default": 0.5,
      "description": "Strength of the petal-shaped bloom around the source.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "twinkleSpeed",
      "type": "number",
      "optional": true,
      "default": 0.2,
      "description": "How quickly the stars twinkle.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 2,
        "step": 0.05
      }
    },
    {
      "name": "wobbleAmount",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "How much the stars sway sideways as they travel.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 2,
        "step": 0.05
      }
    },
    {
      "name": "innerLayerIntensity",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "Brightness of the inner layer of smaller stars.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "outerLayerIntensity",
      "type": "number",
      "optional": true,
      "default": 1.5,
      "description": "Brightness of the outer layer of larger stars.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "fadeHeight",
      "type": "number",
      "optional": true,
      "default": 2.5,
      "description": "How far the stars carry before they fade. Higher values reach further up the frame.",
      "control": {
        "type": "slider",
        "min": 0.5,
        "max": 5,
        "step": 0.1
      }
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "description": "Classes for the container. It fills its parent, with a 240px minimum height.",
      "control": null
    }
  ]
} satisfies ItemMeta;
