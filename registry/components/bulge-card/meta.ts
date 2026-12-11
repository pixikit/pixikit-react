import type { ItemMeta } from '../../types';

export default {
  name: 'bulge-card',
  title: 'Bulge Card',
  description: 'An image card, drawn in WebGL, that swells under the cursor like a lens: the bulge follows the pointer with a soft lag and eases in and out as you enter and leave.',
  kind: 'component',
  category: 'media',
  categories: ['media'],
  access: 'free',
  order: 746,
  prompt: 'Use <BulgeCard imageSrc alt /> inside a sized container (it fills it and centres the card). cardWidth and aspectRatio size the card, borderRadius rounds it. radius and strength shape the bulge, dampening sets how softly it follows the pointer, transitionDuration how fast it fades in and out. children sit over the card.',
  thumb: {
    props: { imageSrc: '/media/photos/peony.webp', alt: 'A peony in bloom', cardWidth: 190, className: '!h-72' },
    script: [
      { type: 'move', from: [25, 30], to: [65, 60], ms: 900 },
      { type: 'wait', ms: 500 },
    ],
  },
  dependencies: [],
  registryDependencies: ['shader-canvas'],
  files: [{ source: 'bulge-card.tsx', target: 'components/pixikit/bulge-card.tsx' }],
  component: 'BulgeCard',
  props: [
    {
        "name": "width",
        "type": "number | string",
        "optional": true,
        "description": "Width of the area the card sits in.",
        "default": "100%",
        "control": {
            "type": "text"
        }
    },
    {
        "name": "height",
        "type": "number | string",
        "optional": true,
        "description": "Height of the area the card sits in.",
        "default": "100%",
        "control": {
            "type": "text"
        }
    },
    {
        "name": "cardWidth",
        "type": "number | string",
        "optional": true,
        "description": "Width of the card in pixels; it never grows past its area.",
        "default": 360,
        "control": {
            "type": "slider",
            "min": 200,
            "max": 500,
            "step": 1,
            "unit": "px"
        }
    },
    {
        "name": "aspectRatio",
        "type": "number",
        "optional": true,
        "description": "Card height divided by card width.",
        "default": 1.3,
        "control": {
            "type": "slider",
            "min": 0.6,
            "max": 2,
            "step": 0.05
        }
    },
    {
        "name": "imageSrc",
        "type": "string",
        "optional": true,
        "description": "The image on the card. Files from another site need CORS headers.",
        "defaultCode": "DEFAULT_SRC",
        "control": {
            "type": "file"
        }
    },
    {
        "name": "alt",
        "type": "string",
        "optional": true,
        "description": "Alternative text announced for the card.",
        "default": "Card image",
        "control": {
            "type": "text"
        }
    },
    {
        "name": "radius",
        "type": "number",
        "optional": true,
        "description": "Size of the bulge, as a share of the card.",
        "default": 0.95,
        "control": {
            "type": "slider",
            "min": 0.1,
            "max": 2,
            "step": 0.05
        }
    },
    {
        "name": "strength",
        "type": "number",
        "optional": true,
        "description": "How far the image swells under the cursor.",
        "default": 1.1,
        "control": {
            "type": "slider",
            "min": 0.1,
            "max": 3,
            "step": 0.05
        }
    },
    {
        "name": "dampening",
        "type": "number",
        "optional": true,
        "description": "How quickly the bulge catches the pointer: lower is slower and smoother.",
        "default": 0.07,
        "control": {
            "type": "slider",
            "min": 0.01,
            "max": 0.3,
            "step": 0.01
        }
    },
    {
        "name": "transitionDuration",
        "type": "number",
        "optional": true,
        "description": "Transition duration in seconds for hover in and out.",
        "default": 0.8,
        "control": {
            "type": "slider",
            "min": 0.1,
            "max": 2,
            "step": 0.1,
            "unit": "s"
        }
    },
    {
        "name": "borderRadius",
        "type": "string | number",
        "optional": true,
        "description": "Corner radius of the card.",
        "default": "16px",
        "control": {
            "type": "text"
        }
    },
    {
        "name": "children",
        "type": "ReactNode",
        "optional": true,
        "description": "Content laid over the card.",
        "control": null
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
],
} satisfies ItemMeta;
