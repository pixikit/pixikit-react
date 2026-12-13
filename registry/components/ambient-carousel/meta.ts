import type { ItemMeta } from '../../types';

export default {
  name: "ambient-carousel",
  title: "Ambient Carousel",
  description: "A coverflow-style 3D carousel of cards that tilt and shrink away from the middle, with a soft glow behind it that takes its color from the card in front.",
  kind: "component",
  category: "media",
  categories: [
    "media",
  ],
  access: "free",
  order: 859,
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
      className: "!h-72",
    },
    script: [
      {
        type: "move",
        from: [
          70,
          55,
        ],
        to: [
          30,
          55,
        ],
        ms: 900,
      },
      {
        type: "wait",
        ms: 700,
      },
    ],
  },
  prompt: "Use <AmbientCarousel images={[{ src, alt }]} /> for a photo carousel; it fills its container width and is 600px tall unless className sets a height. Drag, wheel, click a side card or use the arrow keys to move. maxRotationDegrees, maxDepthPx, minScale, cardGap and cardAspectRatio shape the cards; frictionFactor, wheelSensitivity and dragSensitivity tune the motion; backgroundBlur, gradientSize and gradientIntensity style the tinted glow. initialIndex picks the first card, onCardChange reports the middle card.",
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      source: "ambient-carousel.tsx",
      target: "components/pixikit/ambient-carousel.tsx",
    },
  ],
  component: "AmbientCarousel",
  props: [
    {
      name: "images",
      type: "AmbientCarouselImage[]",
      optional: true,
      description: "Image URLs or { src, alt }.",
      defaultCode: "DEFAULT_IMAGES",
      control: {
        type: "file",
      },
    },
    {
      name: "className",
      type: "string",
      optional: true,
      control: null,
    },
    {
      name: "maxRotationDegrees",
      type: "number",
      optional: true,
      description: "Tilt in degrees the cards beside the middle reach.",
      default: 28,
      control: {
        type: "slider",
        min: 10,
        max: 60,
        step: 1,
        unit: "°",
      },
    },
    {
      name: "maxDepthPx",
      type: "number",
      optional: true,
      description: "How far back, in pixels, the outer cards sit.",
      default: 200,
      control: {
        type: "slider",
        min: 50,
        max: 300,
        step: 5,
        unit: "px",
      },
    },
    {
      name: "minScale",
      type: "number",
      optional: true,
      description: "Scale the outer cards shrink to.",
      default: 0.85,
      control: {
        type: "slider",
        min: 0.7,
        max: 1,
        step: 0.01,
      },
    },
    {
      name: "cardGap",
      type: "number",
      optional: true,
      description: "Space between cards in pixels.",
      default: 15,
      control: {
        type: "slider",
        min: 0,
        max: 100,
        step: 1,
        unit: "px",
      },
    },
    {
      name: "frictionFactor",
      type: "number",
      optional: true,
      description: "Share of speed kept each frame after a flick, from 0.5 to 0.99.",
      default: 0.95,
      control: {
        type: "slider",
        min: 0.5,
        max: 0.99,
        step: 0.01,
      },
    },
    {
      name: "wheelSensitivity",
      type: "number",
      optional: true,
      description: "Mouse wheel sensitivity multiplier. Higher values make wheel scrolling more responsive.",
      default: 0.8,
      control: {
        type: "slider",
        min: 0.1,
        max: 2,
        step: 0.1,
      },
    },
    {
      name: "dragSensitivity",
      type: "number",
      optional: true,
      description: "Drag sensitivity multiplier. Higher values make dragging more responsive.",
      default: 1,
      control: {
        type: "slider",
        min: 0.5,
        max: 2,
        step: 0.1,
      },
    },
    {
      name: "backgroundBlur",
      type: "number",
      optional: true,
      description: "Blur in pixels of the tinted background.",
      default: 24,
      control: {
        type: "slider",
        min: 0,
        max: 60,
        step: 1,
        unit: "px",
      },
    },
    {
      name: "gradientSize",
      type: "number",
      optional: true,
      description: "Size of the tinted glow, as a share of the carousel.",
      default: 1,
      control: {
        type: "slider",
        min: 0.3,
        max: 1,
        step: 0.01,
      },
    },
    {
      name: "gradientIntensity",
      type: "number",
      optional: true,
      description: "Strength of the tinted glow.",
      default: 0.25,
      control: {
        type: "slider",
        min: 0.2,
        max: 1,
        step: 0.01,
      },
    },
    {
      name: "enableKeyboard",
      type: "boolean",
      optional: true,
      description: "Enable keyboard arrow keys navigation. When enabled, users can navigate the carousel using the left and right arrow keys.",
      default: true,
      control: {
        type: "switch",
      },
    },
    {
      name: "onCardChange",
      type: "(index: number) => void",
      optional: true,
      description: "Called with the index of the middle card when it changes.",
      control: null,
    },
    {
      name: "cardAspectRatio",
      type: "number",
      optional: true,
      description: "Card width divided by height.",
      default: 1,
      control: {
        type: "slider",
        min: 0.5,
        max: 2,
        step: 0.05,
      },
    },
    {
      name: "initialIndex",
      type: "number",
      optional: true,
      description: "Index of the card in the middle at the start.",
      default: 0,
      control: {
        type: "slider",
        min: 0,
        max: 7,
        step: 1,
      },
    },
  ],
} satisfies ItemMeta;
