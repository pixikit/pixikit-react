import type { ItemMeta } from '../../types';

export default {
  name: "word-peek",
  title: "Word Peek",
  description: "Turns chosen words in a sentence into triggers that pop a tilting picture card beside them on hover, keyboard focus or tap.",
  kind: "effect",
  category: "image",
  categories: [
    "image"
  ],
  access: "free",
  order: 401,
  thumb: {
    "props": {
      "content": "A tram ride in Lisbon, a garden in Kyoto.",
      "targets": [
        {
          "text": "Lisbon",
          "image": "/media/photos/tram.webp",
          "alt": "A yellow tram on a hillside street"
        },
        {
          "text": "Kyoto",
          "image": "/media/photos/temple.webp",
          "alt": "A garden pavilion in autumn"
        }
      ],
      "className": "py-24 text-center text-2xl",
      "targetClassName": "underline decoration-2 underline-offset-4"
    },
    "script": [
      {
        "type": "move",
        "from": [
          10,
          50
        ],
        "to": [
          44,
          50
        ],
        "ms": 900
      },
      {
        "type": "wait",
        "ms": 500
      },
      {
        "type": "move",
        "from": [
          44,
          50
        ],
        "to": [
          80,
          50
        ],
        "ms": 900
      },
      {
        "type": "wait",
        "ms": 600
      }
    ]
  },
  prompt: "Give <WordPeek content=\"...\" targets={[{ text, image, alt?, linkUrl? }]} />. content is the sentence as plain text; each target's text is matched inside it (every occurrence, case sensitive) and shown in the accent colour. Hovering, focusing or tapping a target opens its picture (imageWidth by imageHeight, imageBorderRadius, showImageShadow) on the side given by imagePosition; it tilts up to maxRotation degrees and slides up to maxOffset pixels with the pointer, and moving to another target swaps the picture in place. enterSpeed and exitSpeed set the fade, targetPadding widens each word's hover area. A target with a linkUrl is a link that opens in a new tab; onTargetClick(target, index) replaces that and also makes every target a keyboard button. Targets with neither are hover only. On touch the first tap shows the picture and a second tap follows the link. Reduced motion skips the tilt and the scale.",
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      "source": "word-peek.tsx",
      "target": "components/effects/word-peek.tsx"
    },
    {
      "source": "word-peek-logic.ts",
      "target": "components/effects/word-peek-logic.ts"
    }
  ],
  component: "WordPeek",
  props: [
    {
      "name": "content",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "The text. Every occurrence of a target's `text` inside it becomes a hoverable word.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "targets",
      "type": "HoverTarget[]",
      "optional": true,
      "default": [],
      "description": "The words that open a preview: each has `text`, `image`, an optional `alt` and an optional `linkUrl`.",
      "control": null
    },
    {
      "name": "onTargetClick",
      "type": "(target: HoverTarget, index: number) => void",
      "optional": true,
      "description": "Called when a target is clicked or activated from the keyboard. Without it, a target with a linkUrl opens it in a new tab.",
      "control": null
    },
    {
      "name": "imagePosition",
      "type": "'above' | 'below' | 'left' | 'right'",
      "optional": true,
      "default": "above",
      "description": "Which side of the word the preview opens on.",
      "control": {
        "type": "select",
        "options": [
          "above",
          "below",
          "left",
          "right"
        ]
      }
    },
    {
      "name": "enterSpeed",
      "type": "number",
      "optional": true,
      "default": 0.2,
      "description": "Seconds the preview takes to appear.",
      "control": {
        "type": "slider",
        "min": 0.05,
        "max": 0.8,
        "step": 0.05,
        "unit": "s"
      }
    },
    {
      "name": "exitSpeed",
      "type": "number",
      "optional": true,
      "default": 0.15,
      "description": "Seconds the preview takes to disappear.",
      "control": {
        "type": "slider",
        "min": 0.05,
        "max": 0.8,
        "step": 0.05,
        "unit": "s"
      }
    },
    {
      "name": "maxRotation",
      "type": "number",
      "optional": true,
      "default": 12,
      "description": "The most the preview tilts, in degrees, following the pointer across the word.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 30,
        "step": 1,
        "unit": "°"
      }
    },
    {
      "name": "maxOffset",
      "type": "number",
      "optional": true,
      "default": 15,
      "description": "The most the preview slides toward the pointer, in pixels.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 40,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "imageWidth",
      "type": "number",
      "optional": true,
      "default": 200,
      "description": "Width of the preview, in pixels.",
      "control": {
        "type": "slider",
        "min": 100,
        "max": 400,
        "step": 10,
        "unit": "px"
      }
    },
    {
      "name": "imageHeight",
      "type": "number",
      "optional": true,
      "default": 200,
      "description": "Height of the preview, in pixels.",
      "control": {
        "type": "slider",
        "min": 100,
        "max": 400,
        "step": 10,
        "unit": "px"
      }
    },
    {
      "name": "className",
      "type": "string",
      "optional": true,
      "default": "",
      "control": null
    },
    {
      "name": "targetClassName",
      "type": "string",
      "optional": true,
      "default": "",
      "description": "Extra classes for every target word.",
      "control": {
        "type": "text"
      }
    },
    {
      "name": "targetPadding",
      "type": "number",
      "optional": true,
      "default": 4,
      "description": "Extra hover area around each word, in pixels.",
      "control": {
        "type": "slider",
        "min": 0,
        "max": 20,
        "step": 1,
        "unit": "px"
      }
    },
    {
      "name": "imageBorderRadius",
      "type": "string",
      "optional": true,
      "default": "0.75rem",
      "description": "Corner radius of the preview, any CSS length.",
      "control": {
        "type": "select",
        "options": [
          "0px",
          "0.375rem",
          "0.75rem",
          "1.5rem",
          "9999px"
        ],
        "labels": {
          "0px": "None",
          "0.375rem": "Small",
          "0.75rem": "Medium",
          "1.5rem": "Large",
          "9999px": "Full"
        }
      }
    },
    {
      "name": "showImageShadow",
      "type": "boolean",
      "optional": true,
      "default": true,
      "description": "Casts a shadow under the preview.",
      "control": {
        "type": "switch"
      }
    }
  ],
} satisfies ItemMeta;
