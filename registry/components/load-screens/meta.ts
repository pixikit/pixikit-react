import type { ItemMeta } from '../../types';

export default {
  name: 'load-screens',
  title: 'Load Screens',
  description: 'Loading screens in five styles: stairs, a percentage counter, a circle, a slide and a curtain, each running for a set time and then leaving to show the content beneath.',
  kind: 'component',
  category: 'feedback',
  categories: ['feedback'],
  access: 'free',
  order: 743,
  prompt: 'Use <LoadScreens loading={isLoading} variant="stairs">{page}</LoadScreens>: it covers its parent (position absolute) or the page (fixed) while loading is true, counts to 100 over duration, then leaves and shows children. variant picks stairs, percentage, circle, slide or curtain; loadingText, bgColor, textFadeThreshold and backdropBlur style it; stairCount, stairsRevealFrom and stairsRevealDirection shape the stairs; percentagePosition, showPercentageSign, showProgressBar and progressBarPosition shape the counter. onLoadingStart, onComplete and onLoadingComplete report the run; customContent(progress) replaces the text; respectReducedMotion with reducedMotionFallback quiets the motion. Set loading false then true to run it again.',
  thumb: {
    props: { loading: true, bgColor: '#B19EEF', duration: 600000, loadingText: 'Loading your experience.', className: '!h-72 !w-full' },
  },
  dependencies: [],
  registryDependencies: [],
  files: [{ source: 'load-screens.tsx', target: 'components/pixikit/load-screens.tsx' }],
  component: 'LoadScreens',
  props: [
    {
        "name": "loading",
        "type": "boolean",
        "optional": true,
        "description": "Whether the loading screen is running. Turning it on starts a run from 0; turning it off during a run lets it out.",
        "default": false,
        "control": null
    },
    {
        "name": "variant",
        "type": "LoadScreensVariant",
        "optional": true,
        "description": "Visual variant of the loading screen.",
        "default": "stairs",
        "control": {
            "type": "select",
            "options": [
                "stairs",
                "percentage",
                "circle",
                "slide",
                "curtain"
            ]
        }
    },
    {
        "name": "position",
        "type": "'fixed' | 'absolute'",
        "optional": true,
        "description": "Position type of the screen: 'fixed' covers the page, 'absolute' covers the nearest positioned parent.",
        "default": "absolute",
        "control": null
    },
    {
        "name": "duration",
        "type": "number",
        "optional": true,
        "description": "Duration of the loading run in milliseconds.",
        "default": 2500,
        "control": {
            "type": "slider",
            "min": 1000,
            "max": 5000,
            "step": 100,
            "unit": "ms"
        }
    },
    {
        "name": "loadingText",
        "type": "string",
        "optional": true,
        "description": "Loading text (stairs, circle, slide and curtain).",
        "default": "Loading your next level experience",
        "control": {
            "type": "text"
        }
    },
    {
        "name": "zIndex",
        "type": "number",
        "optional": true,
        "description": "Stacking order of the screen.",
        "default": 50,
        "control": null
    },
    {
        "name": "bgColor",
        "type": "string",
        "optional": true,
        "description": "Background color; defaults to the theme's primary color.",
        "control": {
            "type": "color"
        }
    },
    {
        "name": "textClassName",
        "type": "string",
        "optional": true,
        "description": "Classes for the loading text.",
        "default": "",
        "control": null
    },
    {
        "name": "percentagePosition",
        "type": "'center' | 'bottom-left' | 'top-left'",
        "optional": true,
        "description": "Where the percentage counter sits (percentage variant).",
        "default": "center",
        "control": {
            "type": "select",
            "options": [
                "center",
                "bottom-left",
                "top-left"
            ]
        }
    },
    {
        "name": "showPercentageSign",
        "type": "boolean",
        "optional": true,
        "description": "Shows the percent sign (percentage variant).",
        "default": true,
        "control": {
            "type": "switch"
        }
    },
    {
        "name": "percentageTextClassName",
        "type": "string",
        "optional": true,
        "description": "Classes for the percentage text (percentage variant).",
        "default": "",
        "control": null
    },
    {
        "name": "showProgressBar",
        "type": "boolean",
        "optional": true,
        "description": "Shows the progress bar (percentage variant).",
        "default": true,
        "control": {
            "type": "switch"
        }
    },
    {
        "name": "progressBarPosition",
        "type": "'top' | 'bottom'",
        "optional": true,
        "description": "Where the progress bar sits (percentage variant).",
        "default": "bottom",
        "control": {
            "type": "select",
            "options": [
                "top",
                "bottom"
            ]
        }
    },
    {
        "name": "stairCount",
        "type": "number",
        "optional": true,
        "description": "Number of stairs (stairs variant).",
        "default": 10,
        "control": {
            "type": "slider",
            "min": 1,
            "max": 20,
            "step": 1
        }
    },
    {
        "name": "stairsRevealFrom",
        "type": "'left' | 'right' | 'center'",
        "optional": true,
        "description": "Side the stairs start leaving from (stairs variant).",
        "default": "left",
        "control": {
            "type": "select",
            "options": [
                "left",
                "right",
                "center"
            ]
        }
    },
    {
        "name": "stairsRevealDirection",
        "type": "'up' | 'down'",
        "optional": true,
        "description": "Direction the stairs move when they leave (stairs variant).",
        "default": "up",
        "control": {
            "type": "select",
            "options": [
                "up",
                "down"
            ]
        }
    },
    {
        "name": "onComplete",
        "type": "() => void",
        "optional": true,
        "description": "Called when the run reaches 100 and the screen starts to leave.",
        "control": null
    },
    {
        "name": "onLoadingStart",
        "type": "() => void",
        "optional": true,
        "description": "Called when a run starts.",
        "control": null
    },
    {
        "name": "onLoadingComplete",
        "type": "() => void",
        "optional": true,
        "description": "Called when the screen has left.",
        "control": null
    },
    {
        "name": "respectReducedMotion",
        "type": "boolean",
        "optional": true,
        "description": "Follows prefers-reduced-motion: the screen only fades or just disappears.",
        "default": false,
        "control": {
            "type": "switch"
        }
    },
    {
        "name": "reducedMotionFallback",
        "type": "'fade' | 'none'",
        "optional": true,
        "description": "What replaces the leaving motion for reduced motion: a fade or nothing.",
        "default": "fade",
        "control": null
    },
    {
        "name": "ariaLabel",
        "type": "string",
        "optional": true,
        "description": "Label announced for the screen.",
        "default": "Loading content",
        "control": null
    },
    {
        "name": "ariaLive",
        "type": "'polite' | 'assertive' | 'off'",
        "optional": true,
        "description": "Politeness of the live region.",
        "default": "polite",
        "control": null
    },
    {
        "name": "textFadeThreshold",
        "type": "number",
        "optional": true,
        "description": "Progress, from 0 to 100, at which the loading text starts to fade out.",
        "default": 99,
        "control": {
            "type": "slider",
            "min": 0,
            "max": 100,
            "step": 1,
            "unit": "%"
        }
    },
    {
        "name": "backdropBlur",
        "type": "number",
        "optional": true,
        "description": "Backdrop blur of the screen in pixels.",
        "default": 0,
        "control": {
            "type": "slider",
            "min": 0,
            "max": 20,
            "step": 1,
            "unit": "px"
        }
    },
    {
        "name": "customContent",
        "type": "(progress: number) => ReactNode",
        "optional": true,
        "description": "Renders your own content in place of the text or counter; it receives the progress from 0 to 100.",
        "control": null
    },
    {
        "name": "className",
        "type": "string",
        "optional": true,
        "default": "",
        "control": null
    },
    {
        "name": "children",
        "type": "ReactNode",
        "optional": true,
        "description": "Content shown once loading completes; it sits under the screen.",
        "control": null
    }
],
} satisfies ItemMeta;
