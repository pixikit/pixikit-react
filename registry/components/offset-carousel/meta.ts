import type { ItemMeta } from '../../types';

export default {
  name: "offset-carousel",
  title: "Offset Carousel",
  description: "A draggable row of tall photos whose pictures slide against their frames as they cross the view, with wheel, drag, drift and a progress bar.",
  kind: "component",
  category: "media",
  categories: [
    "media",
  ],
  access: "free",
  order: 860,
  thumb: {
    props: {
      images: [
        {
          src: "/media/photos/bust.webp",
          alt: "Marble bust of a woman against black",
        },
        {
          src: "/media/photos/market.webp",
          alt: "Aerial view of a busy colourful market",
        },
        {
          src: "/media/photos/peony.webp",
          alt: "Pink peony on a dark background",
        },
        {
          src: "/media/photos/persimmon.webp",
          alt: "A ripe persimmon on white",
        },
        {
          src: "/media/photos/pond.webp",
          alt: "Koi among lily pads in a pond",
        },
        {
          src: "/media/photos/portrait-marble.webp",
          alt: "Man in a white sweater, marble-toned portrait",
        },
        {
          src: "/media/photos/portrait.webp",
          alt: "Smiling man in a white sweater",
        },
        {
          src: "/media/photos/temple-winter.webp",
          alt: "Wooden pavilion beside a snowy pond",
        },
        {
          src: "/media/photos/temple.webp",
          alt: "Wooden pavilion among autumn maples",
        },
        {
          src: "/media/photos/tram.webp",
          alt: "Yellow tram on a sunset cobbled street",
        },
      ],
      imageWidth: 150,
      imageHeight: 200,
      gap: 14,
      borderRadius: 10,
      autoplaySpeed: 60,
    },
    script: [
      {
        type: "move",
        from: [
          75,
          50,
        ],
        to: [
          25,
          50,
        ],
        ms: 900,
      },
      {
        type: "wait",
        ms: 500,
      },
    ],
  },
  prompt: "Use <OffsetCarousel images={[{ src, alt }]} /> for a photo row; it fills its container width and is imageHeight plus 120px tall. Drag, wheel or the arrow keys move it; loop wraps it, autoplaySpeed drifts it and pauseOnHover stops the drift. imageWidth, imageHeight, gap and borderRadius shape the frames; parallaxIntensity and uvScale set how far each picture slides in its frame; lerp, wheelSensitivity and dragSensitivity tune the motion; showProgress adds a bar. ref gives scrollToIndex and reset.",
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      source: "offset-carousel.tsx",
      target: "components/pixikit/offset-carousel.tsx",
    },
  ],
  component: "OffsetCarousel",
  props: [
    {
      name: "images",
      type: "OffsetCarouselImage[]",
      optional: true,
      description: "Image URLs or { src, alt }. They repeat until the row has at least eight slots.",
      defaultCode: "DEFAULT_IMAGES",
      control: {
        type: "file",
      },
    },
    {
      name: "imageWidth",
      type: "number",
      optional: true,
      description: "Width of each image in pixels.",
      default: 360,
      control: {
        type: "slider",
        min: 200,
        max: 600,
        step: 1,
        unit: "px",
      },
    },
    {
      name: "imageHeight",
      type: "number",
      optional: true,
      description: "Height of each image in pixels.",
      default: 480,
      control: {
        type: "slider",
        min: 200,
        max: 700,
        step: 1,
        unit: "px",
      },
    },
    {
      name: "gap",
      type: "number",
      optional: true,
      description: "Space between images in pixels.",
      default: 32,
      control: {
        type: "slider",
        min: 0,
        max: 120,
        step: 1,
        unit: "px",
      },
    },
    {
      name: "parallaxIntensity",
      type: "number",
      optional: true,
      description: "How far the picture inside each frame slides against the frame as it moves across the view, from 0 to 1.",
      default: 0.4,
      control: {
        type: "slider",
        min: 0,
        max: 1,
        step: 0.01,
      },
    },
    {
      name: "uvScale",
      type: "number",
      optional: true,
      description: "Share of each picture that shows in its frame; lower values leave more room to slide.",
      default: 0.85,
      control: {
        type: "slider",
        min: 0.6,
        max: 1,
        step: 0.01,
      },
    },
    {
      name: "lerp",
      type: "number",
      optional: true,
      description: "Smoothing factor for the scroll lerp (0-1)",
      default: 0.08,
      control: {
        type: "slider",
        min: 0.01,
        max: 0.3,
        step: 0.01,
      },
    },
    {
      name: "wheelSensitivity",
      type: "number",
      optional: true,
      description: "Multiplier on wheel deltas",
      default: 1,
      control: {
        type: "slider",
        min: 0.1,
        max: 3,
        step: 0.1,
      },
    },
    {
      name: "dragSensitivity",
      type: "number",
      optional: true,
      description: "Multiplier on pointer-drag deltas",
      default: 1.4,
      control: {
        type: "slider",
        min: 0.1,
        max: 4,
        step: 0.1,
      },
    },
    {
      name: "loop",
      type: "boolean",
      optional: true,
      description: "Wrap the row so it scrolls forever in both directions.",
      default: true,
      control: {
        type: "switch",
      },
    },
    {
      name: "borderRadius",
      type: "number",
      optional: true,
      description: "Corner rounding in pixels.",
      default: 16,
      control: {
        type: "slider",
        min: 0,
        max: 64,
        step: 1,
        unit: "px",
      },
    },
    {
      name: "autoplaySpeed",
      type: "number",
      optional: true,
      description: "Drift in pixels per second; 0 turns it off.",
      default: 40,
      control: {
        type: "slider",
        min: 0,
        max: 300,
        step: 5,
        unit: "px/s",
      },
    },
    {
      name: "pauseOnHover",
      type: "boolean",
      optional: true,
      description: "Pause autoplay while the cursor is over the carousel",
      default: true,
      control: {
        type: "switch",
      },
    },
    {
      name: "showProgress",
      type: "boolean",
      optional: true,
      description: "Show a progress bar under the row.",
      default: true,
      control: {
        type: "switch",
      },
    },
    {
      name: "className",
      type: "string",
      optional: true,
      control: null,
    },
    {
      name: "ref",
      type: "Ref<OffsetCarouselHandle>",
      optional: true,
      description: "Imperative API: { scrollToIndex(i), reset() }",
      control: null,
    },
  ],
} satisfies ItemMeta;
