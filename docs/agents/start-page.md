# Start page (v115)

Route `/` without a portfolio renders `screens/ImportScreen.jsx`:
`SculptureHero` → broker list → `ProductAnatomy` → import dock → principles → FAQ.
Everything on it is drawn from `DEMO_HOLDINGS` / `DEMO_DIVIDENDS` and labelled as
sample data. It never reads or writes the visitor's own holdings.

## Sculpture (`components/sculpture/`)
- Maths in `lib/sculpture.js` (unit tested in `tests/sculpture_math.spec.js`):
  one height scale for value and cost (`MAX_HEIGHT / max(value, cost)`), the
  cost core plus a light gain segment, a `--down` outline from value up to
  cost for a loss. Two arrangements: `rank` (one line, largest left) and
  `group` (rows by asset class, ETF back, stock, crypto front; largest left
  in each row). `arrangementAt(progress)` maps scroll 0.12–0.46 to 0–1;
  `pillarPosition(p, t)` moves depth first, then sideways, so pillars never
  cross (tested). `plinth` covers both.
- Scroll: the hero is a sticky stage inside a track of `--track` stage heights
  (2.0 side, 1.8 stack, 1 under reduced motion). `useScrollProgress` reads the
  app scroller (`.app-shell__scroll`), rAF-throttled, and exposes progress via
  a ref plus a coarse `phase` (thresholds 0.18 / 0.55 / 0.85). No scroll
  hijacking: the page scrolls natively; the camera follows with damping.
- Camera keys in `cameraPath.js` (rank line → class rows → detail → hand-over),
  FOV 24° side / 30° stacked; a selected position overrides the target.
- Stacked layout (v115): `SculptureHero` measures the free band between the
  intro (and later the visible caption) and the tape (`frame`, shares of the
  stage height, ResizeObserver, offsetTop so the fade transform is ignored).
  `cameraPath` fits the stacked keys into it (radius + shift from the
  projected pillar extent, `makeView`); if the band is too low, the pillars
  hang from its top and only the bases slip behind the tape. Both the SVG
  and the 3D camera get the same `frame`, so they still match (tested).
  The info card is an absolute grid item over the tape area, not a row.
- Console: R3F 9 (≤ 9.8.2) creates a `THREE.Clock` per root, which three
  r183+ reports as deprecated. `src/lib/threeLog.js` drops exactly that one
  message via three's `setConsoleFunction` (imported by both R3F modules);
  delete it once R3F creates a `THREE.Timer` instead (v10). Test:
  `landing.spec.js` › "3D scenes log no three.js deprecation warnings".
- Hand-over SVG → 3D: `SculptureFallback` projects its boxes through the same
  camera as the WebGL scene (`project.js` = CameraRig maths: pose, look-at,
  vertical FOV, view offset; a unit test compares it with three.js, < 1 px),
  with the same damping for camera, arrangement and lift. It plays the
  entrance (pillars rise, largest first). The 3D scene starts fully grown and
  fades in (600 ms) only once the entrance has ended and the scroll has
  rested for 220 ms (`useScrollRest`); then it stays. Only the light changes.
