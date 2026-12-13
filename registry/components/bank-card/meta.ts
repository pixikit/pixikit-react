import type { ItemMeta } from '../../types';

export default {
  name: "bank-card",
  title: "Bank Card",
  description: "A bank card that tilts in 3D toward the pointer with a moving shine and floating print, flips to its back on click, and can hide its details behind a button.",
  kind: "component",
  category: "media",
  categories: [
    "media"
  ],
  access: "free",
  order: 866,
  prompt: "Use <BankCard cardNumber=\"4242 4242 4242 4242\" cardholderName=\"JANE SAMPLE\" expirationDate=\"12/30\" cvv=\"123\" /> for a payment or wallet visual; it only draws the values you pass and never reads or sends card data, so use sample numbers. background is any CSS background and textColor the print colour, cardLogo and chipImage add images. scale sizes it (320 by 202 px at 1), rotationIntensity, parallaxIntensity and scaleOnHover shape the hover, showShine, showShadow and hasTextShadow the lighting. Clicking or pressing Enter flips it to the back with the CVV; showActionButtons adds hide-details and copy-number buttons.",
  thumb: {
    props: {
      scale: 0.78,
      className: "py-0"
    },
    script: [
      {
        type: "move",
        from: [
          30,
          35
        ],
        to: [
          70,
          60
        ],
        ms: 800
      },
      {
        type: "wait",
        ms: 300
      },
      {
        type: "click",
        at: [
          60,
          50
        ]
      },
      {
        type: "wait",
        ms: 900
      },
      {
        type: "click",
        at: [
          60,
          50
        ]
      }
    ]
  },
  dependencies: [],
  registryDependencies: [],
  files: [
    {
      source: "bank-card.tsx",
      target: "components/pixikit/bank-card.tsx"
    }
  ],
  component: "BankCard",
  props: [
    {
      name: "cardNumber",
      type: "string",
      optional: true,
      description: "Card number, formatted into groups of four. Sample values only: the card never reads or sends real data.",
      default: "4242 4242 4242 4242",
      control: {
        type: "text"
      }
    },
    {
      name: "cardholderName",
      type: "string",
      optional: true,
      description: "Name printed under the holder label.",
      default: "JANE SAMPLE",
      control: {
        type: "text"
      }
    },
    {
      name: "expirationDate",
      type: "string",
      optional: true,
      description: "Expiry as printed on the front.",
      default: "12/30",
      control: {
        type: "text"
      }
    },
    {
      name: "cvv",
      type: "string",
      optional: true,
      description: "Security code shown on the back.",
      default: "123",
      control: {
        type: "text"
      }
    },
    {
      name: "cardLogo",
      type: "string",
      optional: true,
      description: "Image shown in the top right of the front.",
      control: {
        type: "file"
      }
    },
    {
      name: "chipImage",
      type: "string",
      optional: true,
      description: "Image shown as the chip on the front.",
      control: {
        type: "file"
      }
    },
    {
      name: "background",
      type: "string",
      optional: true,
      description: "Any CSS background for the card body.",
      defaultCode: "SILVER",
      control: {
        type: "text"
      }
    },
    {
      name: "textColor",
      type: "string",
      optional: true,
      description: "Colour of the printed text.",
      default: "#000000",
      control: {
        type: "color"
      }
    },
    {
      name: "hasTextShadow",
      type: "boolean",
      optional: true,
      description: "Adds a soft shadow behind the printed text.",
      default: true,
      control: {
        type: "switch"
      }
    },
    {
      name: "scale",
      type: "number",
      optional: true,
      description: "Size of the card, as a multiple of 320 by 202 px.",
      default: 1.2,
      control: {
        type: "slider",
        min: 0.5,
        max: 2,
        step: 0.05
      }
    },
    {
      name: "rotationIntensity",
      type: "number",
      optional: true,
      description: "How far the card tilts toward the pointer.",
      default: 1,
      control: {
        type: "slider",
        min: 0,
        max: 2,
        step: 0.05
      }
    },
    {
      name: "parallaxIntensity",
      type: "number",
      optional: true,
      description: "How far the printed text floats above the card as it tilts.",
      default: 1,
      control: {
        type: "slider",
        min: 0,
        max: 2,
        step: 0.05
      }
    },
    {
      name: "scaleOnHover",
      type: "number",
      optional: true,
      description: "Scale factor applied when hovering over the card.",
      default: 1.05,
      control: {
        type: "slider",
        min: 1,
        max: 1.2,
        step: 0.01
      }
    },
    {
      name: "showShine",
      type: "boolean",
      optional: true,
      description: "Draws a highlight that follows the pointer across the card.",
      default: true,
      control: {
        type: "switch"
      }
    },
    {
      name: "showShadow",
      type: "boolean",
      optional: true,
      description: "Draws a drop shadow under the card.",
      default: true,
      control: {
        type: "switch"
      }
    },
    {
      name: "borderRadius",
      type: "number",
      optional: true,
      description: "Corner radius of the card in pixels.",
      default: 16,
      control: {
        type: "slider",
        min: 0,
        max: 32,
        step: 1,
        unit: "px"
      }
    },
    {
      name: "showActionButtons",
      type: "boolean",
      optional: true,
      description: "Shows the hide-details and copy buttons under the card.",
      default: false,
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
      name: "cardClassName",
      type: "string",
      optional: true,
      control: null
    },
    {
      name: "buttonsClassName",
      type: "string",
      optional: true,
      control: null
    }
  ]
} satisfies ItemMeta;
