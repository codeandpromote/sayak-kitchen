# Sayak's Kitchen

> One service. One honest evening.

A cinematic, scroll-driven restaurant story told through nine interactive 3D chapters — from the market at dawn to the last plate of the night.

[![Vite](https://img.shields.io/badge/built%20with-Vite-646cff?style=flat-square)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r169-000000?style=flat-square)](https://threejs.org/)
[![GSAP](https://img.shields.io/badge/GSAP-ScrollTrigger-88ce02?style=flat-square)](https://greensock.com/gsap/)
[![License](https://img.shields.io/badge/license-MIT-f5e6c8?style=flat-square)](#license)

---

## Demo

> Live: _coming soon_

![preview](./docs/preview.png)
<sub>Place a screenshot or GIF at `docs/preview.png` after your first successful build.</sub>

---

## About

Sayak's Kitchen is a portfolio-grade web experience that pairs WebGL storytelling with restrained restaurant typography. As you scroll, the page advances through a full evening of service: sourcing, mise en place, first flame, building the dish, the rush, plating, the reset before tomorrow.

Every chapter activates its own Three.js scene on a single shared canvas, synchronised to scroll position. An insight-hotspot layer, a horizontal menu gallery, a chef's letter modal, a section-index side rail, and a custom cursor round out the interactivity.

---

## Features

- **9 chapters**, each with a scroll-locked 3D scene rendered to one shared WebGL canvas
- **Scroll-driven narrative** via GSAP ScrollTrigger with smoothed `scrub`
- **Smooth scroll** via Lenis with RAF-synced GSAP ticker
- **Custom GLSL flame shader** — domain-warped value noise, additive blending
- **Steam + ember particle systems** with per-frame recycling
- **Insight hotspots** — 3D-anchored DOM markers that open a modal with an original quote
- **Horizontal-scroll menu gallery** using pinned GSAP ScrollTrigger
- **Build / unbuild reset sequence** — dish assembles on scroll, then dissolves
- **Custom cursor** with hover-driven quote reveals
- **Preloader** with weighted async progress across all scenes
- **Chef's letter modal** with scroll-lock and staggered line entry
- **Mobile-responsive** — FOV widening on narrow viewports, 100dvh, touch-swipe cards
- **Vendor chunk splitting** for aggressive browser caching

---

## Chapters

| # | Section | Scene | Story beat |
|---|---|---|---|
| — | Hero | Round table + plated dinner | *Sayak's Kitchen* |
| 01 | The Market | Six crates in a semicircle | Dawn arrivals |
| 02 | Mise en Place | Steaming pot still life | Calm before service |
| 03 | First Flame | Stove + pan + flame shader | Reading the heat |
| 04 | The Build | Layer-by-layer burger assembly | The argument for patience |
| 05 | The Pass | Kitchen-line horizontal dolly | Service sounds like rhythm |
| 06 | The Table | Top-down plating + spotlight | The last look |
| 07 | Six Small Truths | Ambient still life | Lessons after the night |
| 08 | The Menu | Pinned horizontal gallery | Tonight's plates |
| 09 | The Reset | Build → serve → clear | Tomorrow starts again |

---

## Tech stack

| Layer | Tech |
|---|---|
| Build | Vite 5 + TypeScript (strict) |
| 3D | Three.js (`GLTFLoader`, `DRACOLoader`, `ShaderMaterial`) |
| Smooth scroll | Lenis |
| Animation | GSAP + ScrollTrigger + Observer |
| Text reveals | SplitType |
| Video (optional) | hls.js |
| Fonts | General Sans (Fontshare) · Instrument Serif (Google Fonts) |

---

## Getting started

### Prerequisites
- Node.js 18+
- npm 9+

### Install & run

```bash
# install dependencies
npm install

# start the dev server
npm run dev
# → http://localhost:5173

# production build
npm run build

# preview the built site
npm run preview
```

### First run

1. Place your GLB models in `public/models/`
2. Fonts load from CDN on demand — no local font files needed
3. Open the browser, click **Enter Kitchen**, scroll slowly

---

## Project structure

```
├── index.html                    # 11 sections, semantic markup
├── public/
│   └── models/                   # GLB kitchen models
├── src/
│   ├── main.ts                   # entry — Lenis + SceneManager + ScrollTrigger
│   ├── style.css                 # design system + components
│   ├── types.ts                  # SceneKey union
│   ├── core/
│   │   ├── SceneManager.ts       # one WebGL canvas, body-class activation
│   │   ├── Lenis.ts              # smooth scroll + GSAP sync
│   │   ├── Preloader.ts          # weighted progress + Enter gate
│   │   ├── Cursor.ts             # custom cursor state machine
│   │   ├── Hotspots.ts           # 3D-anchored DOM markers
│   │   ├── SectionIndex.ts       # side-nav with active tracking
│   │   ├── HorizontalScroll.ts   # pinned horizontal menu
│   │   ├── TextReveals.ts        # SplitType + GSAP reveals
│   │   ├── Loaders.ts            # GLTF / DRACO singletons
│   │   ├── ParticleTextures.ts   # canvas → soft-disk texture helper
│   │   └── AudioChapters.ts      # chapter ambience (stub)
│   ├── scenes/
│   │   ├── BaseScene.ts          # abstract base + shared lighting helpers
│   │   ├── HeroScene.ts
│   │   ├── IngredientsScene.ts   # The Market
│   │   ├── PrepScene.ts          # Mise en Place
│   │   ├── FireScene.ts          # First Flame
│   │   ├── CraftScene.ts         # The Build
│   │   ├── RushScene.ts          # The Pass
│   │   ├── PlateScene.ts         # The Table
│   │   ├── RecipeScene.ts        # Six Small Truths
│   │   └── ResetScene.ts         # The Reset
│   └── shaders/
│       ├── flame.vert.glsl
│       └── flame.frag.glsl
└── vite.config.ts                # manualChunks: three / gsap / lenis
```

---

## Design system

### Colour

| Token | Value | Purpose |
|---|---|---|
| `--black` | `#0f0b08` | Warm charcoal background |
| `--cream` | `#f5e6c8` | Primary text, cream highlights |
| `--ember` | `#d4491a` | Fire accent, active states |
| `--copper` | `#b87333` | Secondary warmth |
| `--sage` | `#7a8b6d` | Herb green |
| `--wine` | `#5c1a1b` | Deep red |

### Type

- **Sans:** General Sans (200 / 300 / 400 / 500 / 600 / 700)
- **Serif italic:** Instrument Serif (for the one-italicised-word emphasis pattern)

### Motion

- **Scene swap:** three-beat GSAP fader — 0.32s rise · swap at peak · 0.55s fall
- **Scroll scrub:** 0.8s lerp so scene progress eases
- **Lenis duration:** 1.6s · wheel multiplier 0.85

---

## Performance

Production build (vendor-split):

```
three.js   517 kB  / 130 kB gzip   (cacheable vendor)
gsap.js    114 kB  /  45 kB gzip   (cacheable vendor)
lenis.js    17 kB  /   5 kB gzip   (cacheable vendor)
app.js      97 kB  /  30 kB gzip   (your code)
```

Vendor chunks are configured via `manualChunks` in `vite.config.ts` so browsers only re-download the app chunk on repeat visits.

---

## Architecture notes

### One canvas, many scenes

A single `<canvas class="webgl">` element hosts every 3D scene. `SceneManager` registers scenes by key and swaps between them by toggling a `body` class (`is-hero-active`, `is-fire-active`, …). The active scene's camera + render target are swapped in during `tick()`; deactivated scenes stop updating but stay resident in memory for fast re-entry.

### Body-class activation

ScrollTrigger drives activation — each section with `data-scene="<key>"` gets two triggers: a **swap trigger** (fires `SceneManager.activate(key)` at viewport centre) and a **scrub trigger** (writes `scene.progress` continuously). Scenes read `this.progress` inside `update()` to drive camera paths, model assembly, and shader uniforms.

### Hotspots

Six world-space `Vector3` anchors are projected into screen coordinates every frame and applied to fixed-position DOM buttons via CSS custom properties. Click opens a modal with an original quote for that chapter.

---

## Credits

- **3D models** — low-poly kitchen pack (110 GLB files)
- **Fonts** — [General Sans](https://www.fontshare.com/fonts/general-sans) (Indian Type Foundry) · [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif) (Instrument)
- **Architectural inspiration** — [sleep-well-creatives.com](https://sleep-well-creatives.com/) by Victor Costa, as a reference for scroll-synced WebGL storytelling patterns. All copy, 3D assets, scenes, and creative content in this project are original.

---

## License

MIT © Sayak Biswas

---

<sub>Designed, built, and plated by Sayak.</sub>
