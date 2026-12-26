<div align="center">

<a href="https://pixikit.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/logo-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/logo-light.png">
    <img alt="PixiKit" src="assets/readme/logo-light.png" width="300">
  </picture>
</a>

### Components, effects and blocks for shadcn/ui.

324 free items, light and dark, styled with Tailwind CSS or plain CSS.<br>
Install them with the shadcn CLI, or hand them to your agent.

[![GitHub stars](https://img.shields.io/github/stars/pixikit/pixikit-react?style=flat&logo=github&label=Stars&color=171717)](https://github.com/pixikit/pixikit-react)
[![License: MIT](https://img.shields.io/badge/License-MIT-171717)](LICENSE)

[Documentation](https://pixikit.com/docs) · [Installation](#installation) · [MCP](https://pixikit.com/docs/mcp-server) · [Tools](https://pixikit.com/tools) · [Pro](https://pixikit.com/pro)

</div>

<br>

<a href="https://pixikit.com/docs">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/hero-dark.webp">
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/hero-light.webp">
    <img alt="A grid of PixiKit items: Aurora, Rolling Number, Lightning Bolt, Card Stack, Arc Gallery, Gradient Text, Glass Pane, Split Flap, Word Rotator, Ion Ribbon, Arc Input and Orb Glow" src="assets/readme/hero-light.webp">
  </picture>
</a>

## What's inside

Every item has a live preview with controls at [pixikit.com](https://pixikit.com), and comes in four versions: TypeScript or JavaScript, styled with Tailwind or plain CSS.

| Kind | Free | What you'll find |
| :-- | --: | :-- |
| [Effects](https://pixikit.com/docs/effects) | 158 | Text, numbers, light and motion that make one section stand out |
| [Components](https://pixikit.com/docs/components) | 118 | Menus, sliders, cards, galleries, dialogs and tooltips |
| [Application blocks](https://pixikit.com/docs/app-ui) | 18 | Shells, lists, forms, overlays and data for the product itself |
| [Marketing blocks](https://pixikit.com/docs/blocks) | 30 | The first two blocks of every category: pricing, FAQs, calls to action and more |

<a href="https://pixikit.com/docs/effects">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme/effects-dark.gif">
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/effects-light.gif">
    <img alt="PixiKit effects in motion: Ion Ribbon, Split Flap, Orb Glow, Aurora, Gradient Text and Lightning Bolt" src="assets/readme/effects-light.gif">
  </picture>
</a>

## Installation

Add any item with the shadcn CLI:

```bash
pnpm dlx shadcn@latest add @pixikit/split-flap
```

For the plain CSS version, add `-css` to the name (`@pixikit/split-flap-css`): the component installs at the same path, with its stylesheet beside it. In a JavaScript project the CLI writes JavaScript. Each item brings the npm packages and other PixiKit items it needs.

### Use it with your agent

PixiKit's MCP server lets your coding agent find the right item, read its props and install it. In Claude Code:

```bash
claude mcp add --transport http pixikit https://pixikit.com/mcp
```

Cursor, VS Code, Codex and OpenCode are set up the same way: see the [MCP server guide](https://pixikit.com/docs/mcp-server).

## PixiKit Pro

Everything in this repository is free for good. [PixiKit Pro](https://pixikit.com/pro) adds the rest of the library and every template as source you own, for a lifetime or a year.

## Every free item

<details>
<summary><strong>Effects</strong> (158)</summary>

| Item | What | Name |
| :-- | :-- | :-- |
| [Ripple Text](https://pixikit.com/r/ripple-text.json) | A word drawn in dots on a water surface: the pointer drops into it and the waves light the dots as they pass. | `ripple-text` |
| [Spotlight Text](https://pixikit.com/r/spotlight-text.json) | Outlined text that fills with ink under a spotlight that follows the pointer. | `spotlight-text` |
| [Sparkle Burst](https://pixikit.com/r/sparkle-burst.json) | Wraps anything clickable: a click bursts stars out of the point clicked. A hook fires the same burst from code. | `sparkle-burst` |
| [Magnetic Grid](https://pixikit.com/r/magnetic-grid.json) | A grid whose items lift, grow and light up the nearer they are to the pointer. | `magnetic-grid` |
| [Border Beam](https://pixikit.com/r/border-beam.json) | A wrapper whose border has a light running around it, for a button, a badge or a card. | `border-beam` |
| [Split Flap](https://pixikit.com/r/split-flap.json) | Airport-board letters that flip through the alphabet to spell each word of a list in turn. | `split-flap` |
| [Aurora](https://pixikit.com/r/aurora.json) | Soft, blurred colour that drifts behind any content: a hero, a pricing card or a side rail. | `aurora` |
| [Gradient Text](https://pixikit.com/r/gradient-text.json) | Text filled with a gradient that pans through it, or with a single streak of light that sweeps across. | `gradient-text` |
| [Dot Wave](https://pixikit.com/r/dot-wave.json) | A field of dots with a wave travelling through it, sized by width and height, by rows and columns, or filling its container. | `dot-wave` |
| [Dot Matrix](https://pixikit.com/r/dot-matrix.json) | Text on a board of dots in a 5x7 font, the lit ones glowing and twinkling, whose numbers count up into view. | `dot-matrix` |
| [Marching Border](https://pixikit.com/r/marching-border.json) | A wrapper with a moving dashed border and corner marks, for a drop zone or a placeholder. | `marching-border` |
| [Scanline](https://pixikit.com/r/scanline.json) | A wrapper that sweeps a glowing band of light across its children, for a terminal, a screenshot or a card. | `scanline` |
| [Live Cursors](https://pixikit.com/r/live-cursors.json) | Named pointers of other people drifting over a section, the way a shared canvas shows who else is there. | `live-cursors` |
| [Silk Flow](https://pixikit.com/r/silk-flow.json) | Flowing silk with glossy folds that sway across the area, follow the pointer with their light and ripple on click. | `silk-flow` |
| [Molten Chrome](https://pixikit.com/r/molten-chrome.json) | Molten chrome that swirls and folds like mirrored metal, leaves a wake behind the pointer and ripples on click. | `molten-chrome` |
| [Pearl Sheen](https://pixikit.com/r/pearl-sheen.json) | An iridescent surface of silky, colour-shifting folds that drift toward the pointer, stir like liquid and swirl on click. | `pearl-sheen` |
| [Plasma Field](https://pixikit.com/r/plasma-field.json) | Veils of plasma light that twist and fold like satin, turn toward the pointer and brighten near it. | `plasma-field` |
| [Grain Gradient](https://pixikit.com/r/grain-gradient.json) | A grainy gradient that bends into slow waves: drag the colours around like paint with the pointer and twist them with a click. | `grain-gradient` |
| [Hue Ribbons](https://pixikit.com/r/hue-ribbons.json) | Soft ribbons of colour that bend and warp across the area and lean toward the pointer. | `hue-ribbons` |
| [Night Drape](https://pixikit.com/r/night-drape.json) | A dark veil of folded light that drifts and changes shape, and swirls, morphs and lights up around the pointer. | `night-drape` |
| [Shutter Glow](https://pixikit.com/r/shutter-glow.json) | Slatted blinds of coloured light with a soft light that follows the pointer; the slats sway, turn toward it and ripple on click. | `shutter-glow` |
| [Heat Haze](https://pixikit.com/r/heat-haze.json) | Glowing arcs of heat that travel out from a source, heat up near the pointer and pulse when clicked. | `heat-haze` |
| [Orb Glow](https://pixikit.com/r/orb-glow.json) | A glowing ring of swirling colour with a light orbiting it, which reaches toward the pointer, turns while hovered and pulses on click. | `orb-glow` |
| [Galaxy Field](https://pixikit.com/r/galaxy-field.json) | A starfield you fly through: layered stars with glow, cross flares and twinkle that part around the pointer and jump to warp speed on click. | `galaxy-field` |
| [Sun Shafts](https://pixikit.com/r/sun-shafts.json) | Shafts of light fanning out from an edge or corner, with haze, a glow at the source, a cursor that turns the beam and casts a shadow, and a pulse of light on click. | `sun-shafts` |
| [Edge Shafts](https://pixikit.com/r/edge-shafts.json) | Two layers of light fanning in from a corner or side, a warm one and a cool one, that shimmer, lean toward the cursor and brighten under it. | `edge-shafts` |
| [Lightning Bolt](https://pixikit.com/r/lightning-bolt.json) | Crawling bolts of lightning with glowing fog, branches and flicker that bend toward the cursor and strike where you click. | `lightning-bolt` |
| [Paint Swirl](https://pixikit.com/r/paint-swirl.json) | Two paints swirled into each other around a center, with glossy highlights, chunky pixels and an optional CRT finish; the cursor stirs it and a click spins a whirlpool. | `paint-swirl` |
| [Pulse Mesh](https://pixikit.com/r/pulse-mesh.json) | A fine grid that ripples: waves bend the lines and light their crests, on their own, behind the cursor and from every click. | `pulse-mesh` |
| [Tube Warp](https://pixikit.com/r/tube-warp.json) | A chunky plasma shown on an old tube: posterized blocks, scanlines, a phosphor mask, bloom and curved glass. The cursor twists the picture like a magnet and a click flips the channel. | `tube-warp` |
| [Dither Waves](https://pixikit.com/r/dither-waves.json) | Slow folding waves drawn in a few dithered shades, like an old one bit screen. The cursor erases, reveals or bends them and a click sends a ring through. | `dither-waves` |
| [Contour Drift](https://pixikit.com/r/contour-drift.json) | Fine parallel lines that bend into slow silk-like waves, with a band of light drifting through them. The lines open up around the cursor and a click rolls a wave through. | `contour-drift` |
| [Topo Lines](https://pixikit.com/r/topo-lines.json) | A flight over a map made of glowing contour lines: mountains rise out of a dark plain and fade into fog. The land lifts under the cursor and a click rolls a ring of light across it. | `topo-lines` |
| [Ion Ribbon](https://pixikit.com/r/ion-ribbon.json) | Two ribbons of glowing plasma that twist around each other and travel across the area, with white-hot cores and soft light spilling around them. They swell and brighten near the cursor. | `ion-ribbon` |
| [Letter Cascade](https://pixikit.com/r/letter-cascade.json) | Text split into characters, words or lines that reveal one after another, with seven effects, loops and hover reactions. | `letter-cascade` |
| [Focus In Text](https://pixikit.com/r/focus-in-text.json) | Words or letters come into focus one after another, with five effects, loops and a hover focus. | `focus-in-text` |
| [Typed Line](https://pixikit.com/r/typed-line.json) | Sentences type themselves out, pause, clear and move on, with typos, type effects and a gliding cursor. | `typed-line` |
| [Sheen Text](https://pixikit.com/r/sheen-text.json) | A band of light sweeps across text, on a loop, on hover or when it scrolls into view. | `sheen-text` |
| [Scramble Decode](https://pixikit.com/r/scramble-decode.json) | Text that decodes from scrambled glyphs into the real letters, on hover, in view or on click, all at once or near the cursor. | `scramble-decode` |
| [Scramble Hover](https://pixikit.com/r/scramble-hover.json) | Letters near the pointer scramble, lift, blur or swell, with a click wave and a decoding intro. | `scramble-hover` |
| [Static Text](https://pixikit.com/r/static-text.json) | Text drawn on a canvas in thin strips that shake apart: harder on hover, in bursts on click or on a timer, with a static intro and a colour split. | `static-text` |
| [Signal Glitch](https://pixikit.com/r/signal-glitch.json) | Text that tears into shifted slices, split colours, a scanning band or swapped glyphs, all the time, on hover or on click. | `signal-glitch` |
| [Ring Text](https://pixikit.com/r/ring-text.json) | Text set around a ring that spins, speeds up or slows on hover, tilts toward the pointer and can be flung. | `ring-text` |
| [Arc Marquee](https://pixikit.com/r/arc-marquee.json) | Text that loops along an arc, a wave, a line or a ring, and can be dragged, flung and sped up by scrolling. | `arc-marquee` |
| [Focus Frame](https://pixikit.com/r/focus-frame.json) | A focus frame moves from word to word while the other words stay blurred, as brackets, a box, an underline or a highlight. | `focus-frame` |
| [Pressure Type](https://pixikit.com/r/pressure-type.json) | Letters swell in width and weight as the pointer comes close, on a variable font, with idle motion and a click ripple. | `pressure-type` |
| [Proximity Type](https://pixikit.com/r/proximity-type.json) | Letters shift their font variation settings, colour and size by their distance from the cursor, with an idle wave. | `proximity-type` |
| [Scroll Reveal Text](https://pixikit.com/r/scroll-reveal-text.json) | Text that reveals piece by piece with the scroll: words, characters or lines brighten, sharpen and settle into place while the whole block levels out. Tie it to the scroll position or play it once on entry, with fade, rise, flip and scale effects and an optional highlight colour. | `scroll-reveal-text` |
| [Rise On Scroll](https://pixikit.com/r/rise-on-scroll.json) | A big heading that assembles with the scroll: letters or words float up stretched out of a slot, roll in on a drum, gather from scattered spots, pull into focus or swell in on a wave, staggered in any order and tied to the scroll position. | `rise-on-scroll` |
| [Scroll Velocity Text](https://pixikit.com/r/scroll-velocity-text.json) | Rows of repeated text that drift in alternating directions and react to the scroll: they speed up, flip direction, lean and stretch with it. Rows can be grabbed and thrown, paused on hover, outlined on alternate rows and faded at the edges. | `scroll-velocity-text` |
| [Cursor Text Trail](https://pixikit.com/r/cursor-text-trail.json) | A trail of text or emoji behind the pointer: copies stamped along its path, a chain that follows like a snake, or the letters laid along the path as a ribbon. Copies turn to face the movement, shrink and fade toward the end and pull back in when the pointer stops. | `cursor-text-trail` |
| [Echo Stack](https://pixikit.com/r/echo-stack.json) | A heading with a trail of ghost copies: the echoes settle in on entrance, lag behind as the text leans toward the pointer, drift on their own or stretch with the scroll, and burst out from a click. | `echo-stack` |
| [Outline Draw](https://pixikit.com/r/outline-draw.json) | A heading drawn on as outlines: each letter traces itself, then the fill wipes or fades in. Solid, dashed or dotted strokes, marching dashes, a soft shadow, redraw on hover and a loop. | `outline-draw` |
| [Media Heading](https://pixikit.com/r/media-heading.json) | A heading whose letters are windows onto an image or looping video. The media drifts and slides under the letters with the pointer, and the heading arrives by rising, scaling, focusing, wiping or fading in, with an optional spotlight, outline and duotone tint. | `media-heading` |
| [Origami Text](https://pixikit.com/r/origami-text.json) | Text that unfolds into place like creased paper: every character, word or line is a panel that swings open in 3D, as paper, blinds or a flipped card, with crease shading, a loop and panels that fold away under the pointer. | `origami-text` |
| [Extrude Text](https://pixikit.com/r/extrude-text.json) | Extruded 3D type: a stack of layers behind a crisp face that tilts toward the pointer, orbits on its own when idle, grows out on mount and presses into the page on hover. | `extrude-text` |
| [Lens Text](https://pixikit.com/r/lens-text.json) | A headline seen through moving glass, drawn with WebGL: it undulates gently at rest, bulges, pinches or swirls under a lens that follows the pointer, splits into colour fringes and sends a shockwave through the letters on click. | `lens-text` |
| [Particle Field](https://pixikit.com/r/particle-field.json) | A slowly turning cloud of particles in depth that twinkles, shifts with the pointer and ripples with light on a click. | `particle-field` |
| [Thread Lines](https://pixikit.com/r/thread-lines.json) | A bundle of fine threads that peels apart into a waving sheet of light, folding where the threads cross. | `thread-lines` |
| [Wave Lines](https://pixikit.com/r/wave-lines.json) | A field of fine lines that sway on slow noise waves; the pointer drags them like fabric and a click parts them in a ripple. | `wave-lines` |
| [Square Grid](https://pixikit.com/r/square-grid.json) | A drifting grid of cells that light up under the pointer, leave a fading trail and send a ring of light out from a click. | `square-grid` |
| [Char Static](https://pixikit.com/r/char-static.json) | A wall of dim monospace letters that scramble, glitch in coloured runs, light up near the pointer and tear on a click. | `char-static` |
| [Drift Strands](https://pixikit.com/r/drift-strands.json) | Three bundles of glowing lines that sweep across the section on slow waves, bend around the pointer and curl when clicked. | `drift-strands` |
| [Dot Repel](https://pixikit.com/r/dot-repel.json) | A springy dot grid the pointer lights up, flicks and drags through like jelly, with a shockwave on click. | `dot-repel` |
| [Pixel Flurry](https://pixikit.com/r/pixel-flurry.json) | Pixel-art snow that falls in depth with wind and sway, sparkles, parts around the pointer and can pile up along the bottom. | `pixel-flurry` |
| [Strand Web](https://pixikit.com/r/strand-web.json) | Glowing threads that weave across the section and converge at a pinch; the strand under the pointer lights up and a click sends light along them. | `strand-web` |
| [Blob Merge](https://pixikit.com/r/blob-merge.json) | Gooey blobs that drift, merge and split; one follows the pointer and pushes the rest, and a click splashes them apart. | `blob-merge` |
| [Lift Field](https://pixikit.com/r/lift-field.json) | A field of particles that gather into a rippling ring around the pointer, trail behind it, and blast outward on a click. | `lift-field` |
| [Sliding Grid](https://pixikit.com/r/sliding-grid.json) | A slanted wall of tiles whose rows drift past each other, slide with the pointer and come back to full colour under a spotlight. | `sliding-grid` |
| [Tile Relief](https://pixikit.com/r/tile-relief.json) | A rolling field of glossy squares in perspective that ripples under two drifting coloured lights and dips under the cursor. | `tile-relief` |
| [Prism Tiles](https://pixikit.com/r/prism-tiles.json) | A mosaic of etched metal tiles that splits a drifting light into swirling bands, sparkles, and tilts toward the cursor. | `prism-tiles` |
| [Fine Louvers](https://pixikit.com/r/fine-louvers.json) | A field of small pill slats that rolls like a sea towards a horizon, catches light on its crests and swells where the cursor stirs it. | `fine-louvers` |
| [Wave Slices](https://pixikit.com/r/wave-slices.json) | Waves of coloured light sliced into upright bars, with depth of field that follows the cursor and white heat where the waves overlap. | `wave-slices` |
| [Symbol Swell](https://pixikit.com/r/symbol-swell.json) | A field of tiny triangles, circles and squares that follows slow wave bands, lights up where the cursor splashes and can carve text out of itself. | `symbol-swell` |
| [Motif Tide](https://pixikit.com/r/motif-tide.json) | A draped, rolling surface printed in one colour with dots, squares, plus signs, contour lines or characters that grow where the light hits. | `motif-tide` |
| [Dune Sea](https://pixikit.com/r/dune-sea.json) | Soft gradient waves rolling in from a hazy horizon, with light that follows the cursor and a swell wherever you click. | `dune-sea` |
| [ASCII Horizon](https://pixikit.com/r/ascii-horizon.json) | A drifting gradient of light drawn in characters, where brighter light picks denser characters and the cursor scrambles them. | `ascii-horizon` |
| [Current Lines](https://pixikit.com/r/current-lines.json) | Thin glowing lines traced through a churning fluid, mostly hidden until the cursor reveals them and curls them around itself. | `current-lines` |
| [Spectral Strands](https://pixikit.com/r/spectral-strands.json) | Ribbons of fine glowing fibres twisting and folding in depth, with soft focus and drifting dust; the cursor pulls them into focus. | `spectral-strands` |
| [Coil Lines](https://pixikit.com/r/coil-lines.json) | A spiral tunnel of thin glowing lines winding into the centre, leaning toward the cursor and flashing on click. | `coil-lines` |
| [Halo Rings](https://pixikit.com/r/halo-rings.json) | Concentric glowing rings that pulse one by one, taper into side arcs, swell on hover and send out a bright burst on click. | `halo-rings` |
| [Streak Rain](https://pixikit.com/r/streak-rain.json) | Streaks of light falling down a tunnel, each with a bright tip and a fading tail, bending around the cursor like a lens. | `streak-rain` |
| [Scan Beam](https://pixikit.com/r/scan-beam.json) | Stacked wavy lines swept by a travelling scan that lights them one after another, leaving an afterglow behind it. | `scan-beam` |
| [Watching Eye](https://pixikit.com/r/watching-eye.json) | A burning eye made of flame, with a bright iris ring and a dark slit pupil that follows the cursor. | `watching-eye` |
| [Chrome Bead](https://pixikit.com/r/chrome-bead.json) | A bead of liquid becomes the cursor: it stretches into a teardrop as it moves, trails a tail, wobbles when it stops and bursts into droplets on click. | `chrome-bead` |
| [Bracket Cursor](https://pixikit.com/r/bracket-cursor.json) | A reticle cursor whose four corner brackets spin while it roams and snap around the element it hovers, matching its shape. | `bracket-cursor` |
| [Axis Cursor](https://pixikit.com/r/axis-cursor.json) | Two full-length hairlines cross at the pointer, read out its position at the edges and frame the targets it hovers. | `axis-cursor` |
| [Ember Cursor](https://pixikit.com/r/ember-cursor.json) | The pointer draws a thread of light that glows, drifts and cools before it fades, with a white-hot tip and a swirl of light on click. | `ember-cursor` |
| [Flock Cursor](https://pixikit.com/r/flock-cursor.json) | A swarm of particles eddies around the pointer, streams behind it when it rushes, pours around the buttons it hovers and bursts on click. | `flock-cursor` |
| [Trace Grid](https://pixikit.com/r/trace-grid.json) | A grid whose cells light up around the pointer, linger and fade, with a ring of cells that runs out from each click. | `trace-grid` |
| [Block Trail](https://pixikit.com/r/block-trail.json) | Big pixels light up under the pointer and melt away, leaving a blocky liquid trail with bevels and glow. | `block-trail` |
| [Photo Trail](https://pixikit.com/r/photo-trail.json) | Images pop up along the pointer path one after another, then shrink and fade away. | `photo-trail` |
| [Silk Trail](https://pixikit.com/r/silk-trail.json) | Flat silk ribbons stream behind the pointer, one per colour, and fold back into it when it stops. | `silk-trail` |
| [Magnetic Pull](https://pixikit.com/r/magnetic-pull.json) | Wraps anything so it is pulled toward the pointer on a spring when the pointer comes close, and springs back when it leaves. | `magnetic-pull` |
| [Enter Motion](https://pixikit.com/r/enter-motion.json) | Content that travels into place when it scrolls into view: slide, scale, blur, rotate, tilt or wipe, staggered across its children, scrubbed by the scroll or hidden again after a pause. | `enter-motion` |
| [Soft Reveal](https://pixikit.com/r/soft-reveal.json) | Content that fades in when it scrolls into view: a plain fade, out of focus, from washed-out gray, through fine grain, through mist or block by block, with stagger, scrub, exit and auto hide. | `soft-reveal` |
| [Pixel Swap](https://pixikit.com/r/pixel-swap.json) | Swaps two pieces of content behind a wave of pixels: they cover the card in a random, dithered, rippling or wiping order, the content changes underneath, and they clear again. | `pixel-swap` |
| [Print Reveal](https://pixikit.com/r/print-reveal.json) | Prints an image as a halftone screen and lets the pointer swell the dots back into the real photo, with a lingering trail, a click burst and an intro that grows the dots from the centre. | `print-reveal` |
| [Glint Hover](https://pixikit.com/r/glint-hover.json) | A glossy light streak that sweeps across any element on hover, follows the pointer, shines on a timer or sweeps on click, with an edge that catches the light. | `glint-hover` |
| [Blur Ramp](https://pixikit.com/r/blur-ramp.json) | An edge overlay whose blur builds layer by layer toward the edge, so content melts away under a header, a tab bar or the foot of a scroll area. | `blur-ramp` |
| [Noise Overlay](https://pixikit.com/r/noise-overlay.json) | Animated film grain laid over a section or the whole page, with optional dust, scratches, scanlines and projector flicker. | `noise-overlay` |
| [Expand Frame](https://pixikit.com/r/expand-frame.json) | A framed image or video that opens up to full bleed as you scroll: the title lifts away, the media eases back from its zoom, and overlay content fades in once it fills the stage. | `expand-frame` |
| [Cube Grid](https://pixikit.com/r/cube-grid.json) | A grid of 3D cubes that turn to face the pointer, spin when it sweeps past, ripple with light on a click and drift in a slow wave on their own. | `cube-grid` |
| [Guide Lines](https://pixikit.com/r/guide-lines.json) | Thin layout lines that frame a section, with a small dot at every crossing. Two rails run down the page and horizontal rules cross them. | `guide-lines` |
| [Fling Letters](https://pixikit.com/r/fling-letters.json) | A line of text whose letters fly off when the pointer touches them, each with its own throw and spin, then drop back into place after a pause. | `fling-letters` |
| [Flip Letters](https://pixikit.com/r/flip-letters.json) | Text whose letters roll over in 3D when hovered, one after another, each turning up a fresh copy of itself, with an optional blur while it turns. | `flip-letters` |
| [Before After](https://pixikit.com/r/before-after.json) | Splits two photos with a draggable divider that slides on with inertia, follows the pointer on hover, sweeps gently while idle and works from the keyboard. | `before-after` |
| [Word Peek](https://pixikit.com/r/word-peek.json) | Turns chosen words in a sentence into triggers that pop a tilting picture card beside them on hover, keyboard focus or tap. | `word-peek` |
| [Tone Columns](https://pixikit.com/r/tone-columns.json) | Columns of a soft gradient that slide against each other in a mirrored wave. | `tone-columns` |
| [Block Focus](https://pixikit.com/r/block-focus.json) | A photo drawn as square blocks that sharpen, or break up, in a soft area that trails the pointer, with an idle cursor that wanders over it on its own. | `block-focus` |
| [Wash Bleed](https://pixikit.com/r/wash-bleed.json) | Two colors bleeding into each other like wet watercolor, with fine rippled edges that drift and warp. | `wash-bleed` |
| [Dawn Lines](https://pixikit.com/r/dawn-lines.json) | Thin lines of light lift off a glowing horizon and fade as they climb, with fine sparks drifting between them. The column under the pointer rises faster and a click launches a volley. | `dawn-lines` |
| [Tendril Pulse](https://pixikit.com/r/tendril-pulse.json) | A slow web of glowing tendrils: soft veins of haze wrap around large cells, and where veins meet they flare into thin hot filaments that keep shifting. | `tendril-pulse` |
| [Pebble Grid](https://pixikit.com/r/pebble-grid.json) | A grid of soft rounded squares that swell and shrink in turn, their phase winding around a centre so the pattern keeps folding into itself. Colour layers split the rings into fringes. | `pebble-grid` |
| [Reed Glass](https://pixikit.com/r/reed-glass.json) | An image seen through slanted fluted glass whose reeds slide slowly across it. | `reed-glass` |
| [Pole Trails](https://pixikit.com/r/pole-trails.json) | Star trails turning around a common center: one arc per ring, in three tones of one color. | `pole-trails` |
| [Haze Tube](https://pixikit.com/r/haze-tube.json) | A twisting tube of streaked haze, pinched in the middle, with dust drifting along it. | `haze-tube` |
| [Dot Bands](https://pixikit.com/r/dot-bands.json) | Diagonal bands of dots, dense in the middle and loose at the rim, that twinkle between faint, ring and solid and light up near the pointer. | `dot-bands` |
| [Gloss Sphere](https://pixikit.com/r/gloss-sphere.json) | A glossy glass-like ball with a slow swirl turning inside it. | `gloss-sphere` |
| [Spring Tail](https://pixikit.com/r/spring-tail.json) | A soft, springy tail follows the pointer, swings out when it turns and snaps back when it stops. | `spring-tail` |
| [Route Text](https://pixikit.com/r/route-text.json) | Text that flows along a curved SVG path in a loop. Pick a ready-made ellipse, circle or wave, or pass your own path data. | `route-text` |
| [Quiet Rings](https://pixikit.com/r/quiet-rings.json) | Thin concentric rings that spread out from a centre point, fading as they travel and following the pointer when you let them. | `quiet-rings` |
| [Color Swells](https://pixikit.com/r/color-swells.json) | Smooth, flowing swells of colour: two hues folded into liquid bands that drift and curl. | `color-swells` |
| [Fan Pulses](https://pixikit.com/r/fan-pulses.json) | Pulses of light fall down a fan of thin rays that bend outward as they drop, each with a fading trail. | `fan-pulses` |
| [Shade Columns](https://pixikit.com/r/shade-columns.json) | Vertical columns of shifting light and shadow with a fine stippled edge. Each column swells and fades on its own noise. | `shade-columns` |
| [Dusk Strands](https://pixikit.com/r/dusk-strands.json) | Soft glowing strands sweeping across the frame in a twilight haze, with a warm pulse of light running along each one. | `dusk-strands` |
| [Twinkle Tiles](https://pixikit.com/r/twinkle-tiles.json) | A grid of small squares that quietly twinkle, thickest on one side and thinning out toward the other. | `twinkle-tiles` |
| [Nudge Grid](https://pixikit.com/r/nudge-grid.json) | A grid of tiny coloured shapes that swell and turn under the pointer, with a ring of swelling that rolls out from every click. | `nudge-grid` |
| [Bead Shift](https://pixikit.com/r/bead-shift.json) | A field of glowing, grainy beads that swell, thin out and shift across a warped grid. | `bead-shift` |
| [Tile Screen](https://pixikit.com/r/tile-screen.json) | A tiled mosaic seen over a moving wave of colour or over a video of your own. | `tile-screen` |
| [Star Fountain](https://pixikit.com/r/star-fountain.json) | A fountain of stars streaming up and out from a point at the bottom of the frame, over a soft flower of light, in two layers with a slow wobble. | `star-fountain` |
| [Sparkle Tunnel](https://pixikit.com/r/sparkle-tunnel.json) | A glittering starfield warp tunnel: sparkles streak out from a vanishing point, with turbulence that swirls the tunnel. | `sparkle-tunnel` |
| [Jump Streaks](https://pixikit.com/r/jump-streaks.json) | A hyperspace jump: glowing streaks of stars rush out from the centre in three colours. Holding a click or touch compresses the tunnel. | `jump-streaks` |
| [Floor Grid](https://pixikit.com/r/floor-grid.json) | An endless grid floor that scrolls toward a hazy horizon, with a bendable curve and a tilt of the view. | `floor-grid` |
| [Streak Sweep](https://pixikit.com/r/streak-sweep.json) | Soft, grainy streaks of colour sweeping across the frame and twisting into a warp around the centre, which the pointer can bend. | `streak-sweep` |
| [Mote Whirlpool](https://pixikit.com/r/mote-whirlpool.json) | A funnel of concentric rings and fine motes spinning down into a whirlpool, with a pointer that tips the tunnel. | `mote-whirlpool` |
| [Char Swells](https://pixikit.com/r/char-swells.json) | Rolling waves drawn in ASCII characters: a flowing noise field mapped onto a ramp of characters that swells under the pointer. It can also render a video as ASCII. | `char-swells` |
| [Stained Tiles](https://pixikit.com/r/stained-tiles.json) | A shimmering wall of glass tiles, each bending a field of drifting colour bands so no two tiles show the same swirl. | `stained-tiles` |
| [Cell Swarm](https://pixikit.com/r/cell-swarm.json) | A grid of small cells that flicker on and off like machines starting and stopping. Content can sit in the middle, the cells stepping aside around it, and a click sends a bright wave rolling across the grid. | `cell-swarm` |
| [Ring Dot Cursor](https://pixikit.com/r/ring-dot-cursor.json) | A ring and dot cursor on springs; the ring stretches around hovered targets and can show an image inside. | `ring-dot-cursor` |
| [Dot Turbine](https://pixikit.com/r/dot-turbine.json) | A wind turbine drawn in glowing dots. Its rotor turns all the time, spins faster under the pointer, and a click sends a gust that whips it round before it coasts back to its own pace. | `dot-turbine` |
| [Dot Panel](https://pixikit.com/r/dot-panel.json) | A solar panel on a post, drawn in glowing dots. It turns through the day on its own, follows the pointer as if the pointer were the sun, and a click sends a glint sweeping across its cells. | `dot-panel` |
| [Dot Battery](https://pixikit.com/r/dot-battery.json) | A battery cell drawn in glowing dots, split into bands. Its charge glows from the bottom up to its level, fills to full under the pointer, and a click drains it and lets it charge back up band by band. | `dot-battery` |
| [Dot House](https://pixikit.com/r/dot-house.json) | A small house drawn in glowing dots. Its windows switch on and off like a home people live in, all light up under the pointer, and a click puts the lights out and brings them back one window at a time. | `dot-house` |
| [Hatch Tail](https://pixikit.com/r/hatch-tail.json) | A pointer trail drawn as a fading field of ordered-dither cells. | `hatch-tail` |
| [Wire Fold](https://pixikit.com/r/wire-fold.json) | A flat net of six squares drawn in lines that folds up into a cube, side by side and the lid last, then opens flat again. Back faces turn dotted once it closes and the base corners carry accent markers. | `wire-fold` |
| [Wire Crate](https://pixikit.com/r/wire-crate.json) | A crate drawn in lines. Its lid swings open on a back hinge and a small cube rises out, turning as it climbs, then sinks back and the lid shuts. Faces turned away are dotted and the cube carries accent markers on its outline. | `wire-crate` |
| [Wire Gimbal](https://pixikit.com/r/wire-gimbal.json) | A gimbal drawn in lines: nested rings, each turning on the axis its parent holds it by, with accent markers at the pivots and a small core in the middle. The rings speed up under the pointer, and a click swings them all back into one plane before they drift apart again. | `wire-gimbal` |
| [Float Ring](https://pixikit.com/r/float-ring.json) | Small nodes drift around an ellipse with a chip in the middle. Left-hand nodes are circles and right-hand nodes hexagons, each with an icon. Labels pop up now and then, a click on the chip makes every node pulse outward, and on first view the nodes fly in along the ring. | `float-ring` |
| [Pulse Pipeline](https://pixikit.com/r/pulse-pipeline.json) | Three panels of small cells joined by right-angle wires. A glowing pulse travels from panel to panel, and when it arrives that panel lights its cells one by one in reading order, until the last one is full and the loop starts again. Under a narrow box the panels stack and the wires turn down. | `pulse-pipeline` |
| [Glyph Map](https://pixikit.com/r/glyph-map.json) | A world map made of small mixed glyphs (dots, squares, diamonds, hexagons, forks and rings) on a grid, grey and slowly twinkling. Region labels pop in one after another with a burst of same-coloured glyphs around the spot, and an optional set of routes draws from spot to spot with rings pulsing at the nodes. | `glyph-map` |
| [Rack Fill](https://pixikit.com/r/rack-fill.json) | Lanes of racks fed by dotted lines. Small items stream in from the left and light a slot each as they arrive; a full row glows, empties to the right in a bright streak and starts over, while a counter, a queued count and a progress bar keep score underneath. | `rack-fill` |
| [Glyph Scatter](https://pixikit.com/r/glyph-scatter.json) | A loose field of small line glyphs (cube, hexagon, diamond, square, asterisk, fork, reticle), mostly grey with a few in an accent colour, around content in the middle. A new seed blurs the old glyphs away and scatters new ones in with a stagger in the current accent. | `glyph-scatter` |
| [Live Sparkline](https://pixikit.com/r/live-sparkline.json) | A small live chart for a dark card: a step line that scrolls left as new points arrive, a pill with the latest value and a pulsing live dot. Smooth line and soft fill are options, and it stays still for people who prefer reduced motion. | `live-sparkline` |
| [Print Swell](https://pixikit.com/r/print-swell.json) | A grid of halftone dots whose size follows a drifting noise field, so soft swells ripple across it. | `print-swell` |
| [Name Tag Cursor](https://pixikit.com/r/name-tag-cursor.json) | A pointer that replaces the real one: an arrow that follows on springs, turns toward where it is heading and carries a name tag that trails a little behind, like a live collaborator. | `name-tag-cursor` |
| [Char Tail](https://pixikit.com/r/char-tail.json) | A trail of characters painted on a grid behind the pointer: cells light up under it, each showing one of your characters, and vanish after a moment, with optional glow and colour splitting. | `char-tail` |
| [Snow Drift](https://pixikit.com/r/snow-drift.json) | Falling snow that piles up on the cards, fields and buttons inside it. Sweep the pointer through a drift to plough it, roll a snowball, then grab it, throw it or stack three into a snowman. | `snow-drift` |

</details>

<details>
<summary><strong>Components</strong> (118)</summary>

| Item | What | Name |
| :-- | :-- | :-- |
| [Rolling Number](https://pixikit.com/r/rolling-number.json) | A number that rolls like an odometer: only the digits that change move, up or down, in any language. | `rolling-number` |
| [Status dot](https://pixikit.com/r/status-dot.json) | A colored dot and a word: someone's or something's state at a glance. | `status-dot` |
| [Word Rotator](https://pixikit.com/r/word-rotator.json) | A word in a headline that swaps with a soft blur; the slot grows to fit each word and a word can carry an icon. | `word-rotator` |
| [Flip Tiles](https://pixikit.com/r/flip-tiles.json) | Tiles on a grid that turn over like a coin, every few seconds and on a click, to show an item not yet on screen. | `flip-tiles` |
| [Marquee](https://pixikit.com/r/marquee.json) | An endless strip that drifts left, right, up or down, pauses on hover, fades at the edges and can be dragged. | `marquee` |
| [Countdown](https://pixikit.com/r/countdown.json) | Days, hours, minutes and seconds to a date in tiles, each digit rolling like an odometer as it changes. | `countdown` |
| [Copy Command](https://pixikit.com/r/copy-command.json) | A command line with a copy button that springs into a check, with optional tabs for each package manager. | `copy-command` |
| [Terminal](https://pixikit.com/r/terminal.json) | A window that types a command, then prints its output line by line, once or on a loop. | `terminal` |
| [Tour Tabs](https://pixikit.com/r/tour-tabs.json) | Tabs that move on by themselves while the open tab's line fills. A click or a key press hands control to the visitor. | `tour-tabs` |
| [Band Slider](https://pixikit.com/r/band-slider.json) | A range slider whose track is split into bands, each an equal share; the active band is filled. Works with keys and right to left. | `band-slider` |
| [Time Scrubber](https://pixikit.com/r/time-scrubber.json) | A timeline you scrub with the pointer or the keys, reading the exact moment under the cursor. Good for backups, history and video. | `time-scrubber` |
| [Morphing Header](https://pixikit.com/r/morphing-header.json) | A sticky header: a full-width transparent bar at the top that becomes a floating, blurred pill once the page scrolls. | `morphing-header` |
| [Avatar Stack](https://pixikit.com/r/avatar-stack.json) | Overlapping round items that lift on hover with an instant tooltip, an optional copy action and a "+N" for the rest. | `avatar-stack` |
| [Demo Cursor](https://pixikit.com/r/demo-cursor.json) | A pretend pointer that glides between targets in a scene and presses them, with the useStory timeline hook that plays a product demo once it is on screen. | `demo-cursor` |
| [Prop Controls](https://pixikit.com/r/prop-controls.json) | A panel of hand-written controls driven by a schema: a ruler slider, colour, colour list, select, switch and text, for any demo or playground page. | `prop-controls` |
| [Torch Card](https://pixikit.com/r/torch-card.json) | A card lit by a soft spotlight that follows the pointer, catches its edge and reaches nearby cards. | `torch-card` |
| [Lean Card](https://pixikit.com/r/lean-card.json) | A photo card that tilts in 3D toward the cursor with glare, a shifting shadow, floating layers, a caption tag that follows the pointer and a back side it flips to on click. | `lean-card` |
| [Pixel Bloom Card](https://pixikit.com/r/pixel-bloom-card.json) | A card whose surface fills with twinkling pixels in a wave on hover, with a cursor spotlight, a soft glow and a ripple on click. | `pixel-bloom-card` |
| [Tear Card](https://pixikit.com/r/tear-card.json) | An image card whose edges fray and tear apart as the pointer moves, while the card drifts and tilts after it, then pulls itself back together. | `tear-card` |
| [Mirror Card](https://pixikit.com/r/mirror-card.json) | A brushed metal ID card that mirrors a soft studio, a video or the camera, with a light band that sweeps across it as it tilts toward the cursor. | `mirror-card` |
| [Edge Glow](https://pixikit.com/r/edge-glow.json) | A card whose border lights up with a colored mesh gradient and an outer glow in the direction of the pointer as it nears the edge. | `edge-glow` |
| [Glass Pane](https://pixikit.com/r/glass-pane.json) | A pane of glass that bends and splits the light of whatever is behind it at its edges, with a calm center for content. | `glass-pane` |
| [Paper Folder](https://pixikit.com/r/paper-folder.json) | A folder that teases its pages on hover and opens on click: the flap drops, the pages spread out, and each one can be dragged out, dropped back or brought up close. | `paper-folder` |
| [Card Stack](https://pixikit.com/r/card-stack.json) | A stack of cards you can drag, flick or click through: the top card leans in 3D as it is dragged and slides to the back once it passes the threshold. | `card-stack` |
| [Card Shuffle](https://pixikit.com/r/card-shuffle.json) | A slanted stack of cards receding into depth: on a timer, a drag or a click the front card drops away and returns at the back while the others step forward. | `card-shuffle` |
| [Magnify Dock](https://pixikit.com/r/magnify-dock.json) | A macOS-style dock: icons swell under the pointer on a spring, hop when clicked, and carry labels, open-app dots, badges and right-click menus. | `magnify-dock` |
| [Goo Tabs](https://pixikit.com/r/goo-tabs.json) | A pill nav whose active pill breaks into droplets that fly to the picked item and melt back into a wobbling pill. | `goo-tabs` |
| [Capsule Nav](https://pixikit.com/r/capsule-nav.json) | A logo bubble and a bar of pill links: a circle rises through the hovered pill as its label rolls over, or one pill glides between items, and a dot marks the current page. | `capsule-nav` |
| [Unfold Nav](https://pixikit.com/r/unfold-nav.json) | A frosted bar with a menu button, a centered logo and a call to action that springs open into cards of links, arriving one after another. | `unfold-nav` |
| [Pop Menu](https://pixikit.com/r/pop-menu.json) | A logo bubble and a round menu button that open an overlay of big tilted pill links, popping in one after another and taking their own color on hover. | `pop-menu` |
| [Band Menu](https://pixikit.com/r/band-menu.json) | A tall list of large links with one liquid band that glides to the row under the pointer, stretching as it moves, and scrolls a marquee of words and pictures inside it. | `band-menu` |
| [Tick Rail](https://pixikit.com/r/tick-rail.json) | A numbered index with marker lines: entries near the pointer slide out, lengthen their line and take the accent color in a soft wave, and the picked one stays out. | `tick-rail` |
| [Step Flow](https://pixikit.com/r/step-flow.json) | A multi-step flow in a frosted panel: a row of numbered steps with a pill that slides to the active one, content that slides or fades while the height animates, and Back and Continue buttons. | `step-flow` |
| [Stretch Slider](https://pixikit.com/r/stretch-slider.json) | A range slider whose track thickens when active, stretches like rubber when pulled past an end and wobbles back. Icons, ticks, a handle, a value bubble and a vertical layout are options. | `stretch-slider` |
| [Pick Wheel](https://pixikit.com/r/pick-wheel.json) | A picker whose options sit on a wheel curving around one edge: the middle one is sharp and bright, the rest tilt, blur and fade away. Scroll, drag, click or use the arrow keys. | `pick-wheel` |
| [Arc Input](https://pixikit.com/r/arc-input.json) | A text field bent into an arch: the bar, the typed text, the caret and the submit button all follow the same curve. | `arc-input` |
| [Carousel](https://pixikit.com/r/carousel.json) | A card carousel you can drag, fling, scroll sideways or step through with keys, with five transitions, three indicators, arrows, loop and autoplay. | `carousel` |
| [Arc Gallery](https://pixikit.com/r/arc-gallery.json) | Image cards on an arc that you drag, scroll or step through: they ripple as they move, snap to the nearest card and open to the full image. | `arc-gallery` |
| [Masonry](https://pixikit.com/r/masonry.json) | A masonry grid whose tiles spring into place as they scroll into view, zoom on hover, reorder by drag and open in a lightbox. | `masonry` |
| [Tint Grid](https://pixikit.com/r/tint-grid.json) | A grid of image cards drained of color: a spotlight that trails the cursor brings the color back and lights each card's border and glow in its accent. | `tint-grid` |
| [Expand Strips](https://pixikit.com/r/expand-strips.json) | A row of image panels: the hovered, focused or tapped one opens wide and shows its caption while the rest narrow, tilt and lose their color. | `expand-strips` |
| [Stage Carousel](https://pixikit.com/r/stage-carousel.json) | A stack of image cards receding into depth: the front card leaves toward the viewer and the next comes forward, by arrows, dots, drag, wheel or keys. | `stage-carousel` |
| [Pin Stack](https://pixikit.com/r/pin-stack.json) | Cards that pin and pile up as you scroll: each buried card shrinks, dims and settles under the next, with smooth wheel scrolling and optional snap. | `pin-stack` |
| [Live List](https://pixikit.com/r/live-list.json) | A scrolling list whose rows pop, slide or fade in as they come into view, with hover and keyboard selection, edge fades and a framed panel. | `live-list` |
| [Tilt Wall](https://pixikit.com/r/tilt-wall.json) | A tilted 3D wall of image tiles whose columns drift past each other; it leans toward the pointer and the hovered tile lifts and lights up. | `tilt-wall` |
| [Fluid Button](https://pixikit.com/r/fluid-button.json) | A pill button whose fill is a handful of blurred colours that never stop drifting. On hover a fill pulls back to a thin moving rim, and a rim floods into a full fill. | `fluid-button` |
| [Gradient Badge](https://pixikit.com/r/gradient-badge.json) | A small pill label filled with soft colours that keep wandering under the text. For the "New" mark beside a menu item or a list row. | `gradient-badge` |
| [Segmented Control](https://pixikit.com/r/segmented-control.json) | A row of options with a pill that slides and resizes to the one you pick. Arrow keys move the choice. | `segmented-control` |
| [Plus Accordion](https://pixikit.com/r/plus-accordion.json) | A list of questions that open in place. The plus at the end of each row turns into a minus while the answer grows open, and several rows can stay open. | `plus-accordion` |
| [Icon Cell](https://pixikit.com/r/icon-cell.json) | A square cell for an icon or asset picker. Hover lights the cell, marks its four corners with dots and brings up a small tag and an add button in the corner. | `icon-cell` |
| [Comparison Table](https://pixikit.com/r/comparison-table.json) | A plan comparison table. A header of plan names sits over grouped, rounded boxes of feature rows, each cell a tick, a cross or a short value. | `comparison-table` |
| [Logo Grid](https://pixikit.com/r/logo-grid.json) | A grid of logos, each sitting on a soft glow of itself. On hover the logo lifts off the glow, grows and tilts toward the pointer while its name brightens. | `logo-grid` |
| [Site Navbar](https://pixikit.com/r/site-navbar.json) | A site header: brand with a small tag, links that dim until hovered, a thin marker that slides under the current link, dropdowns that drop in on hover, two buttons, and a folding menu on narrow widths. | `site-navbar` |
| [Coin Stack](https://pixikit.com/r/coin-stack.json) | A tilted stack of discs that cycles through your images: the discs above the active one lift to show it, then the stack settles and starts again. | `coin-stack` |
| [Ring Orbits](https://pixikit.com/r/ring-orbits.json) | Rings of round images orbiting a centre: each ring turns on its own dashed path, the images stay upright, and outer rings can fade and blur away. | `ring-orbits` |
| [Button](https://pixikit.com/r/button.json) | A button with five variants, four sizes, icon slots and a loading state that keeps its width. | `button` |
| [Badge](https://pixikit.com/r/badge.json) | A small label for a status, a count or a tag, with tones, a pulsing dot and a remove button. | `badge` |
| [Avatar](https://pixikit.com/r/avatar.json) | A picture that falls back to initials on a tint picked from the name, with a presence dot. | `avatar` |
| [Card](https://pixikit.com/r/card.json) | A framed surface with an optional header and footer, a muted well tone and a hover lift. | `card` |
| [Divider](https://pixikit.com/r/divider.json) | A line between sections or items, with an optional label or button on it. | `divider` |
| [Progress](https://pixikit.com/r/progress.json) | A progress bar that counts with its fill, slides when the value is unknown and can name its stages. | `progress` |
| [Field](https://pixikit.com/r/field.json) | A text input that covers the whole family through props: floating, inset or hidden labels, hint, error, add-ons, clear, password reveal, count and shortcut, on a native input. | `field` |
| [Checkbox](https://pixikit.com/r/checkbox.json) | A native checkbox whose check draws itself and whose dash marks a mixed state, with a label, a description and a group with select all. | `checkbox` |
| [Radio](https://pixikit.com/r/radio.json) | A single choice out of a few on native radios, with descriptions, a dot that springs in and a ring that changes colour. | `radio` |
| [Switch](https://pixikit.com/r/switch.json) | A native switch whose thumb slides on a light spring and stretches while pressed, with optional icons and a pending state for settings that save to a server. | `switch` |
| [Popover](https://pixikit.com/r/popover.json) | A panel anchored to a trigger. It scales out from the side it opens on, flips and shifts to stay in view, closes on Escape or an outside click, and can trap focus when modal. | `popover` |
| [Tooltip](https://pixikit.com/r/tooltip.json) | A short label for an element. It opens on hover and keyboard focus, waits a beat the first time and not between neighbours, and closes on Escape, leave and blur. | `tooltip` |
| [Menu](https://pixikit.com/r/menu.json) | An action menu on a trigger button. Arrow keys, Home, End and typing move a soft highlight that slides between rows; Escape closes and returns focus to the trigger. | `menu` |
| [Dialog](https://pixikit.com/r/dialog.json) | A centred modal with a fading backdrop. It traps focus, locks page scroll, returns focus on close, and docks to the bottom as a sheet when its container is narrow. | `dialog` |
| [Command](https://pixikit.com/r/command.json) | A searchable list of commands in groups, alone or in a dialog: typing filters and highlights the match, a highlight slides between rows, shortcuts show as keycaps, and a hotkey opens it from anywhere. | `command` |
| [Sheet](https://pixikit.com/r/sheet.json) | A panel that slides in from an edge with a scrolling body and a sticky footer. A drag toward the edge moves it and closes it past a third of its size or on a flick. | `sheet` |
| [Dot Frame](https://pixikit.com/r/dot-frame.json) | A box whose border is rows of dots; on hover or focus a wave of solid dots runs around it. | `dot-frame` |
| [Spinner](https://pixikit.com/r/spinner.json) | A loading indicator for buttons, rows and inline busy states: a spinning arc with a fading tail that draws in the current text colour. | `spinner` |
| [Kbd](https://pixikit.com/r/kbd.json) | A keyboard key or shortcut drawn as a small keycap that fits inline in text, tooltips and menu rows. Mod becomes Command on Apple systems and Ctrl elsewhere. | `kbd` |
| [Textarea](https://pixikit.com/r/textarea.json) | A multi-line text input in the Field family: label styles, hint, error, success, a character count and optional growth from a minimum to a maximum number of rows. | `textarea` |
| [Select](https://pixikit.com/r/select.json) | Picks one option from a list as a form field: a custom list with icons, descriptions and groups and a sliding highlight, or a styled native select with the same look. | `select` |
| [Shear Carousel](https://pixikit.com/r/shear-carousel.json) | A row of photo cards that shear sideways as they slide: the card in the middle faces you while the rest turn away in steps. | `shear-carousel` |
| [Somersault Carousel](https://pixikit.com/r/somersault-carousel.json) | Square photo cards on a falling diagonal that tumble end over end as the carousel advances: each step turns the card and drops it a place. | `somersault-carousel` |
| [Grow Cards](https://pixikit.com/r/grow-cards.json) | A row of photo cards where a click grows the card into a centred modal over a tinted backdrop, and closing shrinks it back into its place. | `grow-cards` |
| [Layer Shift Cards](https://pixikit.com/r/layer-shift-cards.json) | A stack of photo cards that spreads into layers at different depths when the pointer enters and shifts with it, then gathers back into the stack when it leaves. | `layer-shift-cards` |
| [Bobbing Tags](https://pixikit.com/r/bobbing-tags.json) | Labeled pills that drop in on springs, some swinging from a corner, then drift on springs toward the pointer at different depths. | `bobbing-tags` |
| [Load Screens](https://pixikit.com/r/load-screens.json) | Loading screens in five styles: stairs, a percentage counter, a circle, a slide and a curtain, each running for a set time and then leaving to show the content beneath. | `load-screens` |
| [Bulge Card](https://pixikit.com/r/bulge-card.json) | An image card, drawn in WebGL, that swells under the cursor like a lens: the bulge follows the pointer with a soft lag and eases in and out as you enter and leave. | `bulge-card` |
| [Trend Line](https://pixikit.com/r/trend-line.json) | A smooth animated line graph: it draws itself, with optional grid, dots, a soft fill and a tooltip that can show the change from the previous point. | `trend-line` |
| [Hub Pulses](https://pixikit.com/r/hub-pulses.json) | A hub with lines out to evenly spaced nodes: a pulse of light runs down every line, the nodes flash as it lands and a glow breathes out of the hub. | `hub-pulses` |
| [Doc Converter](https://pixikit.com/r/doc-converter.json) | Documents scroll toward a glowing axis and are cut by it; as each one crosses, a spray of colored particles flies out and a tagged result card fans out on the other side. | `doc-converter` |
| [Book Turn](https://pixikit.com/r/book-turn.json) | A stack of leaves like a book: click, hover or drag a leaf to turn it through 180 degrees while the book slides to centre the open spread. | `book-turn` |
| [Table](https://pixikit.com/r/table.json) | A semantic data table: columns and rows, two densities, a header that stays in view, clickable rows with keyboard focus and rows that stack on narrow screens. | `table` |
| [Pagination](https://pixikit.com/r/pagination.json) | Page links for a list: a window of page numbers around the current one, ellipses for what is skipped, previous and next buttons, and a compact form that takes over on a narrow container. | `pagination` |
| [Calendar](https://pixikit.com/r/calendar.json) | A month grid for picking a date or a date range: one or two months, today marked, disabled dates, a range with a hover preview, keyboard movement and a slide between months. | `calendar` |
| [Chart](https://pixikit.com/r/chart.json) | Bar, line and area charts drawn as plain SVG: grid, ticks, a legend for several series, stacking, smooth curves and a tooltip that follows the pointer or the arrow keys. | `chart` |
| [Color picker](https://pixikit.com/r/color-picker.json) | Picks a color as hex: a saturation and brightness area, a hue slider, optional opacity, a hex field and preset swatches, opened from a field box or a small swatch button. | `color-picker` |
| [Date and time input](https://pixikit.com/r/date-input.json) | Picks a date, a date and time, or a time as a form field: a box or a compact button that opens a calendar and a time row, with a min and max, a Clear button and an ISO value. | `date-input` |
| [Money field](https://pixikit.com/r/money-field.json) | An amount input with a searchable currency picker beside it: the number formats for the locale as you type and the cursor stays where it was, with a min and max, negative amounts on or off, and a hint and error like the other inputs. | `money-field` |
| [Glide Grid](https://pixikit.com/r/glide-grid.json) | A large grid of images you drag around with momentum, a soft resistance at the edges and a wheel that glides it, with tiles that pop in from the middle. | `glide-grid` |
| [Ambient Carousel](https://pixikit.com/r/ambient-carousel.json) | A coverflow-style 3D carousel of cards that tilt and shrink away from the middle, with a soft glow behind it that takes its color from the card in front. | `ambient-carousel` |
| [Offset Carousel](https://pixikit.com/r/offset-carousel.json) | A draggable row of tall photos whose pictures slide against their frames as they cross the view, with wheel, drag, drift and a progress bar. | `offset-carousel` |
| [Card Ring](https://pixikit.com/r/card-ring.json) | A ring of cards that turns in the plane of the page, each card leaning outward along the circle; it drifts on its own and can be dragged or wheeled with a little inertia. | `card-ring` |
| [Deck Fan](https://pixikit.com/r/deck-fan.json) | A fan of photo cards hung from an invisible circle: hover or focus lifts one card along its own axis and pushes its neighbours aside on a spring. | `deck-fan` |
| [Bank Card](https://pixikit.com/r/bank-card.json) | A bank card that tilts in 3D toward the pointer with a moving shine and floating print, flips to its back on click, and can hide its details behind a button. | `bank-card` |
| [Skeleton](https://pixikit.com/r/skeleton.json) | A loading placeholder in three shapes whose shimmer is shared by every skeleton on the page. | `skeleton` |
| [Toast](https://pixikit.com/r/toast.json) | Short messages from anywhere with toast(): success, error, info, promise and action, stacked at one edge. | `toast` |
| [Banner](https://pixikit.com/r/banner.json) | A strip pinned to the top of the window for a notice or a warning. Banners stack and write their total height to --sticky-top. | `banner` |
| [Copy Button](https://pixikit.com/r/copy-button.json) | A button that copies a value and confirms it: the copy icon turns into a check and back, icon only or with a label. | `copy-button` |
| [Collapsible](https://pixikit.com/r/collapsible.json) | One section that opens and closes, with a height that animates without a jump and a chevron that turns. | `collapsible` |
| [Wheel Gallery](https://pixikit.com/r/wheel-gallery.json) | Pictures set evenly on a full circle that you drag and throw: it coasts to a stop, can turn on its own, and a click brings one picture forward while the rest blur. | `wheel-gallery` |
| [Share Ring](https://pixikit.com/r/share-ring.json) | A ring or pie chart: slices sweep in one after another as it scrolls into view, the total counts up in the hole, and hovering a slice or a legend row brings it forward with its value. | `share-ring` |
| [Rich Text Editor](https://pixikit.com/r/rich-text-editor.json) | A block-based rich text editor: headings, lists, checklists, quotes, code, images, tables and dividers, with bold, italic, underline, strike, code and links. A slash menu inserts blocks, a floating toolbar formats the selection, a handle reorders blocks, and the content is JSON with Markdown and HTML in and out. | `rich-text-editor` |
| [Split Bar](https://pixikit.com/r/split-bar.json) | One bar shared out between named parts with a fixed total: drag the dividers, lock a part, set a minimum and maximum shown as marks on the bar, and type an amount in the legend. A readout shows what is left to assign. | `split-bar` |
| [Sparkline](https://pixikit.com/r/sparkline.json) | A bare mini trend line for a table cell or a stat: no axes, no padding, no tooltip. It turns green or red from the direction of the data, and can add a soft fill, an end dot and a one-time draw. | `sparkline` |
| [Meter List](https://pixikit.com/r/meter-list.json) | Ranked rows with an icon or flag, a label, a proportional bar, a value and an optional share. The bars grow in once, rows can be links, a long list folds behind Show all, and an empty list says so. | `meter-list` |
| [Check List](https://pixikit.com/r/check-list.json) | A list of marked statements. Each one has a label, an optional second line, a check, a cross or a bullet and an optional icon of its own. Screen readers hear the state in words, so it never rests on colour alone. It comes in three sizes and spreads into columns that fold away on a narrow container. | `check-list` |
| [Scroll Area](https://pixikit.com/r/scroll-area.json) | A scroll container with a thin overlay scrollbar in place of the browser one. The content scrolls natively, so wheel, touch, keyboard, focus and find-in-page keep working; the thumb drags, the track pages, and the bar fades in on hover or while scrolling. | `scroll-area` |
| [Number Stepper](https://pixikit.com/r/number-stepper.json) | A number with a minus and a plus button: press, type or use the arrow keys. It stays between its limits and each button turns off at its end. | `number-stepper` |
| [Year Chart](https://pixikit.com/r/year-chart.json) | A year of days as a grid of weeks, shaded by count. Months and weekdays are labelled, a tooltip gives the count and the full date, chosen days can carry a node such as a gem, and a narrow container shows only the last weeks. | `year-chart` |
| [Tab Bar](https://pixikit.com/r/tab-bar.json) | The bottom bar of a phone layout: destinations with a bar that glides to the open one, number badges, a blurred background that respects the safe area, and an optional raised round action in the middle. | `tab-bar` |
| [Forecast Chart](https://pixikit.com/r/forecast-chart.json) | A line of what happened up to today and a dashed line after it, with a shaded range that widens, a Today marker, labelled points, a line for a target and a tooltip that follows the pointer or the arrow keys. A narrow container draws it shorter with fewer labels. | `forecast-chart` |
| [Shot frame](https://pixikit.com/r/shot-frame.json) | Real UI shown as a scaled picture inside a box: choose the part with zoom and offset, and it never adds page width. | `shot-frame` |

</details>

<details>
<summary><strong>Application blocks</strong> (18)</summary>

| Item | What | Name |
| :-- | :-- | :-- |
| [Choice Cards](https://pixikit.com/r/choice-cards.json) | One choice out of a few, as cards. A frame slides to the card you pick, a check draws itself, and it works as a radio group in a form. | `choice-cards` |
| [Glide Tabs](https://pixikit.com/r/glide-tabs.json) | Tabs with a marker that glides to the open one. Arrow keys move between them, a long row scrolls with faded edges or folds into a More menu, and each panel slides in from the side its tab is on. | `glide-tabs` |
| [Link Cards](https://pixikit.com/r/link-cards.json) | A grid of cards that link to pages, for section index pages. Cards can take their title and icon from a page map, show a badge, point outside, or sit disabled; the icon lifts and an arrow slides in on hover. | `link-cards` |
| [Page Masthead](https://pixikit.com/r/page-masthead.json) | The top of a page: breadcrumbs, title, status, meta, actions and tabs. Actions that do not fit move into a More menu, and a sticky masthead condenses into a slim bar once the page scrolls past it. | `page-masthead` |
| [Pulse Stats](https://pixikit.com/r/pulse-stats.json) | Headline figures that count to their value, show the change from the period before in words and colour, and draw a small chart you can read point by point. | `pulse-stats` |
| [Rail Shell](https://pixikit.com/r/rail-shell.json) | A sidebar app frame. The sidebar narrows to an icon rail with tooltips, one highlight glides between the links, and on a narrow frame the sidebar opens as a drawer. | `rail-shell` |
| [Side Sheet](https://pixikit.com/r/side-sheet.json) | A sheet for creating or editing something. It wraps its fields in a real form, shows the submit as a spinner then a drawn check, asks before discarding changes, and can add tabs with a sliding marker or steps that slide sideways. | `side-sheet` |
| [Signal Alert](https://pixikit.com/r/signal-alert.json) | An inline message with five tones, each with its own icon shape that draws itself. It can carry a list, actions and a link, collapses when dismissed, remembers a dismissal, and can close itself on a timer. | `signal-alert` |
| [Stack List](https://pixikit.com/r/stack-list.json) | A dense one-column list for people, projects and conversations. Rows enter in a short stagger, glide to their new place when the data changes and collapse away when removed. It groups under sticky headings with a jump rail, shows presence, a badge, a few avatars and a row menu. | `stack-list` |
| [Blank Slate](https://pixikit.com/r/blank-slate.json) | An empty state with a small line drawing for each situation (empty, no results, error, offline, done) that draws itself and then idles. It takes words, up to two buttons, and starting points that lift on hover. | `blank-slate` |
| [Deck Shell](https://pixikit.com/r/deck-shell.json) | A top navigation app frame. A marker glides to the current link, links that do not fit move into a More menu, the bar can slide away on scroll, and on a narrow frame the links open as a panel under the bar. | `deck-shell` |
| [Fact Sheet](https://pixikit.com/r/fact-sheet.json) | The details of one record as label and value rows, with dates and money formatted, long notes that fold, copy buttons, files and inline editing. | `fact-sheet` |
| [Next Links](https://pixikit.com/r/next-links.json) | The foot of a docs page: a collapsible list of related pages, previous and next cards that name their section, and a last-updated row with an edit link. | `next-links` |
| [Section Bar](https://pixikit.com/r/section-bar.json) | The heading of a section or card. A title with a rolling count and a badge, tabs with a sliding marker, a search that folds into an icon when the bar is narrow, and actions that wrap under the title. | `section-bar` |
| [Setting Row](https://pixikit.com/r/setting-row.json) | One setting with its explanation and its control. A switch, button, link or small field that shows pending, success, error with Retry, an inline confirm and undo. | `setting-row` |
| [Tile Grid](https://pixikit.com/r/tile-grid.json) | A collection as cards. Tiles enter in a stagger, glide when the order changes and fade away when removed. Images fade in from a soft blur, tiles can be selected with a corner check and a Shift range, and arrow keys move between tiles in two dimensions. | `tile-grid` |
| [Trail Crumbs](https://pixikit.com/r/trail-crumbs.json) | Breadcrumbs that stay usable when the path is deep. The middle folds into a small list, and a narrow row turns into one back link. | `trail-crumbs` |
| [Verdict Dialog](https://pixikit.com/r/verdict-dialog.json) | A confirmation dialog that waits for the result. The icon draws itself, the buttons lock while the action runs, success turns the icon into a check, and a failure shakes the dialog and offers Retry. It can hold the confirm button behind a countdown and remember a Do not ask again choice. | `verdict-dialog` |

</details>

<details>
<summary><strong>Marketing blocks</strong> (30)</summary>

| Item | What | Name |
| :-- | :-- | :-- |
| [Flow Diagram](https://pixikit.com/r/diagrams-flow.json) | Nodes, curved wires and packets that travel along them, built from a list of nodes and links, with a tall layout for phones. | `diagrams-flow` |
| [Incident Chart](https://pixikit.com/r/diagrams-incident-chart.json) | A line chart that draws itself, flags a spike with a marker and a label, and sends the alert to a phone-style panel in step with it. | `diagrams-incident-chart` |
| [Product Tour](https://pixikit.com/r/demos-product-tour.json) | Steps on the left play one after another, each with its own animated screen in a dark window. A click or key press ends the tour and hands it to the visitor. | `demos-product-tour` |
| [Steps Rail](https://pixikit.com/r/demos-steps-rail.json) | Numbered steps on a rail: each node pops and lights, the rail grows to the next and its card fades up, in order, once in view. Each step can hold a small drawn screen. Runs down the left on a phone. | `demos-steps-rail` |
| [Usage Calculator](https://pixikit.com/r/pricing-usage-calculator.json) | Sliders split into price bands on one side and a rolling total on the other, for any product priced by usage. | `pricing-usage-calculator` |
| [Plan Switch](https://pixikit.com/r/pricing-plan-switch.json) | Three or four plan cards with a monthly and yearly switch: a thumb that glides and stretches, prices that roll, a featured card with a slow border sheen and checks that draw in. | `pricing-plan-switch` |
| [Comparison Lights](https://pixikit.com/r/comparison-lights.json) | A head-to-head header with your product highlighted, and rows of yes, partly, no and unknown lights for each side. | `comparison-lights` |
| [Card Rail](https://pixikit.com/r/features-card-rail.json) | A horizontal rail of feature cards that snaps as it scrolls, with arrow buttons and a mini screen on each card that a scanline sweeps on hover. | `features-card-rail` |
| [Pill Header](https://pixikit.com/r/navigation-pill-header.json) | A floating pill header that tightens and deepens its shadow on scroll, glides a highlight under its links, and unfolds its menu out of the pill on narrow widths. | `navigation-pill-header` |
| [Scene Grid](https://pixikit.com/r/bento-scene-grid.json) | An uneven grid of feature tiles with large scenes that idle in a loop and play a short beat on hover, in three layout presets. | `bento-scene-grid` |
| [Metric Bento](https://pixikit.com/r/bento-metric-bento.json) | A bento grid of number-led tiles for a by-the-numbers section: rolling numbers and small charts that draw themselves, replay on hover and can be read point by point. | `bento-metric-bento` |
| [Stream Chat](https://pixikit.com/r/illustrations-stream-chat.json) | A small self-playing scene of an assistant answering a question: the reply streams in word by word, a result card draws in, and chips switch between conversations. | `illustrations-stream-chat` |
| [Doc Scan](https://pixikit.com/r/illustrations-doc-scan.json) | A paper invoice read by a machine: a scan bar sweeps the sheet, each field gets a highlight, and its value is typed into an extracted panel with a check and a confidence meter. | `illustrations-doc-scan` |
| [Step Track](https://pixikit.com/r/steps-step-track.json) | A how-it-works section: numbered steps joined by a track line that fills as each step plays, with a small picture that animates for the active step. Click or use the arrow keys to jump. | `steps-step-track` |
| [Orbit Hub](https://pixikit.com/r/integrations-orbit-hub.json) | An integrations section: text and a button on one side, and on the other a hub with integration chips orbiting on dashed rings, beams that run from a chip to the hub, and a name list that mirrors hover. | `integrations-orbit-hub` |
| [Link Grid](https://pixikit.com/r/integrations-link-grid.json) | An integrations directory: filter chips with a gliding marker, a search field and a grid of cards that shuffle into place as the results change, with a connect button that morphs to a check and draws a line around the card. | `integrations-link-grid` |
| [Logo Shuffle](https://pixikit.com/r/proof-logo-shuffle.json) | A logo cloud in a fixed grid where one cell at a time swaps its logo for another from the pool, with a rising, flipping or blurring swap. | `proof-logo-shuffle` |
| [Stat Band](https://pixikit.com/r/proof-stat-band.json) | A band of three or four large numbers that count up when it scrolls into view, with accent bars, drawing dividers and a note that opens on hover. | `proof-stat-band` |
| [Beam Banner](https://pixikit.com/r/cta-beam-banner.json) | A closing call-to-action card with a light beam that runs around its border, a spotlight that follows the pointer, words that rise in and an arrow button. | `cta-beam-banner` |
| [Command CTA](https://pixikit.com/r/cta-command-cta.json) | A developer call to action: heading and buttons beside a terminal-style box with package-manager tabs, a command that types itself and re-types only what differs, and a copy button. | `cta-command-cta` |
| [Fold List](https://pixikit.com/r/faq-fold-list.json) | A question and answer accordion with a smooth fold, a plus that turns into a minus, a tinted open row, and a search field that highlights matches and opens the rows they appear in. | `faq-fold-list` |
| [Topic Tabs](https://pixikit.com/r/faq-topic-tabs.json) | An FAQ grouped by topic: a topic list with a gliding highlight and a progress rail beside the questions of the chosen topic, which cross-fade and resize as you switch. The list becomes a scrolling row in a narrow container. | `faq-topic-tabs` |
| [Pin Story](https://pixikit.com/r/content-pin-story.json) | A long-form section: short chapters scroll past while one media panel stays pinned and changes to match the chapter in view. A rail of buttons fills to the active chapter. The panel sits inline above each chapter in a narrow container. | `content-pin-story` |
| [Release Feed](https://pixikit.com/r/content-release-feed.json) | A changelog section: releases in date order on a vertical line that draws as you scroll, filtered by kind with a gliding chip marker and a live count. Long point lists fold behind a Show more toggle. | `content-release-feed` |
| [Face Grid](https://pixikit.com/r/company-face-grid.json) | A team section: a grid of people cards where the name bar rises on hover or focus to show a bio line by line and a row of links, with team chips that glide a marker and shuffle the cards into place. | `company-face-grid` |
| [Role Board](https://pixikit.com/r/company-role-board.json) | A careers section: open roles grouped under sticky team headings, with team and place filters that glide a marker, rows that collapse as they leave, and an arrow that appears on hover or focus. | `company-role-board` |
| [Showcase Sign In](https://pixikit.com/r/auth-showcase-sign-in.json) | A split sign-in screen: a form that flips between sign in and sign up with a strength meter, beside a showcase panel with a drifting gradient backdrop and quotes that rotate under progress pills. | `auth-showcase-sign-in` |
| [Code Entry](https://pixikit.com/r/auth-code-entry.json) | A verification card with one box per character: typing, deleting, arrows and paste move between boxes, a blinking caret marks the active one, and busy, error and success states play on the row. | `auth-code-entry` |
| [Reach Form](https://pixikit.com/r/contact-reach-form.json) | A contact section: a pitch with route cards on one side and a form on the other, with topic chips that glide, validation, a busy button and a sent panel that folds in. | `contact-reach-form` |
| [Place Cards](https://pixikit.com/r/contact-place-cards.json) | An offices section: an abstract dotted field with a pulsing marker and a dashed arc between places, beside a tablist of place cards with local time and an open or closed chip. | `contact-place-cards` |

</details>

<details>
<summary><strong>Helpers</strong> (10)</summary>

| Item | What | Name |
| :-- | :-- | :-- |
| [Shader Canvas](https://pixikit.com/r/shader-canvas.json) | Draws a fragment shader over a canvas with no library: resizing, pausing off screen, reduced motion, the pointer and image textures are handled. | `shader-canvas` |
| [Glyph Canvas](https://pixikit.com/r/glyph-canvas.json) | Draws a field of glyphs on a 2D canvas with no library: glyph atlases, colour ramps, bloom, noise, presets, resizing, pausing off screen, reduced motion and the pointer are handled. | `glyph-canvas` |
| [Layer](https://pixikit.com/r/layer.json) | Hooks for things that float above a page: dismissing on Escape and outside clicks, focus trapping, scroll locking, anchored positioning, exit presence and a portal. | `layer` |
| [Image Atlas](https://pixikit.com/r/image-atlas.json) | Packs a list of photos into one grid image, each cover-cropped into a tile, so a shader can sample them as a single texture. | `image-atlas` |
| [Pointer Field](https://pixikit.com/r/pointer-field.json) | Helpers for cursor effects: pointer tracking in a container or the page, canvas fitting, an idle ghost pointer, an animation loop that sleeps, colour parsing and dark-backdrop detection. | `pointer-field` |
| [World Land](https://pixikit.com/r/world-land.json) | A one-degree land mask of the world and a list of large cities, for dotted maps and globes. | `world-land` |
| [Hex Dots](https://pixikit.com/r/hex-dots.json) | Draws a 3D scene as glowing dots on a hexagonal grid, each dot taking the light of the surface behind it, with sway, pointer lean, focus and dimming handled. The dot objects build on it. | `hex-dots` |
| [Wire 3D](https://pixikit.com/r/wire-3d.json) | Draws a 3D line scene on a canvas in orthographic view: back edges dotted, corner markers in an accent colour, lines brightening on hover or when active, paused offscreen and while still. The wire effects build on it. | `wire-3d` |
| [Tab Fit](https://pixikit.com/r/tab-fit.json) | Keeps a row of tabs on one line. It folds the parts you mark first, then says which tabs belong in a More menu. | `tab-fit` |
| [Nav Tree](https://pixikit.com/r/nav-tree.json) | Helpers for a nested navigation list: which item the current path names, the path down to it, and the counts and dots a closed section shows. The shells build on it. | `nav-tree` |

</details>

## How this repository is laid out

One folder per item under `registry/<kind>/`:

- the source, as it installs into your project, styled with Tailwind
- `css/`: the same source styled with plain CSS, and its stylesheet
- `meta.ts`: what the item is, where its files install, and its props with their types, defaults and controls (the shape is `registry/types.ts`)
- `demo.tsx`: the sample content its preview renders (components, effects and blocks)

Each kind folder's README says what goes in it and where it installs.

## License

MIT (see `LICENSE`).

## Issues

Found a bug or want an item? Open an issue. This repository is generated from PixiKit's source, so accepted changes are made there and appear here with the next release.

© 2026 Porter Bridge, LLC. [pixikit.com](https://pixikit.com)
