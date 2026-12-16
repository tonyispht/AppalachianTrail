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
| `fx.js` | `makeFx`: falling leaves/petals, butterflies, birds, canopy drips, breath puffs, footprints, lightning, rainbow; `dress()` darkens clothes when wet/sweaty. `update(dt, t, ctx)` is called once per frame from `step()` in main.js. |
| `creeks.js` | `makeCreeks`: a creek at each mapped stream (`src === 'stream'`): bed sunk via a `pads` entry with `shape(x,z,h)`, flowing water shader, stepping stones, boulders; streams named Falls/near a falls vista become cascades with spray. Built ~230 m ahead (like roads.js). |
| `wildlife.js` | `makeWildlife`: deer and wild turkeys far off the trail that graze, look up and bolt. |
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
- 2026-12: shipped. Notes for each:
  - Clothes: `people/patterns.js` (11 patterns, painted per texel), new garments in `wear.js`/`looks.js`, creator pattern + second colour.
  - Beards: `long` and `wizard` hanging sheets in `hair.js` (mesh name `beard-hang`).
  - Towns: `src/towns.js` (real hostels/outfitters/groceries from The Trek, keyed by town mile); `trailui.js` `atTown` = crossing (walk/hitch/shuttle) then hub (grocery, meal, lodging, outfitter). Cash is `S.cash`.
  - Modes: `S.mode` 'peaceful' | 'challenge' (main.js `advance`, `morning`; free prices; no bears/moose/forks). `S.type` 'hiker' | 'fkt' (speed x1.9, tires slower, aid-station stops `S.fktStop`, clock `fktHours()` vs records in `finish()`).
  - Shelter life: `src/social.js` (`makeSocial`): hikers at the fire (ids 20-59), tents; more in the evening (`isEvening`). "Hang out by the fire" = `fireChat()` in main.js. FKT runners get nap/3 h sleep instead.
  - Physics: `people/physics.js` springs for hair, ponytail, braid, beard, breasts (halved with a bra), loose tops/sleeves/baggy legs. Driven by `Person.update` (st.speed + pelvis bob). Disabled safely if it throws.
  - Body weight (challenge only): `settleBody()` in main.js; `S.bw` lb, intake = food-bag drop x 1900 kcal + `S.bonusKcal` (town meals), burn = 75 kcal/h + per mile + climb, 3,500 kcal/lb. Underweight (>6% lost) raises drain (`U.lean`). Body shape follows via `look.size` at morning.
  - Speed: `cfg.hs` = hiking speed (menu select, 0.7-1.4 x Tobler; changes real hiking time and tiredness). `cfg.pace` (1/2/4/10/20/40, the HUD button) is time-lapse only: while walking the game clock follows `hikerSec`, so the same hike just plays faster.
  - Roads: `src/roads.js` draws a road across the trail at every town crossing (flattened pads, texture, sign, cars); `STANDOFF.town = 9` stops you before it.
  - Dogs: `src/dog.js` (`Dog`, `DOGS`: ada white shepherd, lab, collie, husky, beagle). Chosen on the plan sheet (`S.dog = {kind}`). Follows, sits, lies by the fire; eats 0.05 lb/mi from the food bag in challenge mode; banned in the Smokies and Baxter (`NO_DOGS`, `S.dogOut`). Kitchen has Feed/Pet buttons.
  - Shelter cooking: `kitchen()`/`cookItem()` in main.js (coffee, breakfast, lunch, dinner, snack, stay afterwards); morning coffee/breakfast buttons in the camp panel.
  - Hiker presets: `src/presets.js` (`HIKER_PRESETS`: look + pack colours + `dog` + optional `gear`/`kind`/`mode`), picked from the "Quick start hiker" select (`su_pre`) on the plan sheet in `trailui.js`. First entry "Corey & Ada" is the owner's own hiker. Add more by copying an entry.
  - Gait (`people/anim.js`): pelvis twist/roll is cancelled on the thighs (`pelvisInv`) so planted feet do not skate sideways; measured foot lateral slide 5-6 cm -> 2 cm with the `__game.player.update` probe.
