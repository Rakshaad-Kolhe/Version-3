# Version 3 — Technical implementation summary

**Stack:** static HTML/CSS + vanilla ES modules, no build step. three.js r170 (used only as a thin WebGL/render-target layer), GSAP 3.12.5 for the entrance, self-hosted Archivo variable font (OFL). Independent of V1/V2; nothing shared at runtime.

```
index.html      page, SEO/OG, failsafe for hero copy
css/styles.css  design tokens, Swiss grid, all components
js/data.js      products/divisions/awards/documents (same verified dataset as V1/V2)
js/main.js      kingdoms, index rows, peek, form, nav tone, process width, record year, hero wiring
js/life.js      GPU reaction–diffusion engine (hero + four kingdom tiles)
```

## The living surface (`js/life.js`)
- **Model:** Gray–Scott reaction–diffusion. Two chemicals A and B; per step `A' = A + (Dₐ∇²A − AB² + f(1−A))`, `B' = B + (D_b∇²B + AB² − (k+f)B)`, with Dₐ = 1, D_b = 0.5 and a 9-point Laplacian.
- **GPU:** ping-pong `HalfFloat` render targets with wrap-around edges; 16 steps per frame on desktop (10 on phones) at 45% / 34% of screen resolution.
- **Regimes** (from a parameter study, `screenshots/parameter-study.png`):

| Kingdom | f | k | Pattern |
|---|---|---|---|
| People | 0.030 | 0.057 | Fingerprint ridges |
| Animals | 0.046 | 0.063 | Segments (coat markings) |
| Plants | 0.0545 | 0.062 | Coral branching |
| Microbes | 0.030 | 0.062 | Colonies that divide |

- **Transitions:** parameters glide (2% per step) so one form morphs into the next. Each switch scatters new seed colonies across the surface; this was added after real-GPU testing showed that "microbes" otherwise collapsed a dense surface to near-empty.
- **Interaction:** the pointer (or a touch drag) injects chemical B, so visitors can seed growth. Touch uses `touch-action: pan-y`, so vertical scrolling still works.
- **Rendering:** B is read as height, shaded by its gradient (emboss relief) and mapped ink → saffron → crest.
- **Start state:** the hero is pre-grown 500 steps before first paint. Kingdom tiles are separate small instances, created only when scrolled near, grown 2,600 steps in 60-step slices, then run live while visible.
- **Lifecycle:** every surface pauses off-screen. The hero tours the four kingdoms every 9 s until the visitor chooses one; after that it never auto-switches.
- **Measured on a real GPU (your Chrome, 1536×782):** 59–61 fps at 16 and at 20 steps per frame.

## Motion
- Hero entrance: each headline line opens from condensed (62%) to expanded (122%) width — the typeface's width axis is the animation.
- Process band: "Break. / Bind. / Dry." widths follow their distance from the viewport centre (62%↔125%, smoothstep).
- Record: a sticky oversized year swaps to the award crossing the centre line.
- Product rows: `grid-template-rows: 0fr → 1fr` expansion (no height measurement), with a cursor-following specimen preview on fine pointers.
- Reduced motion: no auto-tour, surface grown once and frozen (re-grown statically on switch), no width motion, no row/preview easing.

## Navigation & interactions
- **Top bar:** the four kingdoms plus utility links. Its tone matches the section underneath (over-hero, paper, ink, saffron), and the active kingdom is underlined.
- **Phones:** bottom dock with five thumb targets and custom glyphs; `aria-current` tracks the section.
- **Hero switch:** an ARIA radiogroup with arrow-key support and a live caption.
- **Product rows:** `aria-expanded`/`aria-controls` buttons with `hidden` regions.
- **"Enquire about this ingredient":** pre-fills the product plus CoA/MSDS. "Request all documents" ticks all seven document types.
- **Form:** validates input, then composes an email (to/cc/subject/body) or a WhatsApp message. There is no backend.

## Responsive
Breakpoints 1180 / 960 / 860 / 640 / 560 / 480. Tested 1440×900, 1366×800, 1280×720, 820×1180, 390×844, 360×740. No horizontal overflow.

## Accessibility & SEO
Skip link, one H1, logical heading order, visible focus (saffron on dark, ink on light), AA contrast throughout, labelled form, live captions, `noscript` catalogue note, static pattern + hidden switch without JS, title/description/Open Graph.
