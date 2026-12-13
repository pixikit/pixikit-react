import type { ItemMeta } from '../../types';

export default {
  name: "glide-grid",
  title: "Glide Grid",
  description: "A large grid of images you drag around with momentum, a soft resistance at the edges and a wheel that glides it, with tiles that pop in from the middle.",
  kind: "component",
  category: "media",
  categories: [
    "media",
  ],
  access: "free",
  order: 857,
  thumb: {
    demo: true,
    script: [
      {
        type: "move",
        from: [
          70,
          60,
        ],
        to: [
          30,
          35,
        ],
        ms: 900,
      },
      {
        type: "wait",
        ms: 500,
      },
    ],
  },
  prompt: "Use <GlideGrid items={[{ src, alt }]} /> inside a positioned parent with a height; the grid fills it and is dragged or wheeled. columns and count set the grid size, scale and gap its look, edgeResistance and boundsPadding how far it can be pulled past its edges, wheelSmoothing and introDuration the motion. enableDrag and enableWheel switch the inputs, onItemClick reports a clicked tile, containerMode picks absolute or fixed.",
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      source: "glide-grid.tsx",
      target: "components/pixikit/glide-grid.tsx",
    },
  ],
  component: "GlideGrid",
  props: [
    {
      name: "items",
      type: "GlideGridItem[]",
      optional: true,
      description: "The images; they repeat until count is filled.",
      defaultCode: "DEFAULT_ITEMS",
      control: {
        type: "file",
      },
    },
    {
      name: "count",
      type: "number",
      optional: true,
      description: "How many tiles the grid holds; the items repeat to fill it.",
      default: 60,
      control: {
        type: "slider",
        min: 10,
        max: 100,
        step: 1,
      },
    },
    {
      name: "columns",
      type: "number",
      optional: true,
      description: "Tiles per row.",
      default: 10,
      control: {
        type: "slider",
        min: 3,
        max: 15,
        step: 1,
      },
    },
    {
      name: "enableDrag",
      type: "boolean",
      optional: true,
      description: "Drag the grid around with momentum.",
      default: true,
      control: {
        type: "switch",
      },
    },
    {
      name: "enableWheel",
      type: "boolean",
      optional: true,
      description: "Move the grid with the mouse wheel or trackpad.",
      default: false,
      control: {
        type: "switch",
      },
    },
    {
      name: "edgeResistance",
      type: "number",
      optional: true,
      description: "Resistance when dragging past the edge, from 0 to 1; higher resists more.",
      default: 0.9,
      control: {
        type: "slider",
        min: 0,
        max: 1,
        step: 0.01,
      },
    },
    {
      name: "introDuration",
      type: "number",
      optional: true,
      description: "Seconds the tiles take to appear.",
      default: 0.5,
      control: {
        type: "slider",
        min: 0.3,
        max: 3,
        step: 0.1,
        unit: "s",
      },
    },
    {
      name: "onItemClick",
      type: "(item: GlideGridItem, index: number) => void",
      optional: true,
      description: "Called when a tile is clicked.",
      control: null,
    },
    {
      name: "className",
      type: "string",
      optional: true,
      control: null,
    },
    {
      name: "gridClassName",
      type: "string",
      optional: true,
      description: "Class for the grid element.",
      control: {
        type: "text",
      },
    },
    {
      name: "itemClassName",
      type: "string",
      optional: true,
      description: "Class for every tile.",
      control: {
        type: "text",
      },
    },
    {
      name: "boundsPadding",
      type: "{ x: number; y: number }",
      optional: true,
      description: "Pixels the grid may be dragged past its edges before it stops.",
      defaultCode: "DEFAULT_BOUNDS",
      control: null,
    },
    {
      name: "containerMode",
      type: "'fixed' | 'absolute'",
      optional: true,
      description: "'absolute' fills the nearest positioned parent; 'fixed' fills the window.",
      default: "absolute",
      control: {
        type: "select",
        options: [
          "absolute",
          "fixed",
        ],
      },
    },
    {
      name: "scale",
      type: "number",
      optional: true,
      description: "Scale of the whole grid.",
      default: 0.6,
      control: {
        type: "slider",
        min: 0.3,
        max: 2,
        step: 0.05,
      },
    },
    {
      name: "gap",
      type: "number",
      optional: true,
      description: "Space between tiles, in viewport width percent.",
      default: 6,
      control: {
        type: "slider",
        min: 1,
        max: 15,
        step: 0.5,
        unit: "vw",
      },
    },
    {
      name: "wheelSmoothing",
      type: "number",
      optional: true,
      description: "Seconds the wheel movement takes to settle; higher is slower and smoother.",
      default: 1,
      control: {
        type: "slider",
        min: 0.1,
        max: 1,
        step: 0.01,
        unit: "s",
      },
    },
  ],
} satisfies ItemMeta;
