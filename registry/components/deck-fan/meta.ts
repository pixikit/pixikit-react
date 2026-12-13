import type { ItemMeta } from '../../types';

export default {
  name: "deck-fan",
  title: "Deck Fan",
  description: "A fan of photo cards hung from an invisible circle: hover or focus lifts one card along its own axis and pushes its neighbours aside on a spring.",
  kind: "component",
  category: "media",
  categories: [
    "media"
  ],
  access: "free",
  order: 865,
  prompt: "Use <DeckFan cards={[{ src, alt }]} /> for a hand of photos or product cards; it fills its container width and is 360px tall unless sized by className, and fit scales the fan to it. arc and radius shape the fan, cardWidth, cardHeight, cardRadius, cardColor, cardPadding, borderColor and shadow style each card. lift, push, pushReach and restOpacity set the hover reaction, stiffness, damping, mass and stagger the spring and the opening. Tab moves between cards and lifts the focused one; interactive false keeps the fan still.",
  thumb: {
    props: {
      cards: [
        {
          src: "/media/photos/temple.webp",
          alt: "Wooden pavilion among autumn maples"
        },
        {
          src: "/media/photos/tram.webp",
          alt: "Yellow tram on a sunset cobbled street"
        },
        {
          src: "/media/photos/pond.webp",
          alt: "Koi among lily pads in a pond"
        },
        {
          src: "/media/photos/peony.webp",
          alt: "Pink peony on a dark background"
        },
        {
          src: "/media/photos/persimmon.webp",
          alt: "A ripe persimmon on white"
        },
        {
          src: "/media/photos/market.webp",
          alt: "Aerial view of a busy colourful market"
        },
        {
          src: "/media/photos/temple-winter.webp",
          alt: "Wooden pavilion beside a snowy pond"
        }
      ],
      className: "h-80"
    },
    script: [
      {
        type: "move",
        from: [
          20,
          60
        ],
        to: [
          50,
          45
        ],
        ms: 700
      },
      {
        type: "wait",
        ms: 300
      },
      {
        type: "move",
        from: [
          50,
          45
        ],
        to: [
          80,
          55
        ],
        ms: 800
      }
    ]
  },
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      source: "deck-fan.tsx",
      target: "components/pixikit/deck-fan.tsx"
    }
  ],
  component: "DeckFan",
  props: [
    {
      name: "cards",
      type: "DeckFanCard[]",
      optional: true,
      description: "Images laid out along the arc, left to right. Each entry takes src, alt and an optional id.",
      defaultCode: "DEFAULT_CARDS",
      control: null
    },
    {
      name: "cardWidth",
      type: "number",
      optional: true,
      description: "Width of a single card in pixels.",
      default: 168,
      control: {
        type: "slider",
        min: 80,
        max: 320,
        step: 1,
        unit: "px"
      }
    },
    {
      name: "cardHeight",
      type: "number",
      optional: true,
      description: "Height of a single card in pixels.",
      default: 252,
      control: {
        type: "slider",
        min: 100,
        max: 460,
        step: 1,
        unit: "px"
      }
    },
    {
      name: "cardRadius",
      type: "number",
      optional: true,
      description: "Corner radius of a card in pixels.",
      default: 12,
      control: {
        type: "slider",
        min: 0,
        max: 48,
        step: 1,
        unit: "px"
      }
    },
    {
      name: "radius",
      type: "number",
      optional: true,
      description: "Radius of the invisible circle the cards hang from. Larger values flatten the fan.",
      default: 440,
      control: {
        type: "slider",
        min: 200,
        max: 900,
        step: 1,
        unit: "px"
      }
    },
    {
      name: "arc",
      type: "number",
      optional: true,
      description: "Total angle the fan covers, in degrees.",
      default: 88,
      control: {
        type: "slider",
        min: 20,
        max: 200,
        step: 1,
        unit: "°"
      }
    },
    {
      name: "cardColor",
      type: "string",
      optional: true,
      description: "Frame colour behind each image.",
      default: "#ffffff",
      control: {
        type: "color"
      }
    },
    {
      name: "cardPadding",
      type: "number",
      optional: true,
      description: "Padding between the frame edge and the image, in pixels.",
      default: 0,
      control: {
        type: "slider",
        min: 0,
        max: 24,
        step: 1,
        unit: "px"
      }
    },
    {
      name: "borderColor",
      type: "string",
      optional: true,
      description: "Hairline border drawn around each card.",
      default: "transparent",
      control: {
        type: "color"
      }
    },
    {
      name: "shadow",
      type: "number",
      optional: true,
      description: "Drop shadow strength. Set to 0 to remove it.",
      default: 0.28,
      control: {
        type: "slider",
        min: 0,
        max: 1,
        step: 0.01
      }
    },
    {
      name: "lift",
      type: "number",
      optional: true,
      description: "How far a hovered card slides outward along its own axis, in pixels.",
      default: 26,
      control: {
        type: "slider",
        min: 0,
        max: 80,
        step: 1,
        unit: "px"
      }
    },
    {
      name: "push",
      type: "number",
      optional: true,
      description: "Degrees the nearest neighbour is pushed aside on hover.",
      default: 3.6,
      control: {
        type: "slider",
        min: 0,
        max: 12,
        step: 0.1,
        unit: "°"
      }
    },
    {
      name: "pushReach",
      type: "number",
      optional: true,
      description: "How many neighbours on each side react to a hover.",
      default: 3,
      control: {
        type: "slider",
        min: 0,
        max: 6,
        step: 1
      }
    },
    {
      name: "restOpacity",
      type: "number",
      optional: true,
      description: "Opacity applied to the cards that are not hovered.",
      default: 1,
      control: {
        type: "slider",
        min: 0.2,
        max: 1,
        step: 0.01
      }
    },
    {
      name: "stiffness",
      type: "number",
      optional: true,
      description: "Spring stiffness of the fan and hover motion.",
      default: 150,
      control: {
        type: "slider",
        min: 40,
        max: 400,
        step: 1
      }
    },
    {
      name: "damping",
      type: "number",
      optional: true,
      description: "Spring damping of the fan and hover motion.",
      default: 16,
      control: {
        type: "slider",
        min: 4,
        max: 60,
        step: 1
      }
    },
    {
      name: "mass",
      type: "number",
      optional: true,
      description: "Spring mass of the fan and hover motion.",
      default: 1,
      control: {
        type: "slider",
        min: 0.2,
        max: 4,
        step: 0.1
      }
    },
    {
      name: "stagger",
      type: "number",
      optional: true,
      description: "Delay between one card and the next when the fan opens, in seconds.",
      default: 0.06,
      control: {
        type: "slider",
        min: 0,
        max: 0.3,
        step: 0.01,
        unit: "s"
      }
    },
    {
      name: "fit",
      type: "boolean",
      optional: true,
      description: "Scales the whole fan down to fit its container.",
      default: true,
      control: {
        type: "switch"
      }
    },
    {
      name: "maxScale",
      type: "number",
      optional: true,
      description: "Largest scale the fit may apply.",
      default: 1,
      control: {
        type: "slider",
        min: 0.3,
        max: 2,
        step: 0.05
      }
    },
    {
      name: "interactive",
      type: "boolean",
      optional: true,
      description: "Enable pointer and keyboard interaction.",
      default: true,
      control: {
        type: "switch"
      }
    },
    {
      name: "className",
      type: "string",
      optional: true,
      control: null
    },
    {
      name: "style",
      type: "CSSProperties",
      optional: true,
      control: null
    }
  ]
} satisfies ItemMeta;
