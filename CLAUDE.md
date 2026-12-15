# CLAUDE.md: map of the game, so you don't need to re-read the code

Appalachian Trail first/third-person hiking game. Three.js, no framework, bundled by esbuild into ONE self-contained
`index.html` (about 6.6 MB, all data inlined). Owner: tonyispht. Repo: https://github.com/tonyispht/AppalachianTrail
Playable: https://tonyispht.github.io/AppalachianTrail/ (GitHub Pages serves `index.html` from the repo root).

## Workflow
- `npm install` then `npm run build` (runs `build.mjs`: packs `data/*.dat|bin` into `data/blobs.js`, bundles `src/main.js`,
  injects into `src/page.html`, writes `index.html` with a version stamp). **Always rebuild and commit `index.html`**,
  because Pages serves it directly. `data/blobs.js` is git-ignored.
- Test hook: open `index.html?test` (or `#test`). `TEST` in main.js disables saving and keeps the drawing buffer so
  headless screenshots work. Dev mode (`#dev=<key>`) is in `src/dev.js` (jump to any mile, find shelters).
- Saved hike lives in `localStorage['at-hike-v1']` = `{S, cfg}`. `S` is the hike state (`fresh()` in main.js);
  **new S fields must have a default in `fresh()`** (saves are merged with `Object.assign(fresh(), saved)`).
- No tests exist. Check by building and running headless Chromium (playwright) with `?test`.

## Source map (src/)
| File | What it holds |
| --- | --- |
| `main.js` | The game loop and glue. State `S`, `cfg`, renderer, `advance(dt)` (walking, drain, events), shelter arrival (`arrive`, `arrivePanel`, `#arrive` click handler, `camp` night/lunch flow), `ensureShelter`, `ensureSites`, HUD, menu, save/load, `passers` (strangers), `jump(s)`, `turnAround`. Exposes a `G` object to `trailui.js` (`G.S, G.save, G.toast, G.setWalking, G.setMode, G.passTime, G.creator, G.rain/fog/night/pace`). |
| `trailui.js` | `createTrail(G)`: everything that stops you on the trail: setup/plan sheet (`setup`), water points (`atWater`), **towns (`atTown`)**, hiker encounters, trail magic, junctions (`atFork`), bear, moose, pack sheet, logbook, journal, planner. Uses `ask(title, html, choices)` / `done(msg)` for modal stops and `sheet(html)` for the big panel. `points` = sorted list of everything on the trail (towns, water, encounters) with `s` = metres. `STANDOFF` = how far before an item the player stops. `build/tick` place 3D things beside the trail. |
| `shelter.js` | `buildShelter(scene, world, sh, dir)`: lean-tos, huts, cabins by `styleOf(sh)`; sign, fire ring, table. Returns `{data, s, dispose, lit, ...}`. |
| `journey.js` | Pure date/route/season/sun/temperature functions. `ROUTES` nobo/sobo/flip. |
| `supplies.js` | Water, food, pack weight, blisters, energy rules (pure). `U.walk`, `U.fill`, `U.night`, `U.rest`. |
| `gear.js`, `gearui.js` | Pack item list/presets; `Gear.has/lacks` (`S.gearFx === false` means going without costs nothing). |
| `culture.js` | Trail names, recurring named hikers (`HIKERS`: moss, tinman, juniper, biscuit), logbook text, encounters, `bearCountry`. |
| `data.js` | Trail geometry/elevation (`D.pathPos`, `D.eleAt`, `D.gradeAt`, `D.stateAt`, `D.META.shelters/landmarks/vistas`, `D.MI` = metres per mile). |
| `world.js`, `plants.js`, `textures.js`, `biome.js`, `sky.js`, `post.js`, `audio.js`, `critters.js`, `landmarks.js`, `places.js` | Terrain, vegetation, procedural textures, biomes, sky and lights, post effects, synthesised sound, animals/props, real landmarks, photo-matched zones. Rarely need changes. |
| `people/person.js` | `Person(look, {pack,res,skinRes})`: skinned body + clothes cut from the body surface + hair + hat + pack. Clothes are shell layers: `layer(name, regionFn, thickFn, painter, material, opts)`. |
| `people/wear.js` | `region(kind, look, M)` (signed fns that decide where clothes/hair/beard exist) and painters: `topPainter`, `bottomPainter`, `shoePainter`, `hatPainter`, `hairPainter`, `beardPainter`, tattoos. |
| `people/hair.js` | Hanging hair geometry (curtain, ponytail, braids, bun) from strand cards with a body collider. |
| `people/looks.js` | Palettes (`CLOTH`, `HAIR`, `SKIN`), option lists (`TOPS`, `BOTTOMS`, `BEARDS`...), `PRESETS`, `NAMED` hikers, `randomHiker(seed)`. A "look" is a plain JSON object. |
| `people/creator.js` | The character creator UI (tabs Body/Face/Hair/Clothes/Pack/Tattoos). `seg()`, `swatch()`, `slider()` helpers; `draw()` builds panels. |
| `people/crowd.js` | `hiker(id)` cached NPC people; `makePassers` strangers on the trail. |
| `people/anim.js`, `body.js`, `pack.js`, `paint.js`, `noise.js` | Gait, MakeHuman body data, backpacks/poles, UV painting, noise. |
| `page.html` | All HTML/CSS and element ids (`#event`, `#sheet`, `#arrive`, `#camp`, `#menu`, `#title`...). |

## Data (data/)
`trail.json` + `*.dat/*.bin` (route, elevation, shelters), `logistics.json` (`towns` = [mile, name, level 0-2], `water`),
`photo.js` (textures), `people.bin` (MakeHuman). `tools/*.py` rebuild them (see README). Town data for road crossings,
hostels, groceries and outfitters is in `src/towns.js` (keyed by the town mile in logistics.json).

## Conventions and gotchas
- Distances: state `S.s` is metres along the trail from Springer; `S.s / D.MI` = trail miles. `J.dirOf(S)` = +1 north / -1 south.
- Modes (`mode` in main.js): title, hike, arrive, camp, event. Use `G.setMode`, `G.setWalking(false)` when opening panels.
- Panels: `ask()` for choice stops (resumes walking if it was walking), `sheet()` for scrollable menus. Clicks handled via
  `data-a` (ask) and `data-s` (sheet) attributes.
- Time: `G.passTime(hours)`; `S.hour` is the clock. Day/night uses `S.hour`.
- Keep `index.html` building under 7 MB; paint textures at start-up, no image files.
- The owner tests on an Android phone (touch) and wants everything playable by touch; keep tap targets large.
- Owner preferences: always give the GitHub link (https://github.com/tonyispht/AppalachianTrail) and the playable link
  when this game is updated.

## Feature log (keep short; add a line when you ship something)
- Base game: real route, 280 shelters, elevation, day/night, weather, logistics, culture, planner, creator, people, third person.
- 2026-12: clothing patterns and more garments, long beards, real road crossings and towns (grocery, hostel, outfitter),
  shelter social scenes (fire, hikers, tents by evening), Peaceful vs Challenge mode, FKT hiker type. See `src/towns.js`,
  `src/social.js` (if present) and the Feature notes below once added.
