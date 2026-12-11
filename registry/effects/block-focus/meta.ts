import type { ItemMeta } from '../../types';

export default {
  name: "block-focus",
  title: "Block Focus",
  description: "A photo drawn as square blocks that sharpen, or break up, in a soft area that trails the pointer, with an idle cursor that wanders over it on its own.",
  kind: "effect",
  category: "image",
  categories: [
    "image"
  ],
  access: "free",
  order: 403,
  thumb: {
    props: {
      image: "/media/photos/portrait.webp",
      alt: "A man in a cream sweater against a light grey wall",
      className: "h-80 w-full"
    },
    script: [
      {
        type: "move",
        from: [
          20,
          30
        ],
        to: [
          75,
          65
        ],
        ms: 1100
      },
      {
        type: "wait",
        ms: 500
      }
    ]
  },
  prompt: "Give <BlockFocus image=\"...\" alt=\"...\" className=\"h-[28rem] w-full rounded-xl\" /> a photo (served with CORS headers when it is on another origin); it is cropped to fill the box. mode \"reveal\" starts as blocks of pixelSize pixels and turns sharp around the pointer, \"pixelate\" starts sharp and breaks into blocks there. cursorRadius is the size of the area in pixels, falloff how softly the block size grows from its centre to its edge (0 is a hard edge) and smoothing how quickly the area catches the pointer (lower trails further). With autoDemo an invisible cursor wanders over the photo at autoSpeed until the pointer arrives, and resumes autoResumeDelay milliseconds after it leaves. Touch drags work; reduced motion turns the wandering off and holds a still frame.",
  dependencies: [],
  registryDependencies: [
    "shader-canvas"
  ],
  files: [
    {
      source: "block-focus.tsx",
      target: "components/effects/block-focus.tsx"
    }
  ],
  component: "BlockFocus",
  props: [
    {
      name: "image",
      type: "string",
      optional: true,
      default: "",
      description: "The photo to draw; it must be served with CORS headers when it is on another origin.",
      control: {
        type: "file"
      }
    },
    {
      name: "alt",
      type: "string",
      optional: true,
      default: "",
      description: "Describes the photo for screen readers.",
      control: {
        type: "text"
      }
    },
    {
      name: "pixelSize",
      type: "number",
      optional: true,
      default: 20,
      description: "Size in pixels of the largest blocks.",
      control: {
        type: "slider",
        min: 5,
        max: 50,
        step: 1,
        unit: "px"
      }
    },
    {
      name: "cursorRadius",
      type: "number",
      optional: true,
      default: 200,
      description: "Radius in pixels of the area around the pointer that is affected.",
      control: {
        type: "slider",
        min: 50,
        max: 400,
        step: 1,
        unit: "px"
      }
    },
    {
      name: "falloff",
      type: "number",
      optional: true,
      default: 0.5,
      description: "How softly the block size grows from the centre to the edge of the area; 0 is a hard edge.",
      control: {
        type: "slider",
        min: 0,
        max: 1,
        step: 0.01
      }
    },
    {
      name: "mode",
      type: "'reveal' | 'pixelate'",
      optional: true,
      default: "reveal",
      description: "\"reveal\" starts blocky and turns sharp under the pointer; \"pixelate\" starts sharp and turns blocky.",
      control: {
        type: "select",
        options: [
          "reveal",
          "pixelate"
        ]
      }
    },
    {
      name: "smoothing",
      type: "number",
      optional: true,
      default: 0.15,
      description: "How quickly the area catches the pointer; lower trails further behind.",
      control: {
        type: "slider",
        min: 0.05,
        max: 0.5,
        step: 0.01
      }
    },
    {
      name: "autoDemo",
      type: "boolean",
      optional: true,
      default: true,
      description: "Moves an invisible cursor over the photo while nobody is pointing at it.",
      control: {
        type: "switch"
      }
    },
    {
      name: "autoSpeed",
      type: "number",
      optional: true,
      default: 0.5,
      description: "Speed of the invisible cursor.",
      control: {
        type: "slider",
        min: 0.1,
        max: 1.5,
        step: 0.05
      }
    },
    {
      name: "autoResumeDelay",
      type: "number",
      optional: true,
      default: 1500,
      description: "Milliseconds after the pointer leaves before the invisible cursor resumes.",
      control: {
        type: "slider",
        min: 500,
        max: 3000,
        step: 100,
        unit: "ms"
      }
    },
    {
      name: "style",
      type: "CSSProperties",
      optional: true,
      description: "Inline styles for the container.",
      control: null
    },
    {
      name: "className",
      type: "string",
      optional: true,
      description: "Extra class names for the container.",
      control: null
    }
  ]
} satisfies ItemMeta;
