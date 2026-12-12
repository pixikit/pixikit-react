import type { ItemMeta } from '../../types';

export default {
  "name": "spring-tail",
  "title": "Spring Tail",
  "description": "A soft, springy tail follows the pointer, swings out when it turns and snaps back when it stops.",
  "kind": "effect",
  "category": "interaction",
  "categories": [
    "interaction"
  ],
  "access": "free",
  "order": 787,
  "prompt": "Place <SpringTail color=\"#111\" /> inside a relative section: the tail runs inside the nearest positioned parent, never takes clicks and leaves the system cursor alone. pointsCount is its length, lineWidth its thickness (0 to 1), springStrength and dampening set the swing, smoothFactor how smoothly the head follows. blur softens the edge in pixels, trailOpacity fades it, velocityScale thickens it with speed and mixBlendMode sets how its strokes combine. Set color for the background it sits on.",
  "thumb": {
    "props": {
      "color": "#A78BFA",
      "lineWidth": 0.7,
      "blur": 4,
      "trailOpacity": 0.8,
      "pointsCount": 60,
      "className": "relative h-80 w-full rounded-xl bg-[#0f0e14]"
    },
    "script": [
      {
        "type": "move",
        "from": [
          15,
          65
        ],
        "to": [
          50,
          25
        ],
        "ms": 700
      },
      {
        "type": "move",
        "from": [
          50,
          25
        ],
        "to": [
          85,
          60
        ],
        "ms": 700
      },
      {
        "type": "move",
        "from": [
          85,
          60
        ],
        "to": [
          30,
          70
        ],
        "ms": 700
      }
    ]
  },
  "dependencies": [],
  "registryDependencies": [],
  "files": [
    {
      "source": "spring-tail.tsx",
      "target": "components/effects/spring-tail.tsx"
    }
  ],
  "component": "SpringTail",
  "props": [
    {
      "name": "pointsCount",
      "type": "number",
      "optional": true,
      "description": "How many points make up the tail.",
      "default": 40,
      "control": {
        "type": "slider",
        "min": 10,
        "max": 80,
        "step": 1
      }
    },
    {
      "name": "lineWidth",
      "type": "number",
      "optional": true,
      "description": "Thickness of the tail at the pointer, 0 to 1 of 56 pixels.",
      "default": 0.3,
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 1,
        "step": 0.05
      }
    },
    {
      "name": "springStrength",
      "type": "number",
      "optional": true,
      "description": "How hard each point is pulled toward the one ahead of it.",
      "default": 0.4,
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 0.5,
        "step": 0.01
      }
    },
    {
      "name": "dampening",
      "type": "number",
      "optional": true,
      "description": "How quickly the swing dies out; higher settles sooner.",
      "default": 0.5,
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 0.7,
        "step": 0.01
      }
    },
    {
      "name": "color",
      "type": "string",
      "optional": true,
      "description": "Colour of the tail; any CSS colour.",
      "default": "#000000",
      "control": {
        "type": "color"
      }
    },
    {
      "name": "blur",
      "type": "number",
      "optional": true,
      "description": "Softness of the tail's edge in pixels.",
      "default": 0,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 10,
        "step": 0.5,
        "unit": "px"
      }
    },
    {
      "name": "mixBlendMode",
      "type": "GlobalCompositeOperation",
      "optional": true,
      "description": "How the tail's strokes combine with each other.",
      "default": "source-over",
      "control": {
        "type": "select",
        "options": [
          "source-over",
          "multiply",
          "screen",
          "overlay",
          "darken",
          "lighten",
          "lighter",
          "difference"
        ]
      }
    },
    {
      "name": "velocityScale",
      "type": "boolean",
      "optional": true,
      "description": "Makes the tail thicker the faster the pointer moves.",
      "default": false,
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "trailOpacity",
      "type": "number",
      "optional": true,
      "description": "Opacity of the whole tail.",
      "default": 1,
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 1,
        "step": 0.05
      }
    },
    {
      "name": "smoothFactor",
      "type": "number",
      "optional": true,
      "description": "How smoothly the head follows the pointer; higher is slower.",
      "default": 1,
      "control": {
        "type": "slider",
        "min": 0.1,
        "max": 2,
        "step": 0.1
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
