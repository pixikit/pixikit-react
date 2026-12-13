import type { ItemMeta } from '../../types';

export default {
  "name": "tile-screen",
  "title": "Tile Screen",
  "description": "A tiled mosaic seen over a moving wave of colour or over a video of your own.",
  "kind": "effect",
  "category": "background",
  "categories": [
    "background"
  ],
  "access": "free",
  "order": 836,
  "prompt": "Put it first inside a relative, overflow-hidden section as <TileScreen className=\"absolute inset-0 size-full\" /> and the content after it sits on top. variant is shader (a wave built from color1, color2 and color3) or video (set videoSrc to a muted, looping clip that allows cross-origin reads; with no videoSrc it draws nothing). pixelSize sets the tile size, borderIntensity the lines between tiles, waveWidth the band width (small for thin arcs), waveIntensity the colour (0 is grey), speed and opacity the rest. It ignores the pointer and is transparent where the wave is absent, so it suits light and dark pages.",
  "thumb": {
    "props": {
      "className": "h-80",
      "pixelSize": 8
    }
  },
  "dependencies": [],
  "registryDependencies": [
    "shader-canvas"
  ],
  "files": [
    {
      "source": "tile-screen.tsx",
      "target": "components/effects/tile-screen.tsx"
    }
  ],
  "component": "TileScreen",
  "props": [
    {
      "name": "width",
      "type": "number | string",
      "optional": true,
      "default": "100%",
      "description": "The width of the frame. A number is pixels.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "height",
      "type": "number | string",
      "optional": true,
      "default": "100%",
      "description": "The height of the frame. A number is pixels.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "variant",
      "type": "'shader' | 'video'",
      "optional": true,
      "default": "shader",
      "description": "Tiles over a moving wave of colour, or over a video you supply.",
      "control": {
        "type": "select",
        "options": [
          "shader",
          "video"
        ]
      }
    },
    {
      "name": "videoSrc",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "The video the tiles show when variant is video. Nothing is drawn until it is set.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "speed",
      "type": "number",
      "optional": true,
      "default": 0.3,
      "description": "How fast the wave rolls.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 3,
        "step": 0.05
      }
    },
    {
      "name": "color1",
      "type": "string",
      "optional": true,
      "default": "#5227FF",
      "description": "The first colour of the wave; any CSS colour.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "color2",
      "type": "string",
      "optional": true,
      "default": "#FF9FFC",
      "description": "The second colour of the wave.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "color3",
      "type": "string",
      "optional": true,
      "default": "#27C5FF",
      "description": "The third colour of the wave.",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "waveIntensity",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "How much colour the wave carries, from grey at 0 to vivid at 2.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 2,
        "step": 0.05
      }
    },
    {
      "name": "waveWidth",
      "type": "number",
      "optional": true,
      "default": 20,
      "description": "How wide each wave band is. Small values draw thin arcs, large ones fill the frame.",
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 40,
        "step": 0.1
      }
    },
    {
      "name": "pixelSize",
      "type": "number",
      "optional": true,
      "default": 10,
      "description": "The size of each tile, in pixels.",
      "control": {
        "type": "slider",
        "min": 1,
        "max": 50,
        "step": 1
      }
    },
    {
      "name": "borderIntensity",
      "type": "number",
      "optional": true,
      "default": 0.8,
      "description": "How dark the lines between the tiles are, 0 to 1.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 1,
        "step": 0.01
      }
    },
    {
      "name": "opacity",
      "type": "number",
      "optional": true,
      "default": 1,
      "description": "The opacity of the tiles.",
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
      "default": "high",
      "description": "The render resolution. Lower is cheaper on very large screens.",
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
      "name": "children",
      "type": "ReactNode",
      "optional": true,
      "description": "Content placed over the tiles.",
      "control": null
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "description": "Classes for the frame. It fills its parent, with a 240px minimum height.",
      "control": null
    }
  ]
} satisfies ItemMeta;