- Scroll maths (`hooks/useScrollProgress.js`): the scroller is the nearest
  ancestor with `overflow-y: auto|scroll` (not "the one that is taller right
  now", which picked the window when content was still loading); the range
  is track height − stage height (the stage has a min-height and can be taller
  than a short phone); phases [0.18, 0.55, 0.85] with a ±0.006 dead band
  (`phaseAt`) so resting on a threshold cannot flip captions.
- Loading: the 3D chunk (`PortfolioSculpture`, three + R3F) loads at the first
  real interaction (pointer move with movement, pointer down, touch, wheel,
  key) or, on the high tier only, 0.3 s after `load` (when idle). The WebGL probe runs only
  then (creating a context during the first render cost ~500 ms of main thread
  on a throttled phone). Until then and as fallback: `SculptureFallback` (SVG).
- Rendering: `frameloop="demand"` — springs, camera damping and scroll call
  `invalidate()`; nothing is drawn at rest. `never` while off-screen or in a
  hidden tab. Tier from `lib/renderTier.js` (DPR cap, dust count; physical
  clear coat only on `high`).
- Accessibility: the tape (`role=group`, chips with `aria-pressed`, arrows /
  Home / End / Esc) mirrors every 3D interaction; the detail card is
  `aria-live`. Reduced motion: one still view with legend, no track.

## Anatomy (`components/landing/ProductAnatomy.jsx`)
Real primitives (`kpibar`, `cx-table`, `DeltaTag`) in one window. The feature
list (buttons with `aria-pressed`, arrow keys) is the control; clicking a part
of the window selects it too. "Privacy" applies the app's `.privacy-on` rule.

## Measured (Lighthouse 12.8, local preview, SwiftShader, 2026-12-04)
| | before (v111) | v112 | v113 (3 runs, median) | v114 |
|---|---|---|---|---|
| Mobile perf / LCP / TBT / CLS | 69 / 4.9 s / 270 ms / 0 | 67 / 5.0 s / 320 ms / 0 | 67 / 5.0 s / 300 ms / 0 | 68 / 4.9 s / 290 ms / 0 |
| Desktop perf / LCP / TBT / CLS | 98 / 1.1 s / 30 ms / 0 | 98 / 1.1 s / 20 ms / 0 | 98 / 1.1 s / 20 ms / 0 | 98 / 1.0 s / 10 ms / 0 |
| A11y / BP / SEO | 100 / 100 / 92 | 100 / 100 / 92 | 100 / 100 / 92 | 100 / 100 / 92 |

Mobile LCP is bound by FCP (≈3.5 s on simulated slow 4G: the SPA renders after
the app chunk); this is unchanged by the redesign. Lighthouse does not interact,
so the 3D cost is measured separately: after the first touch on a 4× throttled
phone the scene is ready in ≈1.3 s with long tasks of 160–440 ms. With software
rendering, a chip click measures 530–620 ms event duration, of which ≤ 5 ms is
JavaScript; the rest is frame presentation in SwiftShader. Verify on real GPUs.

- v117: phones up to 640px tall (e.g. 320×568) hide the eyebrow and tighten the masthead and copy top; the pillar band grows from ~47px to ~75px. The camera fit needs no change, it reads the measured bands.

## v118 load work (Lighthouse 12.8, local preview, mobile, 3 runs each)
| | v117 | v118 |
|---|---|---|
| Mobile perf / FCP / LCP / TBT / CLS | 69–72 / 3.5 s / 4.4 s / 270–330 ms / 0 | 74–78 / 3.2 s / 4.1 s / 160–290 ms / 0 |
| Desktop perf / LCP | 99 / 0.9 s | 98 / 1.0 s |

- First bundle 236 → 145 kB gzip: `APP_VERSION` moved to `data/version.js` (the changelog loads with its modal), GSAP replaced by a rAF tween in `useTween` (it was the only user), ImportReview is a preloadable chunk, the PDF parser loads on use. Overview/Positions stay in the first bundle: lazy, they delayed `/positionen` with 2000 holdings on a 4× CPU by ~0.5–1 s for ~9 kB gzip.
- Below the sticky hero, `.anatomy`, `.s-import-dock`, `.s-import-pillars-section` and `.faq-section` have `content-visibility: auto`.
- LCP is render delay (≈ 88 %): the hero exists only after the JS bundle has run on a 4× slowed CPU. LCP < 2.5 s on simulated slow 4G needs the start page pre-rendered into the HTML (build-time render + hydration); not done.
- Tried and reverted: loading the app stylesheet as a non-blocking preload behind the splash. Lighthouse showed no earlier FCP (its simulation counts the module scripts) and CLS 0.2.


## v119 static hero, language chunks (Lighthouse 12.8, local preview, mobile, 3 runs each)
| | v118 | v119 |
|---|---|---|
| Mobile perf / FCP / LCP / TBT / CLS | 77–78 / 3.2 s / 4.1 s / 170–190 ms / 0 | 82–85 / 2.8 s / 3.5 s / 160–240 ms / 0 |
| Observed (unthrottled) LCP | 310 ms, React's hero | 163 ms, the static hero |

- **Static hero** (`scripts/boot-hero.mjs`, `public/boot.js`): index.html carries the app shell plus the hero masthead and intro with the app's own class names, one `<template>` per language built from `data/translations.js`. The bundled stylesheet is render-blocking anyway, so the copy lays out exactly where React puts the hero. `boot.js` (classic script right after it, external for the CSP) shows it only on `/` without `port_v2` and without reduced motion (the still hero has the legend in the intro), picks language and `stack`/`side` layout like `settings.js` and `SculptureHero`, sets `--stage-h`, and lifts the splash once the three faces are loaded (no reflow from a font swap). `main.jsx` fades it out two frames after React's first render. It is `inert` and `aria-hidden`, and sits *after* `#app`: `ui/Overlay` portals into the first `.app-shell` in the document, so a copy before `#app` captured the guide drawer and closed it with the copy. `tests/boot-hero.spec.js` holds it to ≤ 1 px of the real hero for de/en/zh, phone and desktop. Change the hero's masthead/intro markup → change `heroCopy()` too.
- Why not build-time React render + hydration: the App reads `window`/`localStorage` in state initialisers, the shell and hero layout are chosen in JS per viewport, and the CSP forbids inline `style` attributes, so a server render would not match the client's first render. The static copy needs none of that; React replaces it instead of hydrating it.
- Simulated LCP stays above FCP because Lantern counts every request started before the LCP paint (fonts, language chunk, module scripts). Under 2.5 s would need the render-blocking app CSS (30 kB gzip) cut down; not done.
- **Language chunks** (`scripts/lang-split.mjs`, `lib/i18n.js`): `virtual:celex-lang/<lang>` is `dictFor(lang)` (German fallback merged in) as JSON; the old all-language chunk was 73 kB gzip, one language is 23–26 kB. `main.jsx` awaits the active one before rendering; `boot.js` preloads it from `<meta name="cx-lang-chunks">`; `useLoadedLang` keeps the old language until a switched one has loaded. Dev serves the source files (hot reload works).
- Allocation, dividends, simulation, news and shortcuts CSS moved into their lazy modules: only 1.3 kB gzip; the rest of the sheet is used by the start page or the eager Overview/Positions.
- Service worker `celex-v4`: the page posts the URLs it loaded before the worker took control, so the first visit's chunks are cached; `critical.css` and `boot.js` are linked with `?v=<hash>` so the cache-first copy never goes stale; `error-guard.js` is `defer`.
