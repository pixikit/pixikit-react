import type { ItemMeta } from '../../types';

export default {
  "name": "avatar",
  "title": "Avatar",
  "description": "A picture that falls back to initials on a tint picked from the name, with a presence dot.",
  "kind": "component",
  "category": "media",
  "categories": [
    "media"
  ],
  "access": "free",
  "order": 702,
  "prompt": "Use <Avatar src name size /> for people. name is required in practice: it is the alt text and the source of the initials and tint shown when src is missing or fails. status adds a presence dot that scales with size; pulse makes the online dot breathe.",
  "thumb": { "demo": true },
  "dependencies": [],
  "registryDependencies": [],
  "files": [
    {
      "source": "avatar.tsx",
      "target": "components/pixikit/avatar.tsx"
    }
  ],
  "component": "Avatar",
  "props": [
    {
      "name": "src",
      "type": "string",
      "description": "The picture's address.",
      "optional": true,
      "control": {
        "type": "text"
      }
    },
    {
      "name": "name",
      "type": "string",
      "description": "The person's name: the picture's alt text, and the initials shown when there is no picture.",
      "default": "",
      "optional": true,
      "control": {
        "type": "text"
      }
    },
    {
      "name": "size",
      "type": "number",
      "description": "The width and height in px.",
      "default": 40,
      "optional": true,
      "control": {
        "type": "slider",
        "min": 16,
        "max": 128,
        "step": 2,
        "unit": "px"
      }
    },
    {
      "name": "shape",
      "type": "'circle' | 'rounded'",
      "description": "`circle` or a `rounded` square.",
      "default": "circle",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "circle",
          "rounded"
        ]
      }
    },
    {
      "name": "status",
      "type": "'none' | 'online' | 'away' | 'busy' | 'offline'",
      "description": "A small dot for presence.",
      "default": "none",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "none",
          "online",
          "away",
          "busy",
          "offline"
        ]
      }
    },
    {
      "name": "statusPosition",
      "type": "'top' | 'bottom'",
      "description": "Which corner the dot sits in.",
      "default": "bottom",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "top",
          "bottom"
        ]
      }
    },
    {
      "name": "pulse",
      "type": "boolean",
      "description": "Makes the online dot breathe.",
      "default": false,
      "optional": true,
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "control": null
    }
  ]
} satisfies ItemMeta;
