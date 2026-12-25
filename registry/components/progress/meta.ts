import type { ItemMeta } from '../../types';

export default {
  "name": "progress",
  "title": "Progress",
  "description": "A progress bar that counts with its fill, slides when the value is unknown and can name its stages.",
  "kind": "component",
  "category": "feedback",
  "categories": [
    "feedback"
  ],
  "access": "free",
  "order": 705,
  "prompt": "Use <Progress value label showValue /> for known progress and omit value for an indeterminate bar. valueText replaces the percent with your own text (and is the spoken value). max defaults to 100. Pass stages as an array of names to label the steps under the bar; the ones the value has reached are emphasised. tone colours the fill (color takes any CSS colour instead) and duration sets how long it takes to move.",
  "thumb": { "demo": true },
  "dependencies": [],
  "registryDependencies": [],
  "files": [
    {
      "source": "progress.tsx",
      "target": "components/pixikit/progress.tsx"
    }
  ],
  "component": "Progress",
  "props": [
    {
      "name": "value",
      "type": "number",
      "description": "How far along it is; leave it out for a bar that keeps sliding.",
      "optional": true,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 100,
        "step": 1
      }
    },
    {
      "name": "max",
      "type": "number",
      "description": "The value that means done.",
      "default": 100,
      "optional": true,
      "control": {
        "type": "slider",
        "min": 1,
        "max": 200,
        "step": 1
      }
    },
    {
      "name": "label",
      "type": "string",
      "description": "Names the bar, shown above it.",
      "optional": true,
      "control": {
        "type": "text"
      }
    },
    {
      "name": "showValue",
      "type": "boolean",
      "description": "Shows the percent, counting along with the bar.",
      "default": false,
      "optional": true,
      "control": {
        "type": "switch"
      }
    },
    {
      "name": "valueText",
      "type": "string",
      "description": "Text shown in place of the percent, and read as the value by screen readers, such as \"3 of 5 steps\".",
      "optional": true,
      "control": {
        "type": "text"
      }
    },
    {
      "name": "size",
      "type": "'sm' | 'md' | 'lg'",
      "description": "How thick the bar is.",
      "default": "md",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "sm",
          "md",
          "lg"
        ]
      }
    },
    {
      "name": "tone",
      "type": "'neutral' | 'success' | 'info' | 'warning' | 'danger'",
      "description": "The colour of the fill.",
      "default": "neutral",
      "optional": true,
      "control": {
        "type": "select",
        "options": [
          "neutral",
          "success",
          "info",
          "warning",
          "danger"
        ]
      }
    },
    {
      "name": "color",
      "type": "string",
      "description": "Any CSS colour for the fill; it replaces the tone's colour.",
      "optional": true,
      "control": {
        "type": "color"
      }
    },
    {
      "name": "stages",
      "type": "string[]",
      "description": "Names of the steps, shown under the bar; the ones reached stand out.",
      "optional": true,
      "control": {
        "type": "list"
      }
    },
    {
      "name": "duration",
      "type": "number",
      "description": "Milliseconds the fill takes to move to a new value.",
      "default": 500,
      "optional": true,
      "control": {
        "type": "slider",
        "min": 0,
        "max": 2000,
        "step": 50,
        "unit": "ms"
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