- Test: `index.html?test` exposes `window.__game` (at, run, walk, trail.fire, S). Headless Chromium draws a blank 3D scene here, but DOM and logic can be checked.
- 2026-12 visuals pass: `sky.js` ATM uniforms `uWind/uWindDir` (gust fronts in the leaf vertex shader, `world.js` `wind()`), `uDapple` (leaf-gap light on ground), `uCloudSh` (cloud shadows on far hills), `uInv/uInvY` (morning valley cloud sea from ridges), `uRainbow`, `uFlash`; richer lit clouds + wisps in the sky dome. `post.js` adds bloom (1/4 + 1/8 size, off on Low), depth of field (`dof`, `focus`), lens raindrops (`lens`), regional grade (`tint/sat/contrast`, table `GRADES` in main.js), lightning flash, 28-sample sun shafts. `audio.js` gained `thunder()`, `drip()` and a running-water bed.
- Cinematic camera: `cfg.cine` (menu select `cineSel`, default on). After 14 s with no drag/wheel/arrow input, while walking in third person, `step()` blends to slow film shots (`SHOTS` in main.js, all inside the cleared trail corridor so no branch hits the lens). Any input blends back. HUD fades via `body.cine`.
- Test hooks (index.html?test): `__game.force` ({wind, inv, season}), `__game.fx.strike()/rainbow()`, `__game.wildlife.force(yaw, turkeys)/debugPlace()`, `__game.cine.idle()`, `__game.atm`.

- Hiker builds: creator has Export (downloads `hiker-build.json`, also copies it), Import (file) and Paste. `looks.js` `exportBuild`/`importBuild` validate every field against the creator lists. New hat `outdoor76` (AT gaiter) and pattern `grain`; beard `streak` adds a grey chin streak. Presets "Wrong Way" (hat `cowboy`, `look.glasses` shades), "K1tch3n Sink" (kilt bottom, `kitchensink` gear preset ~75 lb with `sink` custom items), "Grey Beard", "Walmart" and "Wingit & St Cloud" (new dog `cloud`, hat `headband`) in `presets.js`.
- The in-game creator (🙂 button) also has the ready-made hikers row (`HIKER_PRESETS`) with an "Also take their trail dog" checkbox, so presets can be picked mid-hike (look only; gear and hike are untouched).

## Hair, skin & headlamp (latest)
- New hair styles: bob, pigtails, dreads, topknot, afro, curly, slick, mohawk (looks.js HAIR_STYLES; region/painter in wear.js, thickness in person.js, hanging geometry in hair.js).
- Skin material is matte (low specular/sheen) to avoid the plastic night look; strands use a physical sheen material.
- Headlamp: a strap+lamp model on the head (Person opts.lamp, lampAim/lampMat). In third person the SpotLight lives in the scene at the lamp; in first person it is re-parented to the camera.
- Head gaze: main.js passes `gaze: [yaw, pitch]` (eased from yawOff/pitchOff, clamped ±1.3 rad / ±0.6 rad, hike mode only) to Person.update; anim.js splits it between neck and head, so the head-mounted headlamp points where the player looks.

## Visitor counter (owner only)
- src/visits.js: every visit POSTs to the AI Showcase worker (`/api/visit`, site `appalachian`; worker SITES must include it). Skipped when `adminKey` is in localStorage (same origin as the showcase owner page). Same-origin owner also gets a small "👁 N today 🔔" chip that polls `/api/admin/pulse` every 10s and chimes; regular visitors never see it. The numbers live on the showcase owner page (site filter "Appalachian Trail").
- Reference-inspired hair styles (from the user's hair_pack_part_1.glb, used as visual reference only, not shipped): sweep, waves, shag, hightail, lowtail, spiky, mane. Built in hair.js with `sheet()` (wavy curtains), `framing()`, `bangs()`, `spikes()`, `tail()`, `sideBraids()`. Pack straps lift over the chest on adult women (`bust` arg of buildStraps): the lift is applied before the taut pass and only over the bust, so on slim women the strap comes back to the ribs instead of looping out.
- Hair rebuild (draped): hanging hair now starts at a centre part / crown and lies on the scalp (`surf()` in hair.js, normal-offset over an ellipsoid near the crown) before falling (`drape()`, `around()`); per-vertex sway weight in attribute `hw` (physics.js uses it). Scalp cap: smooth hairline curve in wear.js, `grow` option in `shell()` keeps a ring past the edge that the texture alpha fades out (no stepped edge); hair is cut under hats and hats get thicker over hair. Sheets are wound so normals face out. Dreads/spiky rebuilt (scalp-following tubes, cones). Lab for checking hair: /home/claude/tools/hairlab (lab.js + shot.py).
- Removed hair styles sweep, hightail, lowtail, mane (owner asked). `OLD_HAIR` in looks.js maps them for old saves/imports (Person constructor + importBuild).
- Speed: fastest time-lapse is 20× (40× removed; old saves at 40 become 20).
- Cats: in `DOGS` (dog.js) with `cat: true` (`george` = Sir George, the owner's grey long-haired cat in a black harness, comes with the Glitch preset; `pumpkin`, `midnight`). `Dog.buildCat()` builds them (tabby canvas texture, 3-joint tail); `petWords(kind)` gives name/pronouns/icon for messages; cats eat 0.015 lb/mi and 0.15 lb per feed. Same no-pets zones as dogs.

- Shelter life (`social.js`): each camper has a bedtime (~7:36pm-midnight), walks to their own tent and is hidden until ~6:12-7:30am, then walks back to the fire. 7-12 tents ring the shelter (pad radius 12-15, never on the trail side). Shelters slide clear of road crossings (`shelter.js`). `__game.shelter` exposes the active shelter for tests.

- Named shelters (`shelter.js` STRUCTURES): partnership, penn, bryant, chestnut, roan are modeled on photos the user gave. Partnership Shelter has a "Order a pizza" button in the arrive panel (`orderPizza` in main.js, $18, 11am-9pm). `window.__shot = {eye:[x,y,z], at:[x,y,z]}` (shelter-local) is a test-only camera override.

- Boots Off Hostel: NOT placed on the trail (it is in Hampton, 3.7 mi off; you reach it from the Dennis Cove Road town menu by walking, thumbing or a shuttle). The unused 3D model (`landmarks.js` kind `bootsoff`, add it to SITES to show it): large brick house, dark check-in wing, deck, stage with stump seating, gravel yard, canoes, fence, a dozen people. It sits 30 m off the trail and 48 m up it so it clears the road crossing. Also listed as a hostel in `towns.js` (price is a guess). `__game.sites` and `__shot={site:"bootsoff",eye,at}` (site-local x/z, eye y above ground) are test hooks.

- 2026-12-16: Roads (`roads.js`) now follow the hillside contour with a cut bench, gentle grade and fading ends, so they never run into a mountain. Start screen has two cards (Peaceful Walk / Real Hike) that set `S.mode` and lock the mode row in the plan sheet (`lockMode` in `trailui.js` `setup`); peaceful hides the survival chips. HUD top lines compacted. `src/sections.js` = per-mile ecology table (trees/shrubs/cover lists, moss, rock, bloom tint) applied in `world.js` `buildChunk`/`plant`; new species hemlock, whitepine, pitchpine (tinted conifers, `SPTINT`). Test hook `window.__cam = {eye, at}` (world coords) overrides the camera under `?test`.
- Trail map: `src/trailmap.js` `drawTrailMap` (canvas, route from `D.latAt/lonAt`), opened by the 🗺️ HUD button (`openMap` in main.js, modal `#mapBox`); it links to Trail stats.

- 2026-12-16: Troutdale Depot (`src/depot.js` `buildDepot`, town mile 520, `T.depot`): red ribbed-steel store + hostel on the hill, built beside the road by `roads.js` (`hasDepot` option). Every other road town gets `buildShop` (storefront whose sign/props change for grocery/outfitter/meal/lodging). While in a town hub, `G.townScene(scn)` makes main.js put the player at `scn.stand` and the camera at `scn.view` (cleared on leaveTown). Depot grocery sells powdered donuts. Fixed: `SEE.uSeeP` line was swallowed by a `//` comment.
- 2026-12-16 (later): Road walks are real: `G.townWalk(path, cb)` (main.js) walks the hiker along `scn.path` (road shoulder from the crossing to the storefront, built in `roads.js`) and back on leaving; camera follows. In a town hub, `body.town` makes the dialog compact, dragging orbits the shopfront (yawOff/pitchOff), and the 👀 button hides the menu. Road clutter fix: road pads carry `road:true` (`onRoad` in world.js skips path props), the road bed pad is applied last, depot/shop lots use soft-bank `shape` pads.
- 2026-12-16 (OSM): `src/osm.js` fetches OpenStreetMap data live from Overpass (roads, buildings, lakes) and caches it in localStorage (`osm1:*`); fails quietly offline. `roads.js` prefetches ~3.5 km ahead and builds the road from the real polyline (`realRoad`), real name on the sign, real building footprints (extruded boxes, `bgroup`); rebuilds out of sight when data arrives late. `src/lakes.js` draws water polygons within 9 km (level = low shore height). The sandbox cannot reach Overpass, so test with a mocked route (/home/claude/tools/osm_test.py).
- Town stops: `STANDOFF.town` 11 m; `past[]` for towns clears 26 m away so turning round re-stops you; tapping a storefront (`trail.tapTown/openTown`) opens the menu. Title buttons: one tap (no confirm(), fullscreen requested at Start). Dialogs (#event/#arrive/#camp) are compact 2-column.
- 2026-12-16 (crossings): `src/crossings.js` (from the official ATC parking-area layer, ANST_Facilities/FeatureServer/2) has `SNAP` (town mile -> real crossing mile, so Marion stops at 534.53 right after Partnership Shelter, not at 535) and `ROADS` (345 more crossings with no services: the road is drawn, no stop). `roadOnly` in trailui.js feeds `roadPts` but is NOT in `points`. Hiker boxes: `hikerBox()` in `atTown` (button in grocery, lodging, outfitter), random free items from `BOX`, restocks every 3 days per town (`S.boxes`). `__game.D` exposed for tests.
- 2026-12-16: Preset "Hypno" (the developer; first in `HIKER_PRESETS`): wavy grey-flecked hair, full beard, cobalt fleece, trail runners, no dog, no tattoos, gear kit `hypno` (gear.js, custom items: pocket watch, Steam Deck, tripod, solar charger). Every shelter logbook (`culture.js` `logbook`) ends with an entry from "Hypno 🌀" (spiral signature + positive/funny line from `HYPNO`). `importBuild` now keeps the body sliders `bicep/legs/chest/butt` (exports had them but import dropped them).
- 2026-12-16: Preset "Trash Panda" (from the owner's photos; second in `HIKER_PRESETS`): bald, short grey beard, black headband, shades, olive sun shirt/shorts, blue pack, tan boots, forearm tattoos, yellow bandana, no dog.
- 2026-12-16: Trailer mode `index.html?trailer` (`src/trailer.js`, hooks in main.js: `TRAILER`, `trailerOn`, `tapi`): a start screen, 3-2-1, then the game plays itself through `SCENES` (mile, sun-relative hours like 'r+0.5'/'s-1.2'/'n+1', weather, camera moves, captions, optional `drone` free camera in the path frame and `fire`) with fades, letterbox bars and a WebAudio score (`score()`), ~100 s. No saving, no visit counter. Esc reloads. Test hooks `__game.tscene(i)` / `tframe(i, ts)`.

- 2026-12-16: Loading screen (`#loading` in page.html: title, progress bar `#loadBar`, message `#loadMsg`; `lp(pct, msg)` in main.js `boot()` paints the bar between heavy steps, then fades out). Automatic graphics: `cfg.autoQ` (default true; menu Graphics has "Auto (recommended)"). First visit with no saved quality: `guessQuality()` reads the GPU name, cores, memory and touch (SwiftShader/old Mali/Adreno/PowerVR -> low). While hiking, `watchPerf(rawDt)` measures 4 s windows; two slow windows (<27 fps) in a row step quality high -> med -> low with a toast, at most once per 12 s, never back up. Picking a fixed level in the menu sets `autoQ = false`. Disabled under `?test` and `?trailer`.
- 2026-12-16: Finish card: `finish()` (main.js) shows a card preview plus Share / Save buttons (`data-card="share|save"`). `finishCard(where)` draws a 1080x1350 canvas: the current summit view, trail name, route, six stats (days or FKT time, miles, feet climbed, nights, shelters, walking time), up to three journal photos (from `localStorage['at-hike-photos']`), mode/companion and the Pages URL. `shareCard()` uses the Web Share sheet with the PNG file where supported, otherwise downloads it. Test hooks `__game.finish()` and `__game.finishCard(where)`.
- Smoke tests used for the above live outside the repo; the quick checks are: load `index.html?test`, click `#goReal`, `__game.walk(true)`, `__game.run(sec)`, `__game.at(mile)`, `__game.finish()`.
- 2026-12-16: Set-piece stops (`src/pieces.js`, kind `piece`, `STANDOFF.piece` 8): Lemon Squeezer (pack weight decides if you get wedged), Presidentials above treeline (weather window: wait or push on), Mahoosuc Notch (pack off / pack on / bypass; falls when wet or tired), Kennebec River (canoe ferry 9 am-2 pm, wade is dangerous), Hundred Mile Wilderness (food check). Handler `atPiece(e, X)` is called from `HANDLE.piece` in trailui.js; Peaceful Walk shows the same choices with no energy/food cost. Add more by adding to `PIECES` and a branch in `atPiece`. Dev jump list includes them (🪨).
- 2026-12-16: Trail legs: `legsOf(S)` in main.js (smoothstep of miles hiked / 350). Real Hike (not FKT) only: speed x0.94..1.06, energy drain x1.12..0.82, toasts at 25/50/75/100% (`S.legsMark`), a "Trail legs" row in Stats.
- 2026-12-16: Hiking without a backpack: untick Backpack in the gear sheet (or pick the "No pack" preset). `Gear.packless(S)` (false when "Going without changes the hike" is off) limits water to 1 L (`U.cap`) and food to 5 lb (`U.foodCap`, clamped each frame in `advance`, shops use it too); only `Gear.PACKLESS_OK` items stay ticked, the rest are disabled in `gearui.js`. The hiker gets a hip belt, bottle holster and pouch (`buildHipKit` in people/pack.js, attached to the hips bone; spec `kind: 'none', hip: true`). The pack box is not built, so hair no longer avoids a phantom pack.
