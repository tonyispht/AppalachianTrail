import { seatLog, holdMug, sipOf, biteOf } from './sitting.js';
import * as Food from './food.js';
import { makeField } from './field.js';
import { lampButton } from './headlamp.js';
import { holdUke, playSong, SONGS } from './ukulele.js';
import { makeBreaks } from './breaks.js';
import { say, per, unit, pair, watchUnits, metric } from './units.js';
import * as THREE from 'three';
import * as D from './data.js';
import { trailMenu, markDone } from './trails.js';
import { ATM, SEE, makeSky, makeLights, applyTime, tuneShadow } from './sky.js';
import { World, buildPathIndex, groundH, waterAt, nearest, pads, clears, QUALITY, uOpen, onRoad } from './world.js';
import * as LAND from './land.js';
import { seedRoads } from './osm.js';
import { keep } from './store.js';
import { makeBridges } from './bridges.js';
import { emerald, ownBiome, rockiness, BIOME_NAME } from './biome.js';
import { makeTextures, loadPhoto, loadAmbient, loadGenerated } from './textures.js';
import { loadScans } from './flora.js';
import * as BUILD from './build.js';
import { makeHikers } from './hikers.js';
import { makeSlow } from './slow.js';
import { makeDance } from './dance.js';
import { Critter, KINDS, readyBeast } from './menagerie.js';
import { dexter } from './vanfolk.js';
import { makeSpirit, spiritBody } from './spirit.js';
import { makeFlight, isBird, flyOf } from './flight.js';
import { makeRush } from './rush.js';
import { makeRaptors } from './raptors.js';
import { isOwner } from './net.js';
import { wayRound } from './around.js';
import { startOffline, showOffline } from './offline.js';
import { startReport } from './report.js';
import { stoveGame } from './campgames.js';
import { makeJests, jestLine, awkward } from './jests.js';
import { makeRealism, senseSite, siteTags, siteLines, siteNight } from './realism.js';
import { makeBreath } from './breath.js';
import { balance, startWeight, weightLine, weightStats } from './bodyweight.js';
import { startDonor, isDonor, patchOn, sewPatch } from './donor.js';
import { startSteward, sewBadge } from './steward.js';
import { startNewver } from './newver.js';
import { named } from './trailname.js';
import * as BEAST from './beast.js';
const { loadTown } = BUILD; startOffline(/[?&#](test|trailer)/.test(location.href)); startNewver(/[?&#](test|trailer)/.test(location.href), () => save());
import { buildShelter } from './shelter.js';
import { openAnyMile, moveHike } from './anymile.js';
import { countDays } from './days.js';
import { makeFps } from './fps.js';
import { startGratitude } from './gratitude.js';
import { makeHole, makeDig, censor, makeView } from './cathole.js';
import { relieved, zeroPlan, restDay, zeroLine, MEALS_LB, DRINK } from './zero.js';
import { makeEase } from './ease.js';
import { onFoot, carInWay, besideCar, cars } from './traffic.js';
import { wakeRow, wakeSay, restOf } from './wake.js';
import { tentSpot, hammockSpot, buildWild, inBed } from './wildcamp.js';
import { canSwap, traders, quote, deals, trade } from './swap.js';
import { BEDS, bedOf, keepBed, bedName, bedNight, bedEditor, wideOf, useRenderer } from './bed.js';
import { makeSocial, isEvening, CHAT, fireTalk } from './social.js';
import { Dog, DOGS, bannedAt, petWords, dogName, isCat } from './dog.js';
import { SITES, buildSite } from './landmarks.js';
import { Post } from './post.js';
import { drawQR, openQR } from './qr.js';
import { menuTabs } from './menu.js';
import { closeCrosses } from './closex.js';
import { makeFx, dress } from './fx.js';
import { makeCreeks } from './creeks.js';
import { makeLakes } from './lakes.js';
import { makeWater } from './water.js';
import { makeWater as makeWaves } from './waves.js';
import { makeFontanaLake } from './fontana.js';
import { makeWildlife } from './wildlife.js';
import { makeSmallWild } from './smallwild.js';
import { makeAudio } from './audio.js';
import { statsHTML, estimates, fmtHours } from './stats.js';
import { secOf, goalOf, boundsOf, coveredMiles } from './section.js';
import { makeSections } from './sectionrun.js';
import * as J from './journey.js';
import * as WX from './weather.js';
import * as U from './supplies.js';
import * as Gear from './gear.js';
import { bearCountry } from './culture.js';
import { PRICE } from './towns.js';
import { zoneAt } from './places.js';
import { createTrail } from './trailui.js';
import { initDev, forgetHome } from './dev.js';
import { town, inDamascus } from './damascus.js';
import { openTrailMap } from './trailmap.js';
import { clamp, lerp, smooth, noise2, PREVIEW, file, KEYX } from './util.js';
import { loadPeople, loadFaces, loadLife } from './people/body.js';
import { prepare as prepareClothes, ready as clothesReady } from './people/wardrobe.js';
import { Person } from './people/person.js';
import { wearHiker, shareHiker, shareName } from './myhiker.js';
import { openBackup, backupNote, BACKUP_KEY } from './backup.js';
import { startLink } from './link.js';
import { packFromGear } from './people/pack.js';
import { modernise, defaultLook } from './people/looks.js';
import { makePassers } from './people/crowd.js';
import { passerLine } from './passerby.js';
import { makeFullBtn } from './fullscreen.js';
import { dixieNext, seen as dixieSeen } from './dixie.js';
import { spoonNext, hangSpoon, isSpoon } from './spoonman.js';
import { makeTutorial } from './tutorial.js';
import { openCreator } from './people/creator.js';
import B from '../data/blobs.js';
import { countVisit, ownerChip } from './visits.js';
import { startStats, track, lookSummary } from './telemetry.js';
import { startBoard, nudge as boardNudge, post as boardPost, openBoard, fetchBoard, posting as boardPosting } from './board.js';
import { drawStatsCard } from './card.js';
import { makeTrailer } from './trailer.js';
import { presetById } from './presets.js';
import { PRIVIES, SHELTER_PRIVY } from './privies.js';
import { STUMBLES, HANGOVER, NO_RUSH_LOOK, noRushTent, noRushChair, mug, helicopter, RESCUE } from './townlife.js';

const $ = (id) => document.getElementById(id);
const TEST = /[?&#]test/.test(location.href);
const TRAILER = !TEST && /[?&#]trailer/.test(location.href);     // ?trailer: the game plays itself through its best places (src/trailer.js)
let clean = null, cleanTap = 0;                                                        // the maker's clean screen for filming: see setClean()
let trailerCam = null, trailerOn = false, trailerFov = 0, trailer = null;
const show = (id, on = true) => $(id).classList.toggle('hidden', !on);
const PACES = [[1, '1× watching in real time'], [2, '2× faster viewing'], [4, '4× fastest viewing']];   // time-lapse only: same hike, quicker to watch
const HSPEEDS = [[0.7, 'Leisurely (2.2 mph)'], [0.85, 'Easy (2.6 mph)'], [1, 'Normal (3.1 mph)'], [1.2, 'Brisk (3.7 mph)'], [1.4, 'Fast (4.3 mph)']];
const SHELTERS = D.META.shelters;

/* ---------- saved hike ---------- */
const fresh = () => ({ said: [], s: 0, hiked: 0, walkSec: 0, hikerSec: 0, restSec: 0, up: 0, down: 0, nights: 0, meals: 0, visited: [], done: {}, energy: 100, hour: 7.6, day: 1, wet: 0, wseed: 1 + Math.floor(Math.random() * 1e9),
  name: '', route: 'nobo', leg: 1, back: false, retraced: 0, start: J.DEFAULT_START.nobo, mpd: 16, gear: null, custom: [], waterCap: 3, gearFx: true, sick: 0, water: 3, food: 8, blisters: 0, moleskin: 0, kits: 2, zeros: 0, zeroDays: 0, met: {}, past: {}, journal: [], logs: {}, look: null, mode: 'challenge', type: 'hiker', cash: 1500, cash0: 1500, fktStop: 0, fkt: null, bw: 0, bw0: 0, bwT: null, bwFood: 0, bonusKcal: 0, bwShown: 0, bwMark: 0, dog: null, dogOut: false, boxes: {}, swap: null, plan: null, sec: null, secs: [], legsMark: 0,
  pee: 15, poo: 10, gutP: 0, gutB: 0, needT: null, wLast: 3, fLast: 8, needMark: {}, eatDay: 0, eatN: {}, privies: 0, catholes: 0, lnt: 0, soil: 0, dirty: 0, damp: 0, washes: 0, picnics: 0,
  mice: 0, buzz: 0, buzzT: null, buzzPeak: 0, hang: 0, stumbleMi: 0, yellow: 0, aqua: 0, skips: [], offMi: 0, falls: 0, noRush: 0, parch: 0, spent: 0, chill: 0, collapses: 0, dares: 0, cid: '',
  batt: 100, lamp: 100, lampM: 2, lampSaid: 0, bank: 200, fuel: 100, filterIce: 0, tentWet: 0, noro: 0, noroIn: 0, noroSafe: 0, noroN: 0, pantry: null, pantryAt: 0, states: [], tunes: 0, hangs: 0, ache: null, ibuT: 0, ibuN: 12, slips: 0, spiders: 0, dryAt: null, acheSaid: null, layerT: -99, post: null, hhSaid: 0 });
let S = fresh(), started = false, townScene = null, townWalk = null;
const tcam = { zoom: 1, px: 0, pz: 0 };                       // free camera outside a shop: zoom and pan
const inTown = () => !!townScene && mode !== 'hike' && !townWalk && !bathSpot;
const cfg = { pace: 1, hs: 1, autoQ: true, quality: matchMedia('(pointer: coarse)').matches ? 'med' : 'high', weather: 'auto', dayLen: 24, hpd: 8, view: 'third', camDist: 4, cine: 0, cineV: 2 };
let hadQuality = false;
function readHike() {                                    // also called again when a newer hike came in from a linked device while loading
try {
  const v = JSON.parse(localStorage.getItem('at-hike-v1' + KEYX) || (PREVIEW && localStorage.getItem('at-hike-v1')) || 'null');
  if (v?.S) { const f = fresh(); for (const k in f) if (typeof f[k] === 'number' && k in v.S && (v.S[k] === null || typeof v.S[k] === 'object' || !Number.isFinite(+v.S[k]))) delete v.S[k]; }      // a damaged number falls back to its default
  if (v) { S = Object.assign(fresh(), v.S); Object.assign(cfg, v.cfg); if ((v.cfg?.cineV || 0) < 2) cfg.cine = 0;   /* cinematic camera is now off by default, including for existing saves (they can turn it back on in the menu) */ hadQuality = !!v.cfg?.quality; }
} catch {}
Gear.ensure(S);
// until 2026-12-25 a Peaceful Walk could sleep in anything: a hike from then keeps what it last slept in, now in the pack
if (!S.bedPack) { if (S.mode === 'peaceful' && S.hiked > 1 && S.bed?.kind && S.bed.kind !== 'cowboy' && !Gear.shelters(S).some((g) => Gear.kindOf(g.v) === S.bed.kind)) { const g = S.gear.shelter; g.v = S.bed.kind; g.on = true; delete g.oz; delete g.cost; } S.bedPack = 1; }
if (!PACES.some((p) => p[0] === cfg.pace)) cfg.pace = cfg.pace > 4 ? 4 : 2;
if (!HSPEEDS.some((p) => p[0] === cfg.hs)) cfg.hs = 1;
}
readHike();
let frozen = false;      // a backup was just loaded: the page reloads, and nothing may be saved over it
let saveBad = 0;
const save = () => { if (TEST || TRAILER || frozen) return; if (keep('at-hike-v1' + KEYX, JSON.stringify({ S, cfg }), 'at-hike-photos' + KEYX)) { saveBad = 0; return; } if (Date.now() - saveBad > 12e4) { saveBad = Date.now(); toast('Your hike could not be saved', 'this browser has no room, or is in a private window. ☰ > Back up keeps a copy', 10); } };
// phones close pages without a word: keep the hike the moment it goes out of sight
const saveNow = () => { if (started && mode !== 'title') save(); }; addEventListener('pagehide', saveNow); document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
// linked devices (src/link.js): start after the two savers above, so what goes online is the newest
const link = startLink({ get here() { return HERE; }, save: saveNow, freeze: (v = true) => { frozen = v; }, pause: () => { closeAll(); setWalking(false); }, note: (m) => backupNote(m) }, TEST || TRAILER || !!PREVIEW);

/* ---------- renderer and scenes ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
useRenderer(renderer);

// First visit: pick graphics from what the device is (GPU name, cores, memory, touch). The frame loop then lowers it if play is choppy.
function guessQuality() {
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const coarse = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    if (/swiftshader|llvmpipe|software|mali-(t\d+|g[2-5]\d\b|[2-4]\d\d\b)|adreno \(tm\) [1-5]\d\d|powervr|videocore/i.test(gpu)) return 'low';
    if (cores <= 4 && mem <= 2) return 'low';
    if (coarse && /adreno \(tm\) (7[3-9]\d|8\d\d)|immortalis|mali-g(71[05]|72\d|9\d\d)|xclipse|apple (a1[5-9]|m\d)/i.test(gpu) && mem >= 6) return 'high';      // phones from about 2023 on
    if (coarse) return cores >= 8 && mem >= 4 ? 'med' : cores <= 4 ? 'low' : 'med';
    if (/intel.*(hd|uhd|iris)|radeon.*(vega|graphics)/i.test(gpu) && !/arc|iris xe max/i.test(gpu)) return 'med';
    return cores <= 4 ? 'med' : 'high';
  } catch { return cfg.quality; }
}
if (!TEST && !TRAILER && (!hadQuality || (cfg.autoQ && cfg.gfx !== 2))) cfg.quality = guessQuality();      // gfx 2: the plants were rebuilt (December 2026) and cost far less, so every device is judged afresh
else if (cfg.autoQ && ['low', 'med', 'high'].includes(cfg.nextQ)) cfg.quality = cfg.nextQ;
cfg.nextQ = ''; cfg.gfx = 2;
{ const qp = (location.href.match(/[?&#]q=(low|med|high|ultra)\b/) || [])[1]; if (qp) { cfg.quality = qp; cfg.autoQ = false; } }   // ?q=ultra forces a level (never saved over a menu choice until you change it)
if (!QUALITY[cfg.quality]) cfg.quality = 'high';
const QORDER = ['ultra', 'high', 'med', 'low'], QNAME = { ultra: 'Ultra', high: 'High', med: 'Medium', low: 'Low' }, perf = { n: 0, sum: 0, grace: 3, since: 99, slow: 0, fast: 0, warned: false };
const tipSeen = () => { try { return !!localStorage.getItem('at-ultra-tip'); } catch { return true; } };
// watch real frame times while hiking. Auto: two slow windows in a row step the graphics down one level, and a long run at full speed on High
// earns a one-time hint about Ultra. A fixed Ultra choice is never changed behind your back: it only suggests High if it is choppy.
let resK = 1;                 // adaptive resolution (automatic graphics only): a few pixels fewer keeps it smooth long before anything looks different
function watchRes(fps) {
  if (!cfg.autoQ) { if (resK !== 1) { resK = 1; resize(); } return false; }
  if (fps < 45 && resK > 0.76) { resK = Math.max(0.75, resK - (fps < 34 ? 0.15 : 0.08)); perf.up = 0; perf.tried = (perf.tried || 0) + 1; perf.grace = 0.6; resize(); return true; }
  if (fps > 57 && resK < 1 && (perf.tried || 0) < 6) { if (++perf.up >= 3) { perf.up = 0; resK = Math.min(1, resK + 0.08); perf.grace = 0.6; resize(); } } else perf.up = 0;
  return false;
}
// Graphics may go up again, but only at the next start, so the woods never change around you. A level that proved too much is not tried again for a week
function climb(fps) {
  if (!cfg.autoQ) return; perf.good = fps >= 55 && resK > 0.98 ? (perf.good || 0) + 1 : 0; if (perf.good !== 14) return;
  const up = QORDER[QORDER.indexOf(cfg.quality) - 1]; if (!up || up === 'ultra' || (cfg.tooMuch?.q === up && Date.now() - cfg.tooMuch.t < 6048e5)) return; cfg.nextQ = up; save();
}
function watchPerf(dt) {
  perf.since += dt;
  const ultraFixed = cfg.quality === 'ultra' && !cfg.autoQ, auto = cfg.autoQ, tip = cfg.autoQ && cfg.quality === 'high' && !tipSeen();
  if (TEST || TRAILER || !started || mode !== 'hike' || document.hidden || !(auto || ultraFixed)) { perf.n = perf.sum = 0; perf.f = []; return; }
  if (perf.grace > 0) { perf.grace -= dt; perf.n = perf.sum = 0; perf.f = []; return; }
  perf.n++; perf.sum += dt; (perf.f ||= []).push(dt);
  if (perf.sum < 3 && perf.n < 150) return;                 // a window is 3 real seconds (or 150 frames on a fast screen)
  const L = perf.f.sort((a, b) => a - b), fps = 1 / L[Math.floor(L.length * 0.6)]; perf.f = []; perf.n = perf.sum = 0;      // the usual frame: a hitch while something loads says nothing about the device
  climb(fps);
  if (watchRes(fps)) return;
  if (tip) {
    perf.fast = fps >= 57 ? perf.fast + 1 : 0;
    if (perf.fast >= 5) { try { localStorage.setItem('at-ultra-tip', '1'); } catch {} perf.fast = 0; toast('Your device is running High at full speed', 'want it even prettier? Menu › Graphics › Ultra', 8); }
  }
  if (ultraFixed) {
    if (fps < 24) { if (++perf.slow >= 2 && !perf.warned) { perf.warned = true; toast('Ultra is heavy for this device', 'for smoother play: Menu › Graphics › High', 7); } } else perf.slow = 0;
    return;
  }
  if (fps >= 27) { perf.slow = 0; return; }
  if (cfg.quality === 'low' || ++perf.slow < 2 || perf.since < 12) return;
  perf.slow = 0; perf.since = 0; perf.grace = 3; resK = 0.85; perf.tried = 0;
  cfg.tooMuch = { q: cfg.quality, t: Date.now() }; cfg.nextQ = '';
  cfg.quality = QORDER[Math.min(3, QORDER.indexOf(cfg.quality) + 1)];
  applyQuality(); save(); track('lowfps', { to: cfg.quality });
  toast('Graphics lowered for smoother play', `now ${QNAME[cfg.quality]} · change under Menu › Graphics`, 5);
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.autoClear = false;
const scene = new THREE.Scene(), farScene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, 1, 0.12, 3200), farCam = new THREE.PerspectiveCamera(68, 1, 120, 200000);
const lights = makeLights(scene), farLights = makeLights(farScene);
farLights.sun.castShadow = false;
farScene.add(makeSky());
const lampP = new THREE.Vector3(), lampD = new THREE.Vector3();
const headlamp = new THREE.SpotLight(0xfff0d0, 0, 34, 0.55, 0.55, 1.2);
headlamp.position.set(0.1, 0.12, 0); camera.add(headlamp, headlamp.target); headlamp.target.position.set(0, -0.35, -4);
scene.add(camera);
renderer.debug.checkShaderErrors = TEST && !/[?&]real/.test(location.search);      // asking for the error text makes the game wait for the graphics chip
const post = new Post(renderer), ease = makeEase(renderer, scene, camera, { mine: (x) => x === player?.group || x === dog?.root || x === self?.group, target: () => post.rt });
const audio = makeAudio();
let tour = null, world, trail, fx, bridges, creeks, lakes, water, waves, swimOn = false, swimK = 0, swimSaid = 0, jumpY = 0, jumpV = 0, jumped = false, wade = { depth: 0, y: 0, sd: 99 }, fontanaLake, wildlife, smallWild, raptors, nightNow = 0, sunNow = { rise: 6.1, set: 20.4, high: 0.92 }, tempNow = 60, seasonNow = { bare: 0, fresh: 0, autumn: 0, snow: 0 };

// drifting motes by day, fireflies by night
const MOTES = 640, moteGeo = new THREE.BufferGeometry(), motePos = new Float32Array(MOTES * 3);
for (let i = 0; i < MOTES * 3; i++) motePos[i] = Math.random() * 24 - 12;
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const moteMat = new THREE.PointsMaterial({ size: 0.035, color: 0xfff4c8, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
const motes = new THREE.Points(moteGeo, moteMat); motes.frustumCulled = false; scene.add(motes);
let moteN = 220; moteGeo.setDrawRange(0, moteN);   // Ultra shows 640 drifting motes (dust and pollen glinting in the light shafts)

// rain streaks in a box that travels with the hiker
const DROPS = 1500, rainPos = new Float32Array(DROPS * 6), drops = Array.from({ length: DROPS }, () => [Math.random() * 18 - 9, Math.random() * 11, Math.random() * 18 - 9, 8 + Math.random() * 3]);
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.LineBasicMaterial({ color: 0x9fb0c0, transparent: true, opacity: 0, depthWrite: false });
const rainLines = new THREE.LineSegments(rainGeo, rainMat); rainLines.frustumCulled = false; rainLines.visible = false; scene.add(rainLines);
function fallRain(dt, amt) {
  rainLines.visible = amt > 0.02; if (!rainLines.visible) return;
  rainMat.opacity = 0.22 * amt;
  const c = camera.position, wrap = (v) => ((v + 9) % 18 + 18) % 18 - 9;
  for (let i = 0; i < DROPS; i++) {
    const d = drops[i]; d[1] -= d[3] * dt; if (d[1] < 0) d[1] += 11;
    const x = c.x + wrap(d[0] - c.x), z = c.z + wrap(d[2] - c.z), y = c.y - 4 + d[1], k = i * 6;
    rainPos[k] = x; rainPos[k + 1] = y; rainPos[k + 2] = z; rainPos[k + 3] = x + 0.03; rainPos[k + 4] = y + d[3] * 0.032; rainPos[k + 5] = z + 0.015;
  }
  rainGeo.attributes.position.needsUpdate = true;
}
// below freezing the same showers fall as snow
const FLAKES = 6400, flakePos = new Float32Array(FLAKES * 3), flakeGeo = new THREE.BufferGeometry();
const flk = Array.from({ length: FLAKES }, () => [Math.random() * 18 - 9, Math.random() * 11, Math.random() * 18 - 9, 8 + Math.random() * 3]);
flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
const flakeMat = new THREE.PointsMaterial({ size: 0.045, color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
const flakes = new THREE.Points(flakeGeo, flakeMat); flakes.frustumCulled = false; flakes.visible = false; scene.add(flakes);
// `amt` 0..1 = how hard it snows, `biz` 0..1 = blizzard: more flakes, blown sideways by the wind, bigger and wilder
const flown = { t: 0, x: 0, y: 0, z: 0, a: 0, b: 0 };      // how far the snow has blown so far
function fallSnow(t, amt, biz = 0) {
  flakes.visible = amt > 0.02; if (!flakes.visible) return;
  const c = camera.position, wrap = (v) => ((v + 9) % 18 + 18) % 18 - 9, n = Math.min(FLAKES, Math.floor(1400 * amt + 5000 * biz));
  const wd = ATM.uWindDir.value, q = flown, dt = Math.min(0.1, Math.max(0, t - q.t)), drift = dt * (0.35 * amt + 9 * biz), sway = 0.4 + 1.1 * biz; q.t = t; q.x += wd.x * drift; q.z += wd.y * drift; q.y += dt * (1 + 0.9 * biz) * 0.11; q.a += dt * (0.8 + biz); q.b += dt * (0.6 + biz);
  for (let i = 0; i < n; i++) {
    const d = flk[i], k = i * 3, y = ((d[1] - q.y * d[3]) % 11 + 11) % 11;
    flakePos[k] = c.x + wrap(d[0] + q.x + Math.sin(q.a + i) * sway - c.x);
    flakePos[k + 1] = c.y - 4 + y;
    flakePos[k + 2] = c.z + wrap(d[2] + q.z + Math.cos(q.b + i) * sway - c.z);
  }
  flakeMat.size = 0.075 + 0.07 * biz; flakeMat.opacity = 0.85 + 0.1 * biz;
  flakeGeo.setDrawRange(0, n); flakeGeo.attributes.position.needsUpdate = true;
}
// showers come and go with the trail clock
// In a Real Hike the weather is never yours to choose: it follows the season, the place and the hiker's clock (weather.js). Peaceful Walk may pick from the menu.
const wxFree = () => TEST || TRAILER || S.mode === 'peaceful';
// the clock (time of day, length of a day, time standing still) may be set on a Peaceful Walk only; a Real Hike that is visiting someone looks peaceful but is not
let visitOf = null, visitFree = false;
const clockFree = () => { if (!S.visit) return S.mode === 'peaceful'; if (visitOf !== S.visit) { visitOf = S.visit; visitFree = guideOk(); } return visitFree; };
// Peaceful Walk, standing still: a day takes the minutes that were chosen, also at 4x (it took a quarter of them), and the clock waits while a menu is open or the game is loading (PCT-15)
const clockHeld = () => clockFree() && !!document.querySelector('.modal:not(.hidden),#sheet:not(.hidden),#trlLoad,#reportBox,#replyBox,#donorBox,dialog[open]');
const DAY_LEN = 1440, dayLen = () => (clockFree() ? cfg.dayLen : DAY_LEN);      // minutes for a day while you stand still; 1440 = real time, the same clock as hiking
const wx = () => (!wxFree() ? 'auto' : S.visit && S.vwx && cfg.weather === 'auto' ? S.vwx : cfg.weather);      // while you visit a real hiker: the weather they really have
const NOWX = { rain: 0, snow: 0, blizzard: 0, sky: 0, air: 0, wind: 0, thunder: 1, mist: 0, inCloud: 0 }, dryT = (h) => J.temperature(trail.date(), D.latAt(S.s), D.eleAt(S.s), (S.hour + h) % 24, 0);
const skyAt = (h = 0) => WX.weatherAt(S.wseed, (S.day - 1) * 24 + S.hour + h, trail.date(), D.latAt(S.s), D.eleAt(S.s), dryT(h));
let WXN = NOWX, cloudA = 0;
const lookWx = () => { WXN = wx() !== 'auto' || !trail ? NOWX : S.fest ? { ...NOWX, thunder: 0 } : skyAt(); };
const airNow = () => (wx() === 'auto' && !S.fest ? skyAt().air : 0);      // how much warmer or colder than normal the air is
const rainNow = () => (wx() === 'auto' ? WXN.rain : wx() === 'rain' ? 1 : 0);
// boggy ground that holds water whatever the weather: Vermont mud, Maine flats, NJ and Mahoosuc boardwalks
const boggy = (m) => (m > 1353 && m < 1356) || (m > 1600 && m < 1750 && noise2(m * 2.3, 41) > 0.62) || (m > 1933.75 && m < 1933.98) || (m > 2000 && noise2(m * 1.7, 9) > 0.6) ? 0.75 : 0;
let whiteoutK = 0;
let rainA = 0, snowA = 0, blizA = 0, snowCover = 0;     // snowing / blizzard strength 0..1, and how deep the new snow lies
const skyWord = () => WX.nameOf({ rain: rainA, snow: snowA, blizzard: blizA, sky: cloudA, thunder: WXN.thunder && rainA > 0.3 ? 1 : 0, fogNow }, nightNow > 0.5);
const snowNow = () => wx() === 'auto' ? Math.max(WXN.snow, WXN.blizzard) : wx() === 'snow' ? 0.8 : wx() === 'blizzard' ? 1 : 0, blizNow = () => (wx() === 'auto' ? WXN.blizzard : wx() === 'blizzard' ? 1 : 0);

function resize() {
  const q = QUALITY[cfg.quality], w = innerWidth, h = innerHeight;
  let pr = Math.min(window.devicePixelRatio || 1, q.pr) * resK;
  if (q.ultra) pr = Math.max(1, Math.min(pr, Math.sqrt(4.6e6 / (w * h))));      // Ultra never draws more than ~4.6 megapixels (but never below native)
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  post.setSize(Math.round(w * pr), Math.round(h * pr), q.msaa, cfg.quality !== 'low', !!q.ultra);
  camera.aspect = farCam.aspect = w / h;
  camera.fov = farCam.fov = w < h ? 76 : 62;
  camera.updateProjectionMatrix(); farCam.updateProjectionMatrix();
  drawProfile.dirty = true;
}
addEventListener('resize', () => resize());

function applyQuality() {
  const q = QUALITY[cfg.quality];
  lights.sun.shadow.mapSize.set(q.shadow, q.shadow);
  lights.sun.shadow.map?.dispose(); lights.sun.shadow.map = null;
  tuneShadow(lights, q); ATM.uUltra.value = q.ultra ? 1 : 0; post.shadow = lights.sun.shadow;
  moteN = q.ultra ? MOTES : 220; moteGeo.setDrawRange(0, moteN);
  world.setQuality(cfg.quality);
  resize();
}

/* ---------- player ---------- */
const CAM_PITCH = -0.38;      // the usual view: from above and behind, looking down the trail (owner's choice)
let walking = false, yawOff = 0, pitchOff = 0, heading = 0, gradeS = 0, phase = 0, curSpeed = 0, mode = 'title';
let active = null, pending = null, camp = null, toastT = 0, lastBio = '', hudT = 0, saveT = 0, shadowT = 0;
const P = new THREE.Vector3(), A = {}, Bp = {};
// walking speed on a slope, m/s. Tobler's formula up to its flat value, but with gentler losses: on true-to-scale land his climbs were a crawl (owner, 2026-12-24)
const tobler = (g) => (g > 0 ? 1.4 * Math.exp(-1.9 * g) : g > -0.05 ? 1.4 - g * 5.3 : 1.665 * Math.exp(2.3 * (g + 0.05)));
const mile = () => S.s / D.MI;
const dir = () => J.dirOf(S);
const shelterAhead = (back) => dir() > 0 ? SHELTERS.find((h) => h.m * D.MI > S.s - back) : [...SHELTERS].reverse().find((h) => h.m * D.MI < S.s + back);

/* ---------- you, seen from behind ---------- */
let gazeY = 0, gazeP = 0;
let player = null, playerKey = '', running = false, passers = null, hikers = null, cheerT = 0, camY = null, shoulder = 0, playerYaw = null;
const playerSpec = () => { const pk = packFromGear(S, Gear), c = S.look?.pack || {}; if (S.slack && pk.kind !== 'none') { pk.kind = 'frameless'; pk.liters = 18; pk.pad = null; }   /* slackpacking: a day pack */ if (pk.liters) pk.liters = Math.round(pk.liters / 3) * 3;   // steps, so eating and drinking do not rebuild the hiker every few seconds
  return { ...pk, color: c.color || undefined, accent: c.accent || undefined }; };
function ensurePlayer(force) {
  if (!S.look) S.look = defaultLook();
  const spec = playerSpec(), lamp = !Gear.lacks(S, 'lamp'), key = JSON.stringify([S.look, spec, cfg.quality === 'low' ? 0 : cfg.quality === 'med' ? 1 : 2, lamp, S.tag || 0]);
  if (!force && player && key === playerKey) return;
  if (player && !clothesReady(modernise(S.look))) { prepareClothes(S.look).then(() => ensurePlayer(force)); return; }      // stay as you are until the new clothes have arrived
  playerKey = key;
  const old = player, low = cfg.quality === 'low';
  const fine = cfg.quality === 'high' || cfg.quality === 'ultra';
  player = new Person(S.look, { pack: spec, lamp, res: low ? 256 : 512, skinRes: low ? 512 : 1024, div: low ? 2 : 1, skinDiv: low ? 4 : fine ? 1 : 2 });
  player.onbuild = () => { if (S.tag && player.pack) hangTag(player.pack, S.tag); if (S.spoon && player.pack) hangSpoon(player.pack); if (patchOn()) sewPatch(player, true); sewBadge(player); breaks.hang(player); };
  // a rebuilt model takes over the old one's place at once (it used to be hidden for a frame: a flash)
  if (old) { player.group.visible = old.group.visible; player.group.position.copy(old.group.position); player.group.rotation.copy(old.group.rotation); } else player.group.visible = false;
  scene.add(player.group);
  if (S.tag && player.pack) hangTag(player.pack, S.tag); if (S.spoon && player.pack) hangSpoon(player.pack); if (patchOn()) sewPatch(player, true); sewBadge(player); breaks.hang(player);
  if (old) old.dispose();
}
// the numbered tag thru-hikers hang on their packs: a small rounded triangle on a cord
function hangTag(pack, n) {
  const b = new THREE.Box3(), q = new THREE.Box3(); pack.traverse((o) => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); o.updateMatrix(); if (o.parent === pack) b.union(q.copy(o.geometry.boundingBox).applyMatrix4(o.matrix)); } }); if (b.isEmpty()) return;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#e07a1f'; g.beginPath(); g.moveTo(64, 6); g.quadraticCurveTo(116, 48, 118, 108); g.quadraticCurveTo(64, 130, 10, 108); g.quadraticCurveTo(12, 48, 64, 6); g.fill(); g.strokeStyle = '#fff4dc'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff4dc'; g.textAlign = 'center'; g.font = 'bold 34px sans-serif'; g.fillText(String(n), 64, 98); g.font = 'bold 26px sans-serif'; g.fillText('A.T.', 64, 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.5, side: THREE.DoubleSide })); m.position.set(b.max.x * 0.55, b.min.y + (b.max.y - b.min.y) * 0.62, b.min.z - 0.012); m.rotation.y = Math.PI; m.rotation.z = 0.12; pack.add(m);
}
let jests = null, realism = null;
// breath: a long run leaves you winded for a while (breath.js). Only on a Real Hike, and never for a bird
const breath = makeBreath(); let sprintK = 0;
function breathe(dt, moving) {
  if (!started || mode !== 'hike' || S.mode === 'peaceful' || beastNow() || flight.air) return breath.reset();
  const run = running && moving, say = breath.tick(dt * Math.min(4, paceNow()), { effort: run ? (sprintK > 0.35 ? 2 : 1) : moving ? 0.5 : 0, grade: roam ? 0 : D.gradeAt(S.s) * dir(), load: U.packDrain(S), legs: legsOf(S), fit: S.type === 'fkt' });
  if (say === 'out') { setRunning(false); toast('Out of breath', 'hands on your knees. You go slowly until you have it back', 5); } else if (say === 'back') toast('You have your breath back', '', 2.5);
  audio.pant?.(dt, breath.out ? 1 : run && breath.left < 0.35 ? 0.5 : 0);
}
function setRunning(v) {
  if (v && breath.out) return toast('Catch your breath first', 'then you can run again', 3);
  running = !!v && S.energy > 12;
  $('runBtn').classList.toggle('on', running);
  if (v && !running) toast('Too tired to run', 'rest or eat first', 3);
}
function setView(v) { cfg.view = v; $('viewSel').value = v; $('viewBtn').textContent = v === 'third' ? '🎥' : '👁️'; save(); }

function dirAt(s) {
  const d = dir(), c = (v) => clamp(v, 0, D.TOTAL_M);
  D.pathPos(c(s - 2.5 * d), A); D.pathPos(c(s + 8 * d), Bp);
  return Math.atan2(-(Bp.x - A.x), -(Bp.z - A.z));
}
// the real land comes in pieces as you walk (src/land.js); if you land somewhere it has not reached yet, the ground is laid again as soon as it has
let stepOff = 0, stepS = -1e9, landT = 0, landS = -1e9, landWait = false, farT = 0, hzT = 0;
function fetchLand(force) {
  if (flight.air || farOut) return birdLand(force);
  if (!force && Math.abs(S.s - landS) < 250) return; landS = S.s; const s = S.s, had = LAND.ready(s), p = LAND.want(s, D.latAt(s), D.lonAt(s));
  if (!had && !landWait) { landWait = true; p.then(function lay() {
    if (['event', 'arrive', 'camp'].includes(mode) || !$('sheet').classList.contains('hidden') || townWalk) return setTimeout(lay, 700);        // never pull the ground (and a menu) from under someone
    landWait = false; if (Math.abs(S.s - s) > 900) return fetchLand(true); if (LAND.ready(S.s) && world) { rebase(); warm(); drawProfile.dirty = true; }
  }); }
  return p;
}
LAND.land.onload = (a, b, sec) => {
  for (const r of sec.h.roads) { const w = r.w; for (const e of [{ s: r.m * D.MI }, ...(trail?.points || []).filter((q) => q.kind === 'town' && Math.abs(q.s - r.m * D.MI) < 100)]) seedRoads(D.latAt(e.s), D.lonAt(e.s), w); } if (world && !landWait && b > S.s - 1500 && a < S.s + 1500) { world.midC = null; world.dirty = true; } };
LAND.land.onfar = () => { clearTimeout(farT); farT = setTimeout(() => { if (world?.farC) world.farC = [1e9, 1e9]; }, 700); };
LAND.land.onhz = () => { clearTimeout(hzT); hzT = setTimeout(() => { if (world?.hzC) world.hzC = [1e9, 1e9]; }, 700); };
// stand on the path again, without the walk back (a new hike, a move, or lost)
function noRoam() { flight.off(); roam = null; sitesFound = null; document.body.classList.remove('roam'); }
function rebase() {
  fetchLand(true);
  for (const [m, o] of privyObjs) { o.removeFromParent(); const i = pads.indexOf(o.userData.pad); if (i >= 0) pads.splice(i, 1); privyObjs.delete(m); }
  for (const o of bathMarks) o.removeFromParent(); bathMarks.length = 0;
  let ro = null, away = null; if (roam && (flight.air || farOut)) away = [D.latOf(roam.z), D.lonOf(roam.x)]; else if (roam) { const q = D.pathPos(S.s, {}); ro = [roam.x - q.x, roam.z - q.z]; if (Math.hypot(ro[0], ro[1]) > 900) { ro = null; noRoam(); } }          // moved somewhere else on the trail since: start on the path
  if (kept) { kept.social?.dispose(); kept.dispose(); kept = null; }
  if (active) { active.social?.dispose(); active.dispose(); active = null; } clears.length = 0;     // (the campers and tents too, or they hang in the air over the new ground)
  for (const o of sites.values()) o.dispose();
  sites.clear();
  trail.reset();
  pads.length = 0; fontanaLake?.reset();
  if (away) { D.setFrameAt(S.s, away[0], away[1]); roam.x = roam.z = 0; if (flight.air) { flight.shift(0, 0); rush.lost(); } } else D.setFrame(S.s); world.reset(); buildPathIndex(S.s); world.setVistas(S.s);
  heading = away ? roam.yaw : dirAt(S.s);
  if (ro) { const q = D.pathPos(S.s, {}); roam.x = q.x + ro[0]; roam.z = q.z + ro[1]; heading = roam.yaw; }
  jests?.reset(); realism?.reset(); passers?.reset(); creeks?.reset(); bridges?.reset(); lakes?.reset(); water?.reset(); fx?.clear(); wildlife?.clear(); smallWild?.clear(); raptors?.clear(); waves?.clear();
}
let ambT = 6, ambTalk = [];
const sites = new Map();
function ensureSites() {
  if (fontanaLake?.tick(S.s)) { world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z); }
  for (const site of SITES) {
    const ahead = (site.m * D.MI - S.s) * dir(), sp = site.span || 0, want = ahead < 300 + sp && ahead > -130 - sp;
    let o = sites.get(site);
    if (o && !want) { o.dispose(); sites.delete(site); o = null; world.update(P.x, P.z, S.s, 1); world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z); }
    if (!o && want) { sites.set(site, buildSite(scene, world, site)); world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z); }
    if (ahead <= 45 && ahead > 0 && !S.seen?.[site.m] && !D.META.landmarks.some(([m]) => Math.abs(m - site.m) < 1)) { (S.seen ||= {})[site.m] = 1; toast(site.name, `mile ${site.m.toFixed(1)}`, 7); trail.note(`Reached ${site.name}.`); }
  }
}
function ensureShelter() {
  if (active?.wild) { if (mode !== 'hike') return; strikeCamp(); }          // your own camp stands until you walk on
  // build the next (or the current) shelter once it is within 350 m
  const sh = shelterAhead(90), d = dir();
  const near = sh && (sh.m * D.MI - S.s) * d < 350;
  if (active && (!near || active.data !== sh || active.dir !== d)) { active.social?.dispose(); active.dispose(); active = null; world.update(P.x, P.z, S.s, 1); world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z); }
  if (near && !active) { active = buildShelter(scene, world, sh, d); active.dir = d; world.update(P.x, P.z, S.s, 1); world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z); }
  if (active && (!active.social || active.social.eve !== isEvening(S.hour)) && Math.abs(S.s - active.s) < 220) { active.social?.dispose(); active.social = makeSocial(scene, active, S.hour, groundH, S.day, (S.tram || []).map((x) => x.id), fireTune); if (active.orbit?.seat) active.social.clearOf(active.orbit.seat); }
}

// two people talking: the second line goes below the first instead of over it, each for its own time (AT-44)
let said = []; const talking = () => toastT > 0 && said.length > 0 && said.length < 2;
function saidShow() { $('toast').innerHTML = said.map((q, i) => `<div${i ? ' style="margin-top:7px;padding-top:7px;border-top:1px solid #ffffff38"' : ''}>${q.h}</div>`).join(''); }
function saidTick(dt) { if (!said.length) return; for (const q of said) q.t -= dt; const left = said.filter((q) => q.t > 0); if (left.length && left.length < said.length) { said = left; saidShow(); } else if (!left.length) said = []; }
function toast(title, sub = '', secs = 5) { if (/^“/.test(title)) { said = (toastT > 0 ? said.filter((q) => q.t > 0.8).slice(-1) : []).concat({ h: title + (sub ? `<small>${sub}</small>` : ''), t: secs }); saidShow(); $('toast').style.opacity = 1; toastT = Math.max(...said.map((q) => q.t)); return; } said = []; $('toast').innerHTML = title + (sub ? `<small>${sub}</small>` : ''); $('toast').style.opacity = 1; toastT = secs; }

// everything a passing hiker could remark on right now
const beastSeen = () => { if (birdNow()) return flight.F.alt > 14 ? '' : ['“Oh wow. Oh WOW. Look at that.”', '“Don’t move. Don’t. Move.”', '“That has to be good luck.”', 'The hiker stops dead and fumbles for a phone.', '“Hello up there.”'][Math.floor(Math.random() * 5)]; if (KINDS[S.visit.beast]?.g === 'snake') return ['“SNAKE! Snake. Snake snake snake.”', '“Nope. Nope nope nope.”', 'The hiker leaps a full yard sideways.', '“Oh, you’re a pretty one. I’ll just… go around.”'][Math.floor(Math.random() * 4)]; const big = /bear|cub|moose/.test(S.visit.beast), l = big ? ['“Whoa. Easy… easy… I’m just going to back up now.”', '“HEY BEAR! …please.”', '“Nobody at camp is going to believe this.”', 'The hiker freezes, then slowly raises both trekking poles.'] : ['“Oh! Hello, you.”', '“Shh, look, look!”', '“I wish I had my camera out.”', '“Well, aren’t you something.”']; return l[Math.floor(Math.random() * l.length)]; };
function passerSays(behind = false) {
  const mi = S.s / D.MI, d = dir(), ahead = (list, m, n, max) => { let b = null; for (const q of list) { const g = (m(q) - mi) * d; if (g > 0.3 && g < max && (!b || g < b.d)) b = { name: n(q), d: g }; } return b; }, m = trail.moments.mood();
  return passerLine({ mi, dir: d, hour: S.hour, temp: tempNow, rain: rainA, snow: snowA, fog: fogNow, night: nightNow, bio: lastBio, season: J.seasonName(seasonNow), behind, name: S.name, pet: dog && !S.dogOut ? dogName(S) : '', cat: isCat(S.dog?.kind), done: trail.prog() / D.META.total, ...m,
    next: ahead(SHELTERS, (q) => q.m, (q) => q.n, 8), town: ahead(trail.points.filter((q) => q.kind === 'town'), (q) => q.m, (q) => q.name.replace(/ \(.*/, ''), 25), mark: ahead(D.META.landmarks, (q) => q[0], (q) => q[1].replace(/ \(.*| area$/, ''), 40) }, S.said || (S.said = []));
}

const watchNow = () => S?.visit?.watch || '';      // the owner is watching a player: no body, no walking, the camera goes along
function setWalking(v) {
  if (flight.air) { v = false; }
  if (v && watchNow()) { v = false; toast('You are watching', 'tap ✕ Stop to go back to your own hike', 3); }
  walking = v && mode === 'hike';
  if (!flyLab) $('walk').textContent = walking ? '■ Stop' : '▶ Walk';
  $('walk').classList.toggle('stop', walking);
}

// Body weight (challenge mode): food eaten against energy burned. About 3,500 kcal to the pound.
// says so once when you get hungry, and once more when it starts to cost you
function hungerTick() {
  const h = U.hunger(S), k = h >= 2 ? 2 : h >= 1 ? 1 : 0, was = S.hungerSaid || 0;
  if (k > was) { S.hungerSaid = k; const has = S.food >= 0.15; toast(k === 1 ? 'Your stomach growls' : 'You are very hungry', has ? k === 1 ? 'tap 🥪 to sit down and eat' : 'you tire much faster until you eat: tap 🥪' : 'and there is nothing in the food bag. Find a town', 6); }
  else if (h < 0.7) S.hungerSaid = 0; else if (k < was) S.hungerSaid = k;
}
function settleBody(moved = 0, dy = 0) {
  if (S.mode === 'peaceful') return;
  const now = (S.day - 1) * 24 + S.hour;
  if (!S.bw) { S.bw = S.bw0 = S.bwShown = S.bwMark = startWeight(S.look); S.bwT = now; S.bwFood = S.food; S.hs0 = S.hikerSec; }
  const dh = Math.max(0, Math.min(96, now - S.bwT)), hikeH = Math.max(0, (S.hikerSec - S.hs0) / 3600);
  S.bwT = now; S.hs0 = S.hikerSec;
  if (S.bwFood > 0 && S.food <= 0) toast('Food bag is empty', 'resupply in the next town', 6); S.bwFood = S.food;
  const town = S.bwZ !== undefined && (S.zeros || 0) > S.bwZ; S.bwZ = S.zeros || 0; if (town) S.hunger = Math.min(S.hunger || 0, 0);          // S.zeros counts nights in town and in hospital: somebody fed you there
  balance(S, town ? Math.min(dh, 4) : Math.max(dh, hikeH), moved, dy); hungerTick();
  if (Math.abs(S.bw - S.bwMark) >= 5) { const dn = S.bw < S.bwMark; S.bwMark = Math.round(S.bw / 5) * 5; toast(dn ? 'Losing weight' : 'Gaining weight', `${Math.round(S.bw)} lb (started ${S.bw0}). ${dn ? S.bw < S.bw0 * 0.94 ? 'Eat more, or take a zero.' : 'That is ordinary out here.' : S.bw > S.bw0 ? 'You eat more than the miles burn.' : 'Good food is putting it back on.'}`, 6); trail.note(`Weighed about ${Math.round(S.bw)} lb.`); }
}
let swimHip = 0.95; const swimSurf = () => (wade.depth > 0 ? wade.y + (waves?.on ? waves.height(P.x, P.z) : 0) : groundH(P.x, P.z));
// a jump: straight up, and down with a splash if there is water under you
function hop() {
  if (watchNow()) return; if (jumped || mode !== 'hike' || !(started || TEST) || fall || rescue || townWalk || beastNow()) { if (beastNow()) hikers?.act?.('jump'); return; }
  if (swimOn) { waves?.splash(P.x, P.z, 0.4); wetSound(0.4, 0); return; }
  jumped = true; jumpY = 0.001; jumpV = (S.energy < 12 && S.mode !== 'peaceful' ? 2.1 : 3.1) * (1 - 0.35 * clamp(wade.depth / 0.9, 0, 1)); if (wade.depth > 0.05) { waves?.splash(P.x, P.z, 0.1 + 0.2 * clamp(wade.depth, 0, 1)); wetSound(0.35, 0); }
}
const wetSound = (e, d) => { if (e > 0.05) audio.animal('aplop', 1.25 - 0.55 * Math.min(1, e), Math.min(1, 0.25 + e) * Math.min(1, 5 / (4 + d)), 0, Math.min(1, d / 60)); if (e > 0.5) audio.step(false, 1, 0, true); };
// everything that moves through water pushes on it (water.js)
function tickWater(dt) {
  if (jumped) { jumpV -= 9.81 * dt; jumpY += jumpV * dt; if (jumpY <= 0) { const v = -jumpV; jumpY = jumpV = 0; jumped = false; if (wade.depth > 0.04) { const e = clamp(v * 0.17 * (0.45 + Math.min(1, wade.depth * 1.6)), 0.1, 1); waves.splash(P.x, P.z, e, Math.sin(playerYaw || 0) * curSpeed * 0.3, Math.cos(playerYaw || 0) * curSpeed * 0.3); wetSound(e, 0); S.wet = Math.min(1, (S.wet || 0) + 0.25); } else audio.step(false, 0, ATM.uSnow.value, true); } }
  const near = (x, z) => Math.abs(x - P.x) < 7 && Math.abs(z - P.z) < 7, moving = walking && mode === 'hike', yaw = roam ? roam.yaw + Math.PI : playerYaw ?? 0, fx = Math.sin(yaw), fz = Math.cos(yaw);
  if (waves.on && wade.depth > 0.02 && !jumped && !townWalk && mode !== 'camp') {
    const dep = wade.depth, legs = Math.min(1, dep / 0.35), st = moving ? 0.3 : 0.02, bs = beastNow();
    if (bs) { const r = clamp((self?.h || 0.5) * 0.3, 0.05, 0.32); waves.body('me', P.x + fx * r, P.z + fz * r, r, clamp(dep / 0.2, 0.3, 1)); waves.body('me2', P.x - fx * r, P.z - fz * r, r * 0.8, clamp(dep / 0.2, 0.2, 0.8)); }
    else if (swimOn) {                                                  // your body pushes a bow wave, each stroke pulls and each kick boils
      const f = player?.gait.fl || 0, p = player?.gait.swP || 0, on = moving ? 1 : 0; waves.body('me', P.x + fx * 0.38 * f, P.z + fz * 0.38 * f, 0.2, 0.75); waves.body('me2', P.x - fx * 0.3 * f, P.z - fz * 0.3 * f, 0.15, 0.5);
      for (const i of [-1, 1]) { const w = 0.2 + 0.45 * Math.sin(Math.PI * Math.min(1, p / 0.55)), a = 0.75 - p * 0.8; waves.body('hand' + i, P.x + fz * w * i + fx * (on ? a : 0.2), P.z - fx * w * i + fz * (on ? a : 0.2), 0.07, on ? 0.8 : 0.35); }
      if (on && p > 0.74 && tickWater.k < 0.74) { waves.splash(P.x - fx * 0.85, P.z - fz * 0.85, 0.12 + (running ? 0.12 : 0), -fx * 0.3, -fz * 0.3); wetSound(0.12, 1); } tickWater.k = p;
    } else {
      for (const i of [-1, 1]) { const q = Math.sin(phase + (i > 0 ? Math.PI : 0) + (moving ? 0 : t * 0.7)) * st; waves.body('leg' + i, P.x + fz * 0.1 * i + fx * q, P.z - fx * 0.1 * i + fz * q, 0.085, 0.45 + 0.55 * legs); }
      if (dep > 0.55) waves.body('hips', P.x, P.z, 0.19, clamp((dep - 0.5) * 3, 0, 1));
      const f = Math.floor(phase / Math.PI); if (moving && f !== tickWater.f) { tickWater.f = f; const i = f % 2 ? 1 : -1, e = (dep < 0.3 ? 0.10 : 0.05) + (running ? 0.16 : 0) + Math.min(0.05, curSpeed * 0.01); waves.splash(P.x + fz * 0.1 * i + fx * 0.32, P.z - fx * 0.1 * i + fz * 0.32, e, fx * curSpeed * 0.4, fz * curSpeed * 0.4); }      // each step comes down with a slap
    }
  }
  if (dog && !S.dogOut && dog.group?.visible) { const g = dog.group.position; if (near(g.x, g.z)) waves.body('dog', g.x, g.z, 0.12, 0.9); }
  passers?.live.forEach((w) => { const g = w.p.group.position; if (near(g.x, g.z)) waves.body('p' + w.p.id, g.x, g.z, 0.15, 0.9); });
  if (hikers?.others.live) for (const [id, o] of hikers.others.live) { const g = o.c?.group || o.p?.group || o.g; if (g && near(g.position.x, g.position.z)) waves.body('o' + id, g.position.x, g.position.z, 0.15, 0.9); }
  for (const a of smallWild.live) if (near(a.x, a.z)) { a.wid ??= 's' + (tickWater.n = (tickWater.n || 0) + 1); waves.body(a.wid, a.x, a.z, 0.05, 0.4); }
  waves.update(dt, P.x, P.z, { rain: rainA, wind: [ATM.uWindDir.value.x * ATM.uWind.value, ATM.uWindDir.value.y * ATM.uWind.value], light: (1 - nightNow * 0.9) * (1 - 0.4 * rainA) });
}

// the dog: follows you, eats from your food bag, and is not allowed in the Smokies or Baxter State Park
let dog = null;
function ensureDog() {
  const k = S.dog?.kind;
  if (!k || !DOGS[k]) { if (dog) { dog.dispose(); dog = null; } return; }
  if (!dog || dog.kind !== k) { dog?.dispose(); dog = new Dog(scene, k, (x, z) => { const w = waterAt(x, z); return w.depth > 0.42 ? w.y - 0.42 : groundH(x, z); }); dog.camera = camera; }
}
function dogRules() {
  if (!S.dog) return;
  const z = bannedAt(mile()), W = petWords(S.dog.kind), nm = W.name;
  if (z && !S.dogOut) { S.dogOut = true; toast(`No ${W.kind} in ${z[2]}`, `${nm} waits with a friend at ${S.route === 'sobo' ? z[4] : z[3]}. You will meet again on the other side.`, 9); trail.note(`${nm} is not allowed in ${z[2]}; ${W.they} stayed behind until the far end.`); }
  else if (!z && S.dogOut) { S.dogOut = false; toast(`${nm} is back`, W.cat ? `${W.They} trots up with ${W.their} tail held high.` : 'She runs to meet you, tail going.'.replace('She', W.They), 6); dog?.wagTail(6); dog && (dog.placed = false); }
}
// trail legs: the body adapts over the first ~350 miles (real hikers say 3 to 4 weeks). Faster, less tired, in a Real Hike only.
const legsOf = (x) => { const k = clamp(x.hiked / D.MI / 350, 0, 1); return k * k * (3 - 2 * k); };
const LEG_MSG = [[0.25, 'Trail legs coming in', 'the climbs hurt a little less'], [0.5, 'Halfway to trail legs', 'your feet are toughening up'], [0.75, 'Nearly there', 'you wake up without aching'], [1, 'You have your trail legs', 'faster, steadier, and less tired']];
function advance(dt) {
  if (carNear(dt)) { curSpeed = 0; return; }
  if (roam) return roamWalk(dt);
  const legs = S.mode === 'peaceful' || S.type === 'fkt' ? 0 : legsOf(S);
  const d = dir(), g = clamp(D.gradeAt(S.s) * d, -0.45, 0.45);
  const tired = 1 - Math.max(0, 30 - S.energy) / 100;
  const peace = S.mode === 'peaceful', fk = S.type === 'fkt';
  const base = breath.k * tobler(g) * (birdNow() ? 0.35 : beastNow() ? 1.35 : 1) * tired * (peace ? 1 : U.speedFactor(S)) * (fk ? 1.9 : 1) * (cfg.hs || 1) * (0.94 + 0.12 * legs) * (peace ? 1 : 1 - 0.1 * snowA - 0.3 * blizA) * (peace ? 1 : boozeK() * needK() * field.darkPace()) * waterPace();    // wading through new snow; a buzz or a hangover slows you
  const runK = running ? clamp(2.5 - Math.max(0, g) * 4 - Math.max(0, -g - 0.15) * 4, 1.35, 2.5) : 1;   // a jog: slower up steep ground and down very steep ground
  const full = base * paceNow() * runK, pal = hikers?.pair.partner(); curSpeed = pal ? hikers.pair.pace(full, peace, dt) : full;      // hiking together: whoever is ahead slows down (pair.js)
  const eased = !!pal && curSpeed < full * 0.98; if (eased && !curSpeed) { S.restSec += dt; if (dayLen()) { const h = S.hour + dt * cfg.pace * 24 / (dayLen() * 60); if (h >= 24) S.day++; S.hour = h % 24; } return; }      // waiting: the clock runs as it does when you stand
  const go = curSpeed * dt / D.stretchAt(S.s);       // evenly over the real ground (see stretchAt)
  const before = S.s, p0 = J.progress(S, mile(), D.META.total), y0 = D.eleAt(S.s), ev = trailerOn || clean || beastNow() ? null : trail.next(go);
  S.s = clamp(S.s + d * (ev ? ev.go : go), 0, D.TOTAL_M);
  const moved = Math.abs(S.s - before), dy = D.eleAt(S.s) - y0, miles = moved / D.MI;
  // ground walked twice still takes days: the calendar never runs backwards
  S.retraced = (S.retraced || 0) + Math.max(0, miles - (J.progress(S, mile(), D.META.total) - p0));
  S.hiked += moved; S.walkSec += dt; const hs0 = eased ? dt * (go > 0 ? moved / go : 0) * (PACES.find((q) => base * runK * q[0] >= curSpeed)?.[0] || cfg.pace) : base > 0 ? moved / (base * runK) : 0;      // a slower walk takes its full time
  S.hikerSec += hs0;
  // the clock follows the hiking, so 2×/4×/10× only make the same hike quicker to watch
  healthTick(hs0 / 3600);
  if (hs0 > 0) { const h = S.hour + hs0 / 3600; if (h >= 24) S.day += Math.floor(h / 24); S.hour = h % 24; }
  if (dy > 0) S.up += dy; else S.down -= dy;
  const water = S.water, feet = S.blisters;
  const e0 = S.energy;
  U.walk(S, miles, g, tempNow, S.wet || 0);
  settleBody(moved, dy);
  if (S.dog && !S.dogOut && S.mode !== 'peaceful') { S.dogHunger = (S.dogHunger || 0) + miles * (DOGS[S.dog.kind]?.cat ? 0.015 : 0.05); S.water = Math.max(0, S.water - miles * 0.03); if (S.dogHunger > (S.dogAsk || 0.7)) { S.dogAsk = S.dogHunger + 0.7; toast(`${petWords(S.dog.kind).name} is hungry`, 'tap 🥪 and share a bite, or feed at camp', 6); } }   // the dog drinks with you, and asks when it is time to eat
  dogRules(); trail.moments.walk(miles); realism?.walk(miles, g, running); if (mode !== 'hike') return;
  if (running) {                                                   // running costs more: water, feet and energy
    S.water = Math.max(0, S.water - (water - S.water) * 0.4); S.blisters = Math.min(100, S.blisters + (S.blisters - feet) * 0.6);
    S.energy = Math.max(0, S.energy - (moved / (base * runK)) / 3600 * 26 * U.drainFactor(S));
    if (S.energy < 10) { setRunning(false); toast('Out of breath', 'back to a walk', 4); }
  }
  S.energy = Math.max(0, S.energy - U.exposure(S, miles, tempNow, Math.max(rainA, snowA * 0.5, blizA)));
  S.energy = Math.max(0, S.energy - ((base > 0 ? moved / base / 3600 : 0) * 7 + Math.max(0, dy) * 0.022 + (tempNow < 30 ? miles * 1.5 : 0)) * U.drainFactor(S) * Math.pow(cfg.hs || 1, 1.4) * (1.12 - 0.3 * legs));
  if (fk) S.energy = Math.min(100, e0 - (e0 - S.energy) * 0.55);                  // a trained runner tires slowly
  if (!peace && (S.buzz > 0.5 || S.hang > 0)) { S.energy = Math.max(0, S.energy - (e0 - S.energy) * (S.hang > 0 ? 0.3 : 0.1)); S.water = Math.max(0, S.water - miles * (S.hang > 0 ? 0.12 : 0.05 * Math.min(S.buzz, 6))); }
  stumbles(miles);
  if (peace) { S.water = U.cap(S); S.energy = 100; S.blisters = 0; S.sick = 0; S.food = Math.max(S.food, 3); }
  for (let i = LEG_MSG.length - 1; i >= 0; i--) if (legs >= LEG_MSG[i][0] && S.legsMark < LEG_MSG[i][0]) { S.legsMark = LEG_MSG[i][0]; toast(LEG_MSG[i][1], LEG_MSG[i][2], 7); trail.note(`${LEG_MSG[i][1]}.`); break; }
  if (!peace) { const fc = U.foodCap(S); if (S.food > fc + 0.05) { if (t - (advance.fcT ?? -99) > 25) { toast('Pockets are full', `with no pack you can carry ${fc} lb of food`, 5); advance.fcT = t; } S.food = fc; } }
  if (water > 0 && S.water <= 0 && !peace) toast('Your bottles are empty', U.belly(S) > 0.1 ? 'what you drank carries you a little further' : 'you slow right down until the next source', 6);
  if (feet < 45 && S.blisters >= 45) toast('Blisters', 'treat your feet from the 🎒 pack, or rest', 6);
  phase += dt * Math.min(2.5, 1.25 + curSpeed * 0.28) * Math.PI;
  if (Math.floor((phase - 0.01) / Math.PI) !== Math.floor((phase - dt * 8) / Math.PI) && Math.floor(phase / Math.PI) !== advance.k) {
    advance.k = Math.floor(phase / Math.PI); audio.step(rockiness(mile(), lastBio) > 0.5, ATM.uPool.value, ATM.uSnow.value, running);
  }
  const crossed = (x) => (x - before) * d > 0 && (S.s - x) * d >= 0;
  for (const [m, name] of D.META.landmarks) if (crossed(m * D.MI)) { toast(name, `mile ${m.toFixed(1)} · ${Math.round(D.eleAt(m * D.MI) * 3.28084).toLocaleString()} ft`, 7); trail.note(`Passed ${name}.`); }
  for (const [m, name] of D.META.vistas) if (crossed(m * D.MI) && name) toast(name.replace(/ Vista$/, ''), 'official A.T. viewpoint — look around', 5);
  const st = D.stateAt(mile()); if (advance.st && advance.st !== st) { toast('Entering ' + st, `mile ${mile().toFixed(1)}`, 6); trail.note(`Crossed into ${st}.`); } advance.st = st;
  const at = active ? (S.s - (active.s - 2 * d)) * d : -1;      // metres past the stopping point; a shelter well behind you doesn't stop you
  if (!trailerOn && !clean && !beastNow() && active && !S.done[active.data.m] && at >= 0 && at < 30) return arrive();
  if (S.route === 'flip' && S.leg === 1 && !S.back && S.s >= D.TOTAL_M) return flipOver();
  if (!trailerOn && !beastNow() && sect.atEnd(d)) return;
  if (!trailerOn && (d > 0 ? S.s >= D.TOTAL_M : S.s <= 0)) {
    if (!S.back) return finish();
    setWalking(false); toast(d > 0 ? 'Katahdin, the end of the trail' : 'Springer Mountain, the end of the trail', 'turn around to keep hiking', 6);
  }
  if (ev && mode === 'hike') trail.fire(ev.e);
}
function flipOver() {
  trail.note('Summited Katahdin, the halfway point of the flip-flop.');
  trail.ask('🏔️ Katahdin', `<p>The northern half is done. A long ride south puts you back in Harpers Ferry, heading for Springer.</p>`, [
    ['Ride to Harpers Ferry and head south', () => { S.leg = 2; S.back = false; jump(J.HF * D.MI); toast('Harpers Ferry', 'southbound to Springer Mountain', 6); trail.done(); setWalking(true); }]
  ]);
}

// about-face, anywhere on the trail
function turnAround() {
  if (watchNow()) { yawOff += Math.PI; return; }      // look at them from the other side
  if (mode !== 'hike') return; if (flight.air) return flight.turn();
  if (roam) { roam.yaw += Math.PI; roam.auto = false; toast('About face', 'in the woods', 2); return; }
  heading += yawOff + 0.001; yawOff = 0;                        // swing round smoothly from wherever you were looking
  S.back = !S.back;
  const d = dir();
  for (const m in S.done) if ((m * D.MI - S.s) * d > 30) delete S.done[m];   // shelters now ahead can be visited again
  trail.turn(); passers?.reset();
  toast(d > 0 ? 'Heading north' : 'Heading south', `toward ${d > 0 ? 'Katahdin' : 'Springer Mountain'}`, 4);
  hudT = 0; save();
}

/* ---------- off the trail: steer into the woods, explore, and (careful) cliffs ---------- */
let roam = null, steerL = false, steerR = false, edgeT = -99, fall = null, rescue = null;
const steerIn = () => (steerL || keys.KeyA ? 1 : 0) - (steerR || keys.KeyD ? 1 : 0);      // +1 = turn left
function startRoam(yaw, why) {
  if (watchNow() || roam || mode !== 'hike') return;
  roam = { x: P.x, z: P.z, yaw, t: 0, slope: 0, auto: false, drunk: 0 };
  cineK = 0; toast(why || (inDamascus(mile()) ? 'Exploring Damascus' : 'Off the trail'), 'steer ◀ ▶ to explore · ↩ Trail leads you back', 5);
  document.body.classList.add('roam');
}
function endRoam(n) {
  const a = D.pathPos(clamp(n.s - 2, 0, D.TOTAL_M), {}), b = D.pathPos(clamp(n.s + 2, 0, D.TOTAL_M), {});
  const fx = -Math.sin(roam.yaw), fz = -Math.cos(roam.yaw), along = (b.x - a.x) * fx + (b.z - a.z) * fz;
  S.s = n.s; roam = null; document.body.classList.remove('roam');
  if (along * dir() < -0.5) { S.back = !S.back; trail.turn(); passers?.reset(); }        // you came back facing the other way: hike that way
  heading = dirAt(S.s); yawOff = 0;
  toast('Back on the white blazes', dir() > 0 ? 'heading north' : 'heading south', 3);
}
// how much the water slows you: more the deeper you wade; swimming is a steady breaststroke
function waterPace() { return beastNow() ? 1 - 0.3 * clamp(wade.depth / 0.75, 0, 1) : swimOn ? 0.6 : 1 - 0.62 * clamp(wade.depth / 0.75, 0, 1); }
function roamWalk(dt) {
  roam.t += dt;
  const fx = -Math.sin(roam.yaw), fz = -Math.cos(roam.yaw), x = roam.x, z = roam.z, h0 = groundH(x, z);
  const hAt = (d) => groundH(x + fx * d, z + fz * d);
  const slope = (hAt(1.5) - h0) / 1.5; roam.slope = slope;
  const drop1 = h0 - hAt(1.1), drop4 = h0 - hAt(4), ahead = waterAt(x + fx * 1.5, z + fz * 1.5), afloat = swimOn || ahead.depth > 0.9;                     // no cliffs or climbs under water
  if (ATM.uSnow.value > 0.7 && ahead.depth > 0.6 && !swimOn) { setWalking(false); toast('Thin ice', 'the water is frozen, but not enough to hold you', 4); return; }
  if (!afloat && drop4 > 4.3 && t - edgeT > 12 && drop1 < 1) { edgeT = t; toast('⚠️ Cliff edge', 'the ground falls away right in front of you. Turn back!', 5); }
  for (const p of pads) {
    const no = p.block?.(x, z, x + fx * 0.6, z + fz * 0.6);
    if (no) { setWalking(false); toast(no, 'turn around or tap ↩ Trail', 3); return; }
  }
  if (!afloat && drop1 > 1 && drop4 > 4.3 && beastNow()) { setWalking(false); birdNow() ? toast('Cliff edge', 'time to fly: tap 🪽', 3) : toast('Cliff edge', 'even a bear would stop here', 3); return; }
  if (!afloat && drop1 > 1 && drop4 > 4.3 && roam.auto && !beastNow()) { setWalking(false); backToPath(); return toast('🥾 The long way round', 'there was a cliff between you and the trail, so you walked around it', 6); }      // ↩ Trail walks straight home: it went over the edge by itself (AT-24)
  if (!afloat && drop1 > 1 && drop4 > 4.3) return startFall(fx, fz, h0);                  // over the edge
  if (slope > 1.35 && (!swimOn || hAt(1.5) > wade.y + 0.9)) { setWalking(false); toast(swimOn ? 'Nowhere to climb out' : 'Too steep to climb', swimOn ? 'swim along to a lower bank' : 'find another way up', 3); return; }
  const slope6 = (hAt(6) - h0) / 6;                                               // judge the pace by the lie of the land over a few strides, not every bump (the off-trail ground is bumpy)
  const peace = S.mode === 'peaceful', g = swimOn ? 0 : clamp(slope6 / D.VEX, -0.3, 0.3), tired = 1 - Math.max(0, 30 - S.energy) / 100;
  const base = breath.k * tobler(g) * (birdNow() ? 0.35 : beastNow() ? 1.35 : 1) * tired * (peace ? 1 : U.speedFactor(S) * boozeK() * needK() * field.darkPace()) * (cfg.hs || 1) * 0.88 * waterPace();   // bushwhacking: a little slower than the trail
  const runK = running ? 1.6 : 1;
  curSpeed = base * paceNow() * runK;
  const step = curSpeed * dt, nx = x + fx * step, nz = z + fz * step, n = nearest(nx, nz, 320);
  if (birdNow() && (!n || n.d > 220)) { roam.x = nx; roam.z = nz; phase += dt * 6; return; }          // a bird may hop about wherever it has landed
  if (!n || n.d > 220) { setWalking(false); toast('The woods close in', 'too thick to go further. Head back toward the trail (↩ Trail)', 5); return; }
  roam.x = nx; roam.z = nz; S.s = clamp(n.s, 0, D.TOTAL_M);
  const dy = (groundH(nx, nz) - h0) / D.VEX, miles = step / D.MI;
  if (dy > 0) S.up += dy; else S.down -= dy;
  S.offMi += step; S.walkSec += dt; const hs = base > 0 ? step / (base * runK) : 0; S.hikerSec += hs;
  if (hs > 0) addHours(hs / 3600);
  healthTick(hs / 3600);
  if (!peace) { U.walk(S, miles * 1.3, g, tempNow, Math.max(S.wet || 0, Math.min(1, wade.depth * 2.2))); S.energy = Math.max(0, S.energy - (hs / 3600 * 10 + Math.max(0, dy) * 0.03) * U.drainFactor(S)); }
  else { S.water = U.cap(S); S.energy = 100; }
  settleBody(step, dy); stumbles(miles);
  phase += dt * Math.min(2.5, 1.25 + curSpeed * 0.28) * Math.PI;
  if (Math.floor(phase / Math.PI) !== advance.k) { advance.k = Math.floor(phase / Math.PI); if (!swimOn) audio.step(false, clamp(wade.depth * 5, 0, 1), ATM.uSnow.value, running); }
  if (wade.depth > 0.12) { S.wet = Math.min(1, Math.max(S.wet || 0, wade.depth * 1.4)); if (!peace) S.energy = Math.max(0, S.energy - miles * Math.min(1.4, wade.depth) * 6 * U.drainFactor(S)); if (swimOn) S.smell = Math.max(0, (S.smell || 0) - dt * 0.4); }
  if (n.d < 0.9 && !steerIn() && roam.t > 1.5) endRoam(n);
}
// no water, no energy: first warnings, then you black out and wake up in hospital (Real Hike only; Peaceful never gets here)
let collapsing = false;
function healthTick(hrs) {
  if (S.mode === 'peaceful' || collapsing || !(hrs > 0)) return;
  const dry = S.water <= 0.02 && U.belly(S) <= 0.02, spent = S.energy <= 0.5;
  const p0 = S.parch || 0, e0 = S.spent || 0;
  S.parch = dry ? p0 + hrs : Math.max(0, p0 - hrs * 3);
  S.spent = spent ? e0 + hrs : Math.max(0, e0 - hrs * 2);
  // cold: a blizzard (or a hard freeze) without the right gear builds hypothermia; a warm fire/shelter/town lets it ease off
  const bad = blizA > 0.4 || (snowA > 0.4 && tempNow < 30) || tempNow < 15;
  const sheltered = mode !== 'hike' && mode !== 'event';
  const lack = (Gear.lacks(S, 'warm') ? 1 : 0) + (Gear.lacks(S, 'rain') ? 0.5 : 0) + (Gear.lacks(S, 'hat') ? 0.5 : 0);
  const c0 = S.chill || 0;
  S.chill = (bad && !sheltered) ? c0 + hrs * (0.35 + blizA * 0.5 + lack * 0.3) : Math.max(0, c0 - hrs * 1.5);
  if (S.chill > 0.2) S.energy = Math.max(0, S.energy - hrs * S.chill * 4);
  if (c0 < 0.4 && S.chill >= 0.4) toast('Shivering hard', 'the cold is getting into you. Get to a shelter or town, or add layers', 7);
  if (c0 < 0.9 && S.chill >= 0.9) toast('Hypothermia setting in', 'clumsy, confused, numb fingers. Get out of the storm NOW', 8);
  if (S.chill >= 1.4) { collapse('cold'); return; }
  if (dry && p0 < 0.3 && S.parch >= 0.3) toast('Dizzy and cramping', 'you have had no water. Drink soon or you will pass out', 6);
  if (dry && p0 < 0.8 && S.parch >= 0.8) toast('Everything is spinning', 'severe dehydration. Find water NOW', 7);
  if (spent && e0 < 0.6 && S.parch + S.spent >= 0.6 && S.spent >= 0.6) toast('Vision tunnelling', 'you are completely out of energy. Eat and rest or you will collapse', 6);
  if (spent && e0 < 1.5 && S.spent >= 1.5) toast('Legs like jelly', 'you are about to pass out. Stop and rest!', 7);
  if (S.parch >= 1.2) collapse('thirst'); else if (S.spent >= 2.2) collapse('spent');
}
// what happens to people who pet the wildlife
const WILD = {
  bear: { head: '🐻 Swatted by a bear', days: [4, 7], bill: 640, log: 'Clawed by a black bear', intro: 'One paw, one second. The bear is gone before you hit the ground, and your arm and shoulder are open. Two section hikers tie it up with a bandana and walk you out to the road.', why: 'Forty-one stitches, antibiotics, and the first of several rabies shots. The ranger who takes the report asks you to say the part about the petting again, slowly.' },
  snake: { head: '🐍 Bitten by a rattlesnake', days: [3, 6], bill: 900, log: 'Bitten by a timber rattlesnake', intro: 'It burns, then it swells, then your fingers will not close. You sit still, keep the bite low and call 911. The rescue squad carries you out on a litter.', why: 'Antivenom, a drip, and a night of nurses drawing pen lines round the swelling. The doctor says almost everyone who is bitten on the hand was trying to pick it up.' },
  moose: { head: '🫎 Trampled by a moose', days: [5, 8], bill: 760, log: 'Run over by a moose', intro: 'It goes over you like a truck with legs. When you can breathe again it is standing twenty feet off, looking at you, and then it is gone. A trail crew finds you and carries you out.', why: 'Three cracked ribs, a hoofprint on your thigh and a mild concussion. The X-ray technician takes a photo of the hoofprint for the staff room.' }
};
// out of hospital: completely rested, nothing hurts, and a little food and water in the pack (owner, 2027-01-01)
function mended() { S.energy = 100; S.hunger = 0; S.blisters = 0; S.sick = 0; if (S.ache) S.ache = { k: 0, s: 0, h: 0 }; breath.reset(); S.water = Math.max(S.water, Math.min(2, U.cap(S))); S.food = Math.max(S.food, Math.min(1.5, U.foodCap(S))); }
function collapse(kind) {
  collapsing = true; S.collapses = (S.collapses || 0) + 1;
  track('hospital', { why: kind, mile: Math.round(mile()) }); setTimeout(boardNudge, 100);
  setWalking(false); setRunning(false); cineK = 0;
  if (roam) { roam = null; document.body.classList.remove('roam'); }
  const thirst = kind === 'thirst', cold = kind === 'cold', m = mile().toFixed(1), wild = WILD[kind], calm = S.mode === 'peaceful';     // Peaceful Walk: patched up for free and back the next morning
  const days = calm ? 1 : Math.max(1, (wild ? wild.days[0] + Math.floor(Math.random() * (wild.days[1] - wild.days[0] + 1)) : thirst ? 2 + Math.floor(Math.random() * 3) : cold ? 3 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 2)) - (Gear.has(S, 'beacon') ? 1 : 0)), bill = calm ? 0 : Math.min(Math.round(S.cash || 0), wild ? wild.bill : thirst ? 220 : cold ? 260 : 180);
  const why = wild ? wild.why : cold ? 'Moderate hypothermia and frostnip: warmed slowly with heated blankets and IV fluids, then kept for observation.' : thirst ? 'Severe dehydration: they ran fluids into your arm for hours before the cramping stopped.' : 'Total exhaustion and low blood sugar: fluids, a hot meal and a long sleep.';
  const intro = wild ? wild.intro : cold ? 'You stop shivering, which is the bad sign. Your hands will not work and the snow looks like a good place to lie down. Another hiker finds you slumped against a tree, wraps you in a bivy and gets you down to the road for an ambulance.' : thirst ? 'Your vision greys out and your legs fold. You wake up on your back with strangers crouched over you. A day hiker found you and called 911; EMS carried you out to the road.'
    : 'You stop being able to think straight, then the trail tilts and goes dark. You come to with a section hiker shouting your name. They flag down the rescue squad and you are driven off the mountain.';
  trail.note(`${wild ? wild.log : cold ? 'Hypothermia in the storm' : thirst ? 'Collapsed from dehydration' : 'Passed out from exhaustion'} near mile ${m}. ${days} day${days > 1 ? 's' : ''} in hospital.`);
  field.plugIn(); S.zeros += days; S.day += days; S.hour = 8; relieved(S); S.parch = S.spent = S.chill = 0; mended(); S.wet = 0; S.smell = S.soil = S.dirty = S.damp = 0; S.buzz = 0; S.hang = 0; S.cash = Math.max(0, (S.cash || 0) - bill);
  let left = days;
  const draw = () => {
    $('event').innerHTML = `<h2>${wild ? wild.head : `🚑 ${cold ? 'Hypothermia' : 'You passed out'}`}</h2><p>${intro}</p><p>${why}</p><p>${bill ? `Hospital co-pay: $${bill}. ` : ''}${calm ? 'They keep you <b>one night</b> and send you back to the trail in the morning with a leaflet about wildlife.' : `The doctor says <b>${days} days</b> of rest and proper meals before you hike again.`} You leave rested, with a little food and water.</p><p id="recov">Recovering: day <b>${days - left}</b> of ${days}</p>
      <div class="choices"><button id="recovGo" ${left > 0 ? 'disabled' : ''}>${left > 0 ? '⏳ Resting…' : '🥾 Back to the trail'}</button></div>`;
    $('recovGo').onclick = () => { if (left > 0) return; show('event', false); $('bottom').style.visibility = ''; mode = 'hike'; collapsing = false; jump(S.s); hud(); save(); toast(calm ? 'The next morning' : `${days} days later`, 'rested, with a little food and water. Back where you fell', 6); };
  };
  mode = 'event'; draw(); show('event'); $('bottom').style.visibility = 'hidden';
  const iv = setInterval(() => { left--; if (left <= 0) { clearInterval(iv); left = 0; } draw(); }, 700);
  save();
}
// a fall: airborne, then a tumble down the slope until it flattens out
function startFall(fx, fz, h0) {
  track('fall', { mile: Math.round(mile()) }); setTimeout(boardNudge, 100);
  setWalking(false); setRunning(false); mode = 'fall'; cineK = 0;
  fall = { t: 0, x: roam.x + fx * 0.8, z: roam.z + fz * 0.8, y: h0, vx: fx * 2.4, vz: fz * 2.4, vy: 1.2, yaw: roam.yaw, roll: 0, top: h0, rest: 0, landed: false };
  roam = null; document.body.classList.remove('roam');
  toast('Aaaaaah!', 'you went over the edge', 3); audio.fall?.();
  S.falls = (S.falls || 0) + 1;
}
function fallTick(dt) {
  const f = fall; f.t += dt;
  if (!f.landed) {
    const k = Math.min(dt, 0.05);
    f.vy -= 9.8 * k; f.x += f.vx * k; f.z += f.vz * k; f.y += f.vy * k; f.roll += k * 7;
    const gh = groundH(f.x, f.z);
    if (f.y <= gh) {                                       // hit the slope: tumble downhill
      f.y = gh; const e = 0.8, sx = (groundH(f.x + e, f.z) - groundH(f.x - e, f.z)) / (2 * e), sz = (groundH(f.x, f.z + e) - groundH(f.x, f.z - e)) / (2 * e), sl = Math.hypot(sx, sz);
      if (sl < 0.55 || f.t > 6) { f.landed = true; audio.thud?.(); f.drop = (f.top - f.y) / D.VEX; }
      else { const sp = Math.min(9, Math.hypot(f.vx, f.vz) * 0.6 + sl * 2.5); f.vx = -sx / sl * sp; f.vz = -sz / sl * sp; f.vy = Math.min(0, f.vy * -0.25); audio.thud?.(0.4); }
    }
  } else {
    f.roll += (-Math.PI / 2 - f.roll) * Math.min(1, dt * 4);           // lying on your back
    f.rest += dt;
    if (f.rest > 1.8 && !rescue) startRescue();
  }
  if (!rescue) {                                            // watch it from up on the edge
    const cx = f.x + Math.sin(f.yaw) * 5, cz = f.z + Math.cos(f.yaw) * 5;
    camera.position.set(cx, Math.max(groundH(cx, cz) + 2.5, f.y + 4), cz); camera.lookAt(f.x, f.y + 0.4, f.z);
  }
}
function startRescue() {
  const f = fall, heli = helicopter(), sideA = Math.random() * 6.28;
  scene.add(heli.group);
  let gmax = f.y; for (let a = 0; a < 8; a++) gmax = Math.max(gmax, groundH(f.x + Math.cos(a * 0.785) * 12, f.z + Math.sin(a * 0.785) * 12));
  const hy = gmax + 32;                                      // above the treetops
  rescue = { t: 0, heli, from: new THREE.Vector3(f.x + Math.cos(sideA) * 160, hy + 50, f.z + Math.sin(sideA) * 160), hover: new THREE.Vector3(f.x - 1.3, hy, f.z - 0.4), aboard: false, phase: 'call', pitch: 0.18 };
  rescue.yaw = Math.atan2(rescue.hover.x - rescue.from.x, rescue.hover.z - rescue.from.z);
  heli.group.position.copy(rescue.from); heli.hoist(0);
  $('event').innerHTML = `<h2>🚑 You are hurt</h2><p>${S.mode === 'peaceful' ? 'Bruised and shaken, but you can still reach your phone.' : 'You cannot put weight on your leg. You manage to get a signal and call 911.'} Search and rescue is on the way.</p>`;
  show('event'); $('bottom').style.visibility = 'hidden';
  trail.note(`Fell ${Math.round((f.drop || 6) * 3.28)} feet off a ledge near mile ${mile().toFixed(1)}. Called for help.`);
}
function rescueTick(dt) {
  const r = rescue, h = r.heli, f = fall; r.t += dt;
  h.spin(dt, t, nightNow); audio.rotor?.(r.phase === 'gone' ? 0 : clamp(1 - h.group.position.distanceTo(camera.position) / 260, 0.05, 1));
  const ease = (u) => u * u * (3 - 2 * u);
  h.group.rotation.order = 'YXZ';                      // yaw first, then nose pitch: lookAt + rotation.x flipped the model upside down on southbound approaches
  if (r.t < 3) { r.phase = 'call'; }
  else if (r.t < 13) { r.phase = 'in'; const u = ease((r.t - 3) / 10); h.group.position.lerpVectors(r.from, r.hover, u); if (Math.hypot(r.hover.x - h.group.position.x, r.hover.z - h.group.position.z) > 1) r.yaw = Math.atan2(r.hover.x - h.group.position.x, r.hover.z - h.group.position.z); r.pitch = 0.18 * (1 - u); }
  else if (r.t < 17) { r.phase = 'down'; h.group.position.copy(r.hover); h.hoist((r.hover.y - f.y - 1.4) * ease((r.t - 13) / 4)); }
  else if (r.t < 21) { r.phase = 'up'; r.aboard = true; h.hoist((r.hover.y - f.y - 1.4) * (1 - ease((r.t - 17) / 4))); }
  else if (r.t < 28) { r.phase = 'away'; h.hoist(0); const u = ease((r.t - 21) / 7); h.group.position.lerpVectors(r.hover, r.from.clone().setY(r.from.y + 40), u); r.pitch = -0.15 * u; }
  else if (r.phase !== 'gone') { r.phase = 'gone'; audio.rotor?.(0); rescueDone(); }
  h.group.position.y += Math.sin(t * 1.7) * 0.02;
  h.group.rotation.set(r.pitch || 0, r.yaw || 0, 0);
  // first close over you lying there, then up above the treetops to watch the helicopter come in
  if (r.t < 3) { const k = r.t / 3; camera.position.set(f.x + Math.sin(f.yaw) * 1.2, f.y + 2.2 + k * 2, f.z + Math.cos(f.yaw) * 1.2); camera.lookAt(f.x, f.y + 0.2, f.z); }
  else {
    const k = Math.min(1, (r.t - 3) / 4), ang = f.yaw + 0.6 + r.t * 0.02, back = 34, cx = f.x + Math.sin(ang) * back, cz = f.z + Math.cos(ang) * back;
    camera.position.set(cx, Math.max(groundH(cx, cz) + 3 + 34 * (k * k * (3 - 2 * k)), f.y + 4 + 30 * (k * k * (3 - 2 * k))), cz);
    camera.lookAt(new THREE.Vector3(f.x, f.y + 8, f.z).lerp(h.group.position, 0.6));
  }
}
function rescueDone() {
  const f = fall, peace = S.mode === 'peaceful', drop = f.drop || 6;
  const days = peace ? 1 : clamp(Math.round(3 + drop / 5), 3, 14), why = (peace ? RESCUE.peaceful : RESCUE.challenge)[Math.floor(Math.random() * (peace ? 2 : 3))];
  const bill = peace ? 0 : Math.min(Math.round(S.cash || 0), 250);
  const n = nearest(f.x, f.z, 400); if (n) S.s = clamp(n.s, 0, D.TOTAL_M);
  rescue.heli.dispose(); rescue = null; fall = null;
  let left = days;
  const draw = () => {
    $('event').innerHTML = `<h2>🚁 Rescued</h2><p>A search and rescue crew flew you out to the hospital. ${why}</p>
      ${peace ? '<p class="good">Patched up and back on the trail the very next morning.</p>' : `<p>${bill ? `The hospital co-pay: $${bill}. ` : ''}The doctor says <b>${days} days</b> off your feet before you hike again.</p><p id="recov">Recovering: day <b>${days - left}</b> of ${days}</p>`}
      <div class="choices"><button id="recovGo" ${left > 0 && !peace ? 'disabled' : ''}>${peace ? '🥾 Back to the trail' : left > 0 ? '⏳ Resting…' : '🥾 Back to the trail'}</button></div>`;
    $('recovGo').onclick = () => {
      if (left > 0 && !peace) return;
      show('event', false); $('bottom').style.visibility = ''; mode = 'hike'; jump(S.s); hud(); save();
      toast(peace ? 'Next morning' : `${days} days later`, 'rested, with a little food and water. Back on the trail where you fell', 6);
    };
  };
  mode = 'event'; draw();
  field.plugIn(); S.zeros += days; S.day += days; S.hour = 7.5; relieved(S); mended(); S.cash = Math.max(0, (S.cash || 0) - bill); S.wet = 0; S.blisters = 0; S.buzz = 0; S.hang = 0;
  trail.note(peace ? 'Airlifted out after a fall. Back on the trail the next morning.' : `Airlifted out after a fall. ${days} days in recovery before I could hike again.`);
  if (!peace) { const iv = setInterval(() => { left--; if (left <= 0) { clearInterval(iv); left = 0; } draw(); }, 700); }
  save();
}

/* ---------- drinks: a buzz in town, trouble on the trail, a hangover after ---------- */
const absHour = () => (S.day - 1) * 24 + S.hour;
function drinkTick() {
  const now = absHour();
  if (S.buzzT === null || S.buzzT === undefined) S.buzzT = now;
  const dh = clamp(now - S.buzzT, 0, 240); S.buzzT = now;
  if (!dh) return;
  if (S.buzz > 0) {
    S.buzzPeak = Math.max(S.buzzPeak || 0, S.buzz);
    S.buzz = Math.max(0, S.buzz - 0.8 * dh);
    if (S.buzz <= 0 && S.buzzPeak >= 3.5) {                        // it wears off, and here comes the bill
      S.hang = Math.min(12, S.buzzPeak * 1.4); S.buzzPeak = 0;
      const [a, b] = HANGOVER[Math.floor(Math.random() * HANGOVER.length)]; toast('🤕 ' + a, b, 7); trail.note('Woke up with a hangover.');
    } else if (S.buzz <= 0) S.buzzPeak = 0;
  } else if (S.hang > 0) {
    if (!camp?.sleeping) S.hang = Math.max(0, S.hang - dh);          // you sleep it off only partly: it is waiting for you in the morning
    if (S.hang <= 0) toast('Hangover gone', 'you feel human again', 4);
  }
}
const boozeK = () => (1 - 0.05 * Math.min(S.buzz || 0, 6)) * (S.hang > 0 ? 0.88 : 1);
function stumbles(miles) {
  if ((S.buzz || 0) < 2 || mode !== 'hike') return;
  S.stumbleMi = (S.stumbleMi || 0) + miles;
  if (S.stumbleMi < 0.22 + 0.5 / Math.max(1, S.buzz)) return;
  S.stumbleMi = 0;
  const pool = STUMBLES.filter(([, f]) => roam ? f !== STUMBLES[5][1] : true), [text, fx] = pool[Math.floor(Math.random() * pool.length)];
  const r = fx(S, S.mode !== 'peaceful');
  if (r === 'time') addHours(0.15);
  if (r === 'wander' && !roam && S.buzz >= 3) { startRoam(heading + (Math.random() < 0.5 ? -0.7 : 0.7), 'You wandered off the trail'); roam.drunk = 10; toast('🍺 ' + text, 'you are off the trail now. Steer ◀ ▶ or tap ↩ Trail', 7); trail.note(text); return; }
  toast('🍺 ' + text, S.buzz >= 5 ? 'maybe sit down for a minute' : 'still a bit buzzed', 6);
  trail.note(text);
}

/* ---------- No Rush, at the hostel with his coffee ---------- */
let noRush = null;
function setNoRush(scn) {
  if (noRush) { noRush.person.dispose(); noRush.tent.removeFromParent(); noRush.tent.traverse((o) => o.geometry?.dispose()); noRush.person.group.removeFromParent(); noRush.chair.removeFromParent(); noRush.chair.traverse((o) => o.geometry?.dispose()); noRush = null; }
  if (!scn?.stand) return;
  const st = scn.stand, fx = Math.sin(st.yaw), fz = Math.cos(st.yaw), rx = Math.cos(st.yaw), rz = -Math.sin(st.yaw);
  const px = st.x - rx * 2.3 - fx * 0.5, pz = st.z - rz * 2.3 - fz * 0.5, face = Math.atan2(st.x - px, st.z - pz), gy = groundH(px, pz);
  const person = new Person(NO_RUSH_LOOK, { pack: { kind: 'none' }, res: 256, skinRes: 512 });
  person.group.position.set(px, gy, pz); person.group.rotation.y = face;
  const cup = mug(); person.group.add(cup);
  scene.add(person.group);
  const chair = noRushChair(); chair.position.set(px, gy, pz); chair.rotation.y = face; scene.add(chair);
  const tent = noRushTent(), tx = px - rx * 2.7 - fx * 0.9, tz = pz - rz * 2.7 - fz * 0.9;      // his tent is pitched right beside his chair
  tent.position.set(tx, groundH(tx, tz), tz); tent.rotation.y = Math.atan2(st.x - tx, st.z - tz) + 0.4; scene.add(tent);
  noRush = { person, tent, chair, cup, sip: 0 };
}
const nrV = new THREE.Vector3(), nrV2 = new THREE.Vector3(), nrQ = new THREE.Quaternion();
function noRushTick(dt) {
  const p = noRush.person; noRush.sip += dt;
  const sip = Math.max(0, Math.sin(noRush.sip * 0.6) - 0.85) / 0.15;        // 0..1, a slow sip every ~10 s
  p.update(dt, { speed: 0, talk: mode === 'event' && !!noRush.talk, sit: 1, coffee: sip });
  // the mug rides in the right hand but always stays upright (tilting a little on each sip)
  const hand = p.bones['hand.R'], g = p.gait.arm.R.grip;
  p.group.updateMatrixWorld(true);
  hand.getWorldPosition(nrV); nrV2.copy(g).applyQuaternion(hand.getWorldQuaternion(nrQ)); nrV.add(nrV2); nrV.y += 0.015;
  noRush.cup.position.copy(p.group.worldToLocal(nrV));
  noRush.cup.rotation.set(-sip * 0.5, 0.9, 0); noRush.cup.updateMatrixWorld(true);
}

/* ---------- yellow and aqua blazing: a ride up the trail ---------- */
function yellowTo(e, kind) {
  const from = S.s, to = clamp(e.s + dir() * 14, 0, D.TOTAL_M), mi = Math.abs(to - from) / D.MI;
  if (kind === 'aqua') S.aqua = (S.aqua || 0) + mi; S.yellow = (S.yellow || 0) + mi;
  (S.skips ||= []).push([+(from / D.MI).toFixed(1), +(to / D.MI).toFixed(1), kind]);
  for (const sh of SHELTERS) if ((sh.m * D.MI - from) * dir() > 0 && (sh.m * D.MI - to) * dir() < 0) S.done[sh.m] = 1;
  townScene = null; setNoRush(null); document.body.classList.remove('town');
  jump(to); hud();
  trail.note(kind === 'aqua' ? `Aqua-blazed ${mi.toFixed(0)} miles down the Shenandoah River by canoe to ${e.name}.` : `Yellow-blazed ${mi.toFixed(0)} miles by car to ${e.name}.`);
  return mi;
}

/* ---------- nature calls: bladder, bowels, privies and cat holes ---------- */
// [pee, poo, trigger food (eating more of it the same day hits harder)]
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const GUT = {
  coffee: [10, 7, 1], burger: [4, 16, 0], pizza: [3, 22, 1], chili: [4, 32, 1], buffet: [6, 34, 1], icecream: [6, 24, 1], donuts: [2, 16, 1], candy: [0, 5, 0],
  beer: [16, 2, 1], pitcher: [36, 5, 1], moonshine: [7, 3, 1], wine: [10, 2, 1], soda: [10, 0, 0],
  pancakes: [2, 15, 1], breakfast: [3, 9, 0], lunch: [2, 8, 0], snack: [1, 4, 0], dinner: [3, 13, 0], homecooked: [3, 15, 0], prunes: [2, 30, 1], hotsauce: [2, 18, 1]
};
const GUT_JOKE = [
  'Your stomach makes a noise like a distant bear.', 'Your gut files a formal complaint.', 'That was one too many. Your insides know it.',
  'Somewhere deep inside, a countdown has started.', 'You hear a gurgle. So does the hiker next to you.'
];
function eat(kind, n = 1) {
  const g = GUT[kind]; if (!g) return;
  const today = Math.floor(S.day);
  if (S.eatDay !== today) { S.eatDay = today; S.eatN = {}; }
  const c = (S.eatN[kind] = (S.eatN[kind] || 0) + n), mult = g[2] ? 1 + 0.7 * Math.max(0, c - 1) : 1;
  S.gutP += g[0] * n * mult; S.gutB += g[1] * n * mult;
  if (g[2] && c >= 2 && g[1] >= 7) toast('🌀 ' + GUT_JOKE[Math.floor(Math.random() * GUT_JOKE.length)], 'better know where the next privy is', 6);
}
const needK = () => (S.pee > 92 ? 0.93 : 1) * (S.poo > 85 ? 0.82 : 1) * breaks.chafe();          // the urgent shuffle
function needsTick() { if (beastNow() || watchNow()) return;
  const now = absHour();
  if (S.needT === null || S.needT === undefined) { S.needT = now; S.wLast = S.water; S.fLast = S.food; return; }
  const dh = clamp(now - S.needT, 0, 48); S.needT = now;
  if (dh) { breaks.tick(dh); field.tick(dh); }
  const dw = S.wLast - S.water, df = S.fLast - S.food; S.wLast = S.water; S.fLast = S.food;
  if (dw > 0 && dw < 1.5) S.gutP += dw * 26;                                      // what you drink comes back out
  if (df > 0 && df < 2) S.gutB += df * 16;                                        // and so does what you eat
  if (!dh) return;
  const bz = Math.min(4, S.buzz || 0), sleep = camp?.sleeping ? 0.5 : 1, tp = Math.min(S.gutP, S.gutP * 0.8 * dh * (1 + 0.35 * bz)), tb = Math.min(S.gutB, S.gutB * 0.17 * dh * sleep * (1 + 0.3 * bz)), pee0 = S.pee, poo0 = S.poo;          // bz: alcohol hurries both along, the bladder most
  S.gutP -= tp; S.gutB -= tb;
  S.pee = Math.min(100, S.pee + tp + (3.2 + 4 * bz) * dh * sleep); S.poo = Math.min(100, S.poo + tb + (1.1 + 0.8 * bz) * dh * sleep);
  if (camp?.sleeping) { S.pee = Math.min(S.pee, Math.max(pee0, 80)); S.poo = Math.min(S.poo, Math.max(poo0, 65)); }          // you wake up needing to go, with time to do it (a player's report: full the moment she woke up)
  const peace = S.mode === 'peaceful';
  for (const [k, lv, title, sub] of [['pee', 72, '🚻 You need to pee', 'step off the trail, or find a privy (🧻)'], ['pee', 92, '🚻 You REALLY need to pee', 'like, now'],
    ['poo', 66, '💩 Nature is calling', 'tap 🧻: a privy, or a private spot for a cat hole'], ['poo', 88, '💩 Nature is CALLING', 'you are doing the urgent shuffle']]) {
    const mk = k + lv;
    if (S[k] >= lv && !S.needMark[mk]) { S.needMark[mk] = 1; if (mode === 'hike' || mode === 'arrive') toast(title, sub, 6); }
    if (S[k] < lv - 15) S.needMark[mk] = 0;
  }
  if (!peace && mode === 'hike' && !bath) {
    if (S.pee >= 100) accident('pee');
    else if (S.poo >= 100) accident('poo');
  }
}
function accident(k) {
  const pee = k === 'pee';
  S[k] = 0; if (!pee) S.pee = Math.min(S.pee, 30);
  S.wet = Math.min(1, (S.wet || 0) + (pee ? 0.35 : 0.5)); S.energy = Math.max(0, S.energy - (pee ? 6 : 15));
  const care = breaks.soil(pee ? 1 : 2), line = pee ? 'You did not make it to a tree in time. ' + care : 'On the A.T. Nobody saw. Probably. ' + care;
  toast(pee ? '😳 Oops' : '😱 Code brown', line, 10); trail.note(pee ? 'Wet my pants on the trail. It happens.' : `A code brown near mile ${mile().toFixed(1)}. We do not talk about it.`);
}

// privies: the shelter's (when the inventory lists one), and the standalone ones at campsites, gaps and parking areas
const privyObjs = new Map(); let privyT = 0;
function privyModel() { const g = new THREE.Group(), K = new BUILD.Kit(6); K.frame.identity(); BUILD.privy(K); K.build(BUILD.mats(), g); return g; }
function privySpot(pv) {                                     // standalone privy: beside the trail, door facing it
  const s = pv[0] * D.MI, a = D.pathPos(clamp(s - 2, 0, D.TOTAL_M), {}), b = D.pathPos(clamp(s + 2, 0, D.TOTAL_M), {}), c = D.pathPos(s, {});
  const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, nx = tz / l, nz = -tx / l, off = clamp(pv[2], 7, 16);
  const x = c.x + nx * off, z = c.z + nz * off;
  return { x, z, y: groundH(x, z), yaw: Math.atan2(-nx, -nz), door: { x: x - nx * 1.1, z: z - nz * 1.1 } };
}
function privyTick() {
  for (const [m, o] of privyObjs) if (Math.abs(m * D.MI - S.s) > 500) { o.removeFromParent(); o.traverse((q) => q.geometry?.dispose()); const i = pads.indexOf(o.userData.pad); if (i >= 0) pads.splice(i, 1); privyObjs.delete(m); }
  for (const pv of PRIVIES) {
    if (Math.abs(pv[0] * D.MI - S.s) > 400 || privyObjs.has(pv[0])) continue;
    const sp = privySpot(pv), g = privyModel(); g.userData.pad = { x: sp.x, z: sp.z, y: sp.y, r: 2.8 }; pads.push(g.userData.pad); g.position.set(sp.x, sp.y, sp.z); g.rotation.y = sp.yaw; scene.add(g); privyObjs.set(pv[0], g);
  }
}
function privyNear() {
  if (active?.privy) { const p = active.privy(); if (Math.hypot(p.door.x - P.x, p.door.z - P.z) < 90) return { name: active.data.n, door: p.door, box: p.box }; }
  for (const pv of PRIVIES) if (Math.abs(pv[0] * D.MI - S.s) < 60) { const sp = privySpot(pv); if (Math.hypot(sp.x - P.x, sp.z - P.z) < 90) return { name: pv[1], door: sp.door, box: sp, far: pv[2] > 40 ? pv[2] : 0 }; }
  return null;
}
function privyAhead(sign) {
  const here = S.s / D.MI, list = [...PRIVIES.map((p) => [p[0], p[1]]), ...SHELTERS.filter((s) => SHELTER_PRIVY.has(s.m)).map((s) => [s.m, s.n])];
  let best = null; for (const [m, n] of list) { const d = (m - here) * dir() * sign; if (d > 0.03 && (!best || d < best[0])) best = [d, n]; }
  return best;
}

// the bathroom trip itself: walks, poses and waits are driven by step(), so time-lapse and tests work
let bath = null, bathSpot = null, bathMarks = [];
const bathWait = (sec) => new Promise((r) => { bath.waits.push({ t: sec, r }); });
const bathWalk = (path) => new Promise((r) => { const c = [0]; for (let i = 1; i < path.length; i++) c.push(c[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)); townWalk = { p: path, c, len: c[c.length - 1], d: 0, cb: r, ground: true, cur: { ...path[0], yaw: Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z) } }; });
const PRIVY_LINE = [
  'A spider the size of a quarter watches you from the corner. You watch it back.', 'Someone has written “BRING TP. TRUST ME.” on the wall. You trust them.',
  'It is a moldering privy: a sign asks you to toss in a handful of leaves when you are done. You do.', 'No door. Just a three-sided box and a view of the whole valley. Honestly? Best seat on the trail.',
  'The privy log has a poem in it. It rhymes “Katahdin” with “I’m not kiddin’.”', 'A mouse runs out as you go in. Fair enough, it was here first.',
  'Graffiti on the wall: “Hike your own hike. Poop your own poop.” Wise words.', 'It smells exactly as bad as you feared, and the view through the moon cut-out is lovely.'
];
const TREE_LINE = ['You find a nice wide oak. It does not judge.', 'Behind a rhododendron, well off the trail. Ahh.', 'A friendly hemlock gives you some privacy.', 'A chipmunk watches, unimpressed.'];
function bathPanel(title, html, btns = []) {
  $('event').innerHTML = `<h2>${title}</h2>${html}<div class="choices">${btns.map(([id, label, off]) => `<button data-bath="${id}" ${off ? 'disabled' : ''}>${label}</button>`).join('')}</div>`;
  show('event'); $('bottom').style.visibility = 'hidden';
}
function bathEnd(after) {
  townWalk = null; bathSpot = null; const was = bath?.was; bath = null; show('event', false); $('bottom').style.visibility = '';
  if (after) after(); else { mode = 'hike'; if (was) setWalking(true); }
  hud();
}
function bathStart(after) {
  bath = { waits: [], after, was: walking && mode === 'hike', choice: null };
  setWalking(false); setRunning(false); if (!after) mode = 'event';
}
const here3 = () => ({ x: P.x, z: P.z, y: groundH(P.x, P.z) });
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const bar = (v, c) => `<div style="height:10px;background:rgba(255,255,255,.15);border-radius:5px;overflow:hidden;margin:3px 0 8px"><div style="width:${Math.round(v)}%;height:100%;background:${c}"></div></div>`;
// the 🧻 menu
function bathroom(after) {
  if (bath || fall || (mode !== 'hike' && !after)) return;
  bathStart(after);
  const pv = privyNear(), off = roam ? nearest(roam.x, roam.z, 400) : null, d = off ? off.d : 0, ahead = privyAhead(1), back = privyAhead(-1);
  const stomach = S.gutB > 12 ? ' (lunch is still on its way down)' : '';
  bathPanel('🧻 Nature calls', `<p>💧 Bladder ${Math.round(S.pee)}%${bar(S.pee, '#e8c547')}💩 Bowels ${Math.round(S.poo)}%${stomach}${bar(S.poo, '#9a6a3a')}</p>
    <p style="font-size:11.5px;opacity:.85">${pv ? `🚽 ${esc(pv.name)} privy is right here.` : `Next privy ahead: ${ahead ? `${esc(ahead[1])}, ${ahead[0].toFixed(1)} mi` : 'none listed'}${back ? ` · behind you: ${back[0].toFixed(1)} mi` : ''}.`}
    ${roam ? ` You are ${Math.round(d)} m from the nearest bit of trail.` : ''} Leave No Trace: pee and dig cat holes at least 200 ft (about 60 m, 70 big steps) from the trail, water and camp.</p>`, [
    ...(pv ? [['privy', `🚽 Use the privy${pv.far ? ` (${Math.round(pv.far)} m side trail)` : ''}`]] : []),
    ['pee', roam ? '🌲 Pee behind a tree' : '🌲 Step off the trail to pee'],
...(!byCamp() && d >= 60 ? [['cat', '💩 Dig a cat hole right here']] : [['far', byCamp() ? '💩 Walk out of sight of camp and dig a cat hole' : '💩 Find a private spot and dig a cat hole'], ...(roam && !byCamp() ? [['cat', '🙈 Dig right here (too close to the trail)']] : [])]),
    ...(breaks.canChange() ? [['br:change', '👕 Change into your spare clothes']] : []),
    ['back', '⬅️ Never mind']
  ]);
}
async function usePrivy(pv) {
  const from = here3(), door = { ...pv.door, y: groundH(pv.door.x, pv.door.z) }, yaw = Math.atan2(pv.box.x - door.x, pv.box.z - door.z);
  bathPanel('🚽 To the privy', `<p>${pv.far ? `A ${Math.round(pv.far)} m side trail to ${esc(pv.name)} privy.` : `Over to the ${esc(pv.name)} privy.`}</p>`);
  // round the shelter, the tents, the fire and the trees, never through them (report AT-42)
  const way = wayRound(from, door, [active?.G, active?.social?.group, ...privyObjs.values()], { trunks: world.standing((from.x + door.x) / 2, (from.z + door.z) / 2, Math.min(30, Math.hypot(door.x - from.x, door.z - from.z) / 2 + 5)), ground: groundH });
  await bathWalk(way);
  bathSpot = { ...door, yaw, hide: true };
  bathPanel('🚽 Occupied', `<p>${pick(PRIVY_LINE)}</p>`);
  await bathWait(3.5);
  addHours(0.1 + (pv.far ? pv.far * 2 / 1.2 / 3600 : 0) + S.poo / 100 * 0.12);
  S.pee = 0; S.poo = 0; S.privies = (S.privies || 0) + 1; if (active && !active.wild) field.expose(field.outbreak(active.data.m) ? 0.15 : 0.004);
  if (!Gear.has(S, 'trowel') && Gear.counts(S) && Math.random() < 0.4) toast('🧻 No toilet paper here', 'thank goodness for the privy’s emergency roll', 4);
  bathSpot = { ...door, yaw: yaw + Math.PI };
  await bathWalk([...way].reverse());
  bathEnd(bath.after);
  toast('Much better', 'onward', 3);
}
// the yellow spot in the snow (a player's wish, AT-56): it spreads while you stand there and stays as long as the other marks
function yellowSnow(x, z, yaw) {
  if (ATM.uSnow.value < 0.3) return null; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 9 + (i % 3) * 3 : 0, X = 32 + Math.cos(a) * r, Y = 32 + Math.sin(a) * r, q = g.createRadialGradient(X, Y, 1, X, Y, i ? 13 : 19); q.addColorStop(0, 'rgba(236,196,40,.85)'); q.addColorStop(0.6, 'rgba(240,206,70,.5)'); q.addColorStop(1, 'rgba(244,222,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const geo = new THREE.PlaneGeometry(0.84, 0.84, 12, 12), A = geo.attributes.position, cx = x + Math.sin(yaw) * 0.62, cz = z + Math.cos(yaw) * 0.62, y0 = drawnH(cx, cz); for (let i = 0; i < A.count; i++) { const u = A.getX(i), v = A.getY(i) * 1.25, px = u * Math.cos(yaw) + v * Math.sin(yaw), pz = -u * Math.sin(yaw) + v * Math.cos(yaw); A.setXYZ(i, px, drawnH(cx + px, cz + pz) - y0 + 0.012, pz); } geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide })); m.position.set(cx, y0, cz); m.receiveShadow = true; m.material.opacity = 0; scene.add(m); bathMarks.push(m); if (bathMarks.length > 6) bathMarks.shift().removeFromParent(); return m;
}
const SNOW_LINE = ['You try to write your name. You run out after two letters.', 'You aim for a heart. It looks more like a potato.', 'Now everybody will know which snow not to eat.', 'Steam rises. The snow turns yellow. Nature is beautiful.'];
async function pee() {
  const from = here3();
  let spot = from, yaw = roam ? -roam.yaw : 0;
  if (!roam) {                                               // a few steps off the trail and behind a tree
    const a = D.pathPos(clamp(S.s - 2, 0, D.TOTAL_M), {}), b = D.pathPos(clamp(S.s + 2, 0, D.TOTAL_M), {}), tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, side = Math.random() < 0.5 ? 1 : -1;
    const nx = tz / l * side, nz = -tx / l * side; spot = { x: P.x + nx * 7, z: P.z + nz * 7 }; spot.y = groundH(spot.x, spot.z);
    bathPanel('🌲 Off the trail', '<p>You step off the trail and look for a good tree.</p>');
    await bathWalk([from, spot]); yaw = Math.atan2(nx, nz);
  } else if (byCamp()) {
    const c = active.site, T = world.standing(c.x, c.z, 22).filter((w) => w.r > 0.12 && Math.hypot(w.x - c.x, w.z - c.z) > 9 && !(waterAt(w.x, w.z).depth > 0)).sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0], a = T ? Math.atan2(T.x - from.x, T.z - from.z) : roam.yaw + 0.6, l = T ? Math.max(4, Math.hypot(T.x - from.x, T.z - from.z) - T.r - 0.7) : 12;
    spot = { x: from.x + Math.sin(a) * l, z: from.z + Math.cos(a) * l }; spot.y = groundH(spot.x, spot.z); yaw = a; bathPanel('🌲 Away from camp', '<p>You pick a tree well away from the tent.</p>'); await bathWalk([from, spot]);
  } else yaw = playerYaw ?? 0;
  bathSpot = { ...spot, yaw };
  const spotty = yellowSnow(spot.x, spot.z, yaw); if (spotty) pitchOff = Math.min(pitchOff, -0.3); bathPanel(spotty ? '🟡 Ahh' : '🌲 Ahh', `<p>${pick(spotty ? SNOW_LINE : TREE_LINE)}</p>`);
  if (spotty) for (let i = 1; i <= 10; i++) { spotty.material.opacity = i / 10; await bathWait(0.32); } else await bathWait(2.5); addHours(0.05); S.pee = 0;
  if (!roam || spot !== from) { bathSpot = null; await bathWalk([spot, from]); }
  bathEnd(bath.after);
}
// from a camp of your own you go a good way into the woods first, out of sight of the tent, the fire and the trail, and walk back when done
const byCamp = () => !!active?.wild && Math.hypot(P.x - active.site.x, P.z - active.site.z) < 45;
const putAt = (q) => { roam = q; P.x = q.x; P.z = q.z; P.y = groundH(q.x, q.z); heading = q.yaw; playerYaw = camY = null; yawOff = pitchOff = 0; world.update(P.x, P.z, S.s, 1); world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z); shadowT = 0; };
const bathFade = (v) => { $('fade').style.opacity = v; return bathWait(0.7); };
// Anywhere else too (2027-01-02, a player's report: she walked and walked and kept crossing switchbacks): the place furthest from every bit of trail, up to 180 m out
async function intoWoods() {
  const own = byCamp(), from = here3(), home = roam, look = heading, s0 = S.s, c = own ? active.site : from; let b = null, bq = 1e9;
  for (const r of [64, 76, 88, 110, 140, 180]) for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, n = nearest(x, z, 260); if (!n || n.d > 215) continue;
    const g = groundH(x, z), q = Math.max(0, 62 - n.d) * 0.6 + (waterAt(x, z).depth > 0.01 ? 60 : 0) + Math.abs(g - groundH(c.x, c.z)) * 0.5 + Math.abs(groundH(x + 1, z) - g) * 9 + Math.abs(groundH(x, z + 1) - g) * 9 + r * 0.02; if (q < bq) { bq = q; b = { x, z, a, d: n.d }; }
  }
  if (!b) return null;
  const way = (x, z, m) => { const q = { x: x + Math.sin(b.a) * m, z: z + Math.cos(b.a) * m }; q.y = groundH(q.x, q.z); return q; };
  // round the tent, not through it
  const s = [-1, 1].map((k) => way(c.x + Math.cos(b.a) * 3.4 * k, c.z - Math.sin(b.a) * 3.4 * k, 0)).sort((p, q) => Math.hypot(p.x - from.x, p.z - from.z) - Math.hypot(q.x - from.x, q.z - from.z))[0], ahead = (from.x - c.x) * Math.sin(b.a) + (from.z - c.z) * Math.cos(b.a) > 1, out = ahead || !own ? [from, way(from.x, from.z, 9)] : [from, s, way(s.x, s.z, 9)];
  // and round the fire
  const f = own ? active.fire.position : null; if (f) for (let i = out.length - 1; i > 0; i--) { const p = out[i - 1], q = out[i], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, dx = (q.x - p.x) / l, dz = (q.z - p.z) / l, u = (f.x - p.x) * dx + (f.z - p.z) * dz, o = (f.x - p.x) * dz - (f.z - p.z) * dx; if (u > 0.3 && u < l && Math.abs(o) < 1.4) { const k = o > 0 ? -1.6 : 1.6, w = { x: f.x + dz * k, z: f.z - dx * k }; w.y = groundH(w.x, w.z); out.splice(i, 0, w); } }
  bathPanel('🌲 Into the woods', `<p>${b.d >= 60 ? `Seventy big steps from ${own ? 'camp, ' : ''}trail and water.` : 'The trail winds about on every side here. You pick the most hidden spot there is.'} You take the ${Gear.has(S, 'trowel') ? 'trowel' : 'long way round the ferns'} and go.</p>`);
  await bathWalk(out); bathSpot = { ...out[out.length - 1], yaw: b.a }; await bathFade(1);
  // a clear bit of ground there, no trunk within reach
  putAt({ ...(home || { t: 0, slope: 0, auto: false, drunk: 0 }), x: b.x, z: b.z, yaw: b.a + Math.PI }); let best = null, q0 = -1;
  for (let i = 0; i < 40; i++) { const r = Math.sqrt(i) * 0.8, a = i * 2.4, x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r; if (waterAt(x, z).depth > 0.01) continue; const q = Math.min(2.2, ...world.standing(x, z, 4).map((w) => Math.hypot(w.x - x, w.z - z) - w.r)) - r * 0.03; if (q > q0) { q0 = q; best = { x, z }; } }
  if (best) putAt({ ...roam, ...best }); addHours(0.05); bathSpot = { ...here3(), yaw: b.a, off: true }; await bathFade(0);
  return async () => {
    bathSpot = { ...here3(), yaw: b.a + Math.PI }; await bathFade(1); putAt(home || { ...from, yaw: look }); if (!home) { roam = null; heading = look; S.s = s0; }          // S.s follows you in the woods: no free metres for a cat hole
    addHours(0.05); bathPanel(own ? '🏕️ Back to camp' : '🥾 Back to where you were', '<p>Clean hands first. Then the rest of the day.</p>');
    townWalk = null; bathSpot = null; const w = bathWalk([...out].reverse()); $('fade').style.opacity = 0; await w;
  };
}
function catHole(far) {
  const camped = far || byCamp(), n = nearest(P.x, P.z, 400), d = n ? n.d : 0; let sp = here3(), yaw = (roam ? roam.yaw : heading) + Math.PI, back2 = null;
  const go = async () => {
    if (camped) { back2 = await intoWoods(); sp = here3(); if (roam) yaw = roam.yaw + Math.PI; }
    const trowel = Gear.has(S, 'trowel') || !Gear.counts(S);
    const kind = trowel ? 'trowel' : 'stick', fx = Math.sin(yaw), fz = Math.cos(yaw), hx = sp.x - fx * 0.05, hz = sp.z - fz * 0.05, hole = makeHole(scene, hx, hz, yaw, groundH), scratch = () => audio.step(false, 0, ATM.uSnow.value, false);
    // kneeling behind it to dig, then a step forward to squat over it. The pack comes off for all of this
    const back = { x: hx - fx * 0.56, z: hz - fz * 0.56 }; back.y = groundH(back.x, back.z); const sec = trowel ? 6 : 9; let work = makeDig(scene, hole, yaw, kind, sec, scratch);
    bathSpot = { ...back, yaw, squat: 0.86, dig: true, off: true, work, turn: 2.15 };
    bathPanel('💩 Digging', `<p>${trowel ? 'You dig a hole six to eight inches deep with your trowel.' : 'No trowel. You scrape a hole with a stick and the heel of your boot. It takes a while.'}</p>`);
    await bathWait(sec); addHours(trowel ? 0.08 : 0.2); work.dispose(); hole.set(1);
    bathSpot = { ...back, yaw, off: true };
    bathPanel('💩 A proper cat hole', '<p>Six inches deep, well off the trail. Now for the main event.</p>', [['squat', '🧎 Squat over the cat hole'], ['view', '🏞️ Go, and take in the view']]);
    const how = await new Promise((r) => { bath.choice = r; });
    if (how === 'view') {
      const film = makeView({ ...sp, y: groundH(sp.x, sp.z) }, yaw, (x, z) => LAND.midH(D.latOf(z), D.lonOf(x)), groundH); bathSpot = { ...sp, yaw, squat: 1, off: true, hide: true, film }; show('event', false); document.body.classList.add('catview');
      await new Promise((r) => { bath.film = r; }); document.body.classList.remove('catview'); bathSpot = { ...sp, yaw, squat: 1, off: true }; S.energy = Math.min(100, S.energy + 2);
      if (!S.catView) { S.catView = 1; trail.note('Dug a cat hole with a better view than most hotels.'); }
    } else {
      bathSpot = { ...sp, yaw, squat: 1, off: true };
      bathPanel('💩 …', `<p>${pick(['You squat over the hole, knees creaking. The birds keep singing. So does your stomach.', 'Squatting over a cat hole: the most honest moment on the trail.', 'Thighs burning, you balance over the hole and admire a nearby fern.'])}</p>`);
      const guest = !camped && d < 60 && Math.random() < 0.4 || window.__awk ? awkward({ scene, groundH, say: (l) => toast(l, 'a day hiker, very friendly', 5) }, sp, yaw) : null;
      if (guest) { bathSpot.work = { aim(dt) { guest.tick(dt); }, show() {}, dispose() {} }; await bathWait(8.5); bathPanel('💩 …', `<p>${guest.back}</p>`); await bathWait(3); guest.end(); S.awkward = (S.awkward || 0) + 1; if (S.awkward === 1) trail.note('Met a very friendly day hiker at the worst possible moment.'); } else await bathWait(5);
    }
    addHours(0.12); S.poo = 0; S.pee = Math.min(S.pee, 10);
    const tp = Gear.has(S, 'trowel') || !Gear.counts(S);
    bathPanel('💩 Done', `<p>${tp ? 'Toilet paper goes in a zip bag to pack out. Leave No Trace.' : 'No TP. You pick a big, soft leaf, checking very carefully that it is not poison ivy.'}</p>`, [['cover', '🪏 Fill it in and cover it']]);
    await new Promise((r) => { bath.choice = r; });
    work = makeDig(scene, hole, yaw, kind, 3, scratch, true); bathSpot = { ...back, yaw, squat: 0.86, dig: true, off: true, work, turn: 2.15 }; await bathWait(3.4); work.dispose(); hole.fill(1);
    const mark = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.4, 5), hole.dirt); mark.position.set(0.02, 0.18, 0); mark.rotation.z = 0.15; hole.group.add(mark);
    bathMarks.push(hole.group); if (bathMarks.length > 6) { const o = bathMarks.shift(); o.removeFromParent(); }
    S.catholes = (S.catholes || 0) + 1; if (back2) await back2(); bathSpot = null;
    bathEnd(bath.after); toast('Covered and disguised', 'with a stick standing in it, so nobody digs there again', 4);
  };
  if (d < 60 && !camped) bathPanel('💩 Too close', `<p>You are only ${Math.round(d)} m (${Math.round(d * 3.28)} ft) from the trail, and somebody may walk by. Leave No Trace says at least 200 ft, away from water and camp too.</p>`, [['far', '🥾 Take me to a private spot'], ['anyway', '🙈 Dig here anyway'], ['back', '⬅️ Never mind']]);
  else go();
  bath.go = go;
}
$('event').addEventListener('click', (ev) => {
  const k = ev.target.dataset?.bath; if (k?.startsWith('cg:') && bath) { const f = bath.game; bath.game = null; if (f) f(k); return; } if (!k || !bath || breaks.click(k) || field.click(k)) return;
  if (k === 'back') return bathEnd(bath.after);
  if (k === 'privy') { const pv = privyNear(); if (pv) usePrivy(pv); return; }
  if (k === 'pee') return void pee();
  if (k === 'far') return void catHole(true);
  if (k === 'cat') return void (roam && catHole());
  if (k === 'anyway') { S.lnt = (S.lnt || 0) + 1; trail.note('Dug a cat hole too close to the trail. Sorry, Leave No Trace.'); return void bath.go(); }
  if ((k === 'squat' || k === 'cover' || k === 'view') && bath.choice) { const r = bath.choice; bath.choice = null; r(k); }
});
// the film of the view (cathole.js): the camera is its own; a tap or a key ends it
let filmFov = 0; const filmEnd = () => { if (bathSpot?.film && bathSpot.film.t > 1.2) bathSpot.film.stop = true; }; addEventListener('pointerdown', filmEnd, true); addEventListener('keydown', filmEnd, true);
function filmTick(dt) {
  if (bathSpot?.turn !== undefined) { if (drag) delete bathSpot.turn; else { const e = Math.atan2(Math.sin(bathSpot.turn - yawOff), Math.cos(bathSpot.turn - yawOff)); yawOff += e * Math.min(1, dt * 2.4); pitchOff += (-0.12 - pitchOff) * Math.min(1, dt * 2.4); lastInput = t; if (Math.abs(e) < 0.03) delete bathSpot.turn; } }      // round to the front, where there is something to see
  const f = bathSpot?.film; if (!f) { if (filmFov) { camera.fov = filmFov; camera.updateProjectionMatrix(); filmFov = 0; $('fade').style.opacity = 0; } return; }
  if (!filmFov) { filmFov = camera.fov; camera.fov = innerWidth < innerHeight ? 64 : 48; camera.updateProjectionMatrix(); } f.step(dt, camera, (v) => { $('fade').style.opacity = v; }); if ((f.done() || f.stop) && bath?.film) { const r = bath.film; bath.film = null; r(); }
}
const blurNow = (third) => { const b = bathSpot, on = third && b && b.squat >= 1 && !b.film && !b.hide && !townWalk; censor(on ? b : null, player?.height || 1.75, camera, $('view')); };
function bathTick(dt) {
  breaks.frame(dt); field.frame();
  if (!bath) return;
  for (const w of bath.waits) w.t -= dt;
  const done = bath.waits.filter((w) => w.t <= 0); bath.waits = bath.waits.filter((w) => w.t > 0); for (const w of done) w.r();
}

/* ---------- eating anywhere, washing clothes (breaks.js) ---------- */
const breaks = makeBreaks({
  S: () => S, get scene() { return scene; }, P: () => P, player: () => player, heading: () => (roam ? roam.yaw : heading), offTrail: () => !!roam, tall: () => player?.height || 1.75,
  free: () => mode === 'hike' && started && !beastNow() && !watchNow() && !townWalk && !townScene && !fall && !rescue && !bath && !clean, deep: () => swimOn || wade.depth > 0.12, busy: () => !!bath,
  start(after) { bathStart(after); return true; }, end: () => bathEnd(bath?.after), panel: bathPanel, walk: bathWalk, wait: bathWait, here: here3, spot(v) { if (v !== undefined) bathSpot = v; return bathSpot; }, dark: (v) => { $('fade').style.opacity = v; },
  standing: (x, z, r) => world.standing(x, z, r), creekNear: () => !!creeks && creeks.nearest(P.x, P.z).dist < 13, splash(x, z) { waves?.splash(x, z, 0.12); wetSound(0.12, 0); },
  sky: () => ({ rain: rainA, snow: snowA, night: ATM.uNight.value, temp: tempNow }), clock: () => clockText(S.hour), hours: (h) => addHours(h), gut: (k) => eat(k), stove: () => Gear.has(S, 'stove'),
  pet: () => (S.dog && !S.dogOut ? { name: petWords(S.dog.kind).name, icon: petWords(S.dog.kind).icon } : null), dogFed: (lb) => dogFed(lb), wag: () => dog?.wagTail(4), wetTent: () => field.canDry(), dryTent: () => field.dryOut(), dryTime: () => field.dryTime(), toast, note: (m) => trail.note(m), save
});
// tonight's low, the ukulele, the phone, wet tents and the rest of field.js
const lowTonight = () => J.temperature(trail.date(), D.latAt(S.s), D.eleAt(S.s), 4, 0) + airNow() + (active?.sense?.cold || 0);
// the stage for the games with your own hiker (campgames.js)
const stage = () => ({
  get scene() { return scene; }, groundH, here: here3, yaw: () => playerYaw ?? heading + Math.PI, standing: (x, z, r) => world.standing(x, z, r), water: waterAt, trail: (x, z) => nearest(x, z, 260)?.d ?? 99, tall: () => player?.height || 1.75, start(after) { if (bath) return false; const at = mode; bathStart(() => { mode = at; if (at === 'arrive') show('arrive'); after(); }); show('arrive', false); return true; }, end: () => bathEnd(bath?.after), panel: bathPanel, spot(v) { bathSpot = v; }, choose(f) { if (bath) bath.game = f; },
  // room to throw: brush and trees make way, but for the one that is used. Returns what puts them back
  room(L) { const own = L.map((c) => ({ ...c, all: true })), again = () => { world.refresh(own.map((c) => ({ x: c.x, z: c.z, r: c.r, reach: c.r + 14 }))); world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z); shadowT = 0; }; clears.push(...own); again(); return () => { for (const c of own) { const i = clears.indexOf(c); if (i >= 0) clears.splice(i, 1); } again(); }; }, dark: (v) => { $('fade').style.opacity = v; },
  click: () => audio.blip?.('click'), gas: (on) => audio.blip?.(on ? 'gas' : 'stop'), whoomp: (k) => audio.blip?.('whoomp', k), hiss: () => audio.blip?.('hiss'), bubble: (dt, k) => audio.bubble?.(dt, k), swish: () => audio.blip?.('swish'), knock: () => audio.blip?.('knock'), thud: () => audio.blip?.('thud')
});
const field = makeField({
  stage,
  S: () => S, get scene() { return scene; }, get audio() { return audio; }, toast, save: () => save(), note: (m) => trail.note(m), abs: () => absHour(), hours: (h) => addHours(h), date: () => trail.date(), low: lowTonight,
  sky: () => ({ rain: rainA, snow: snowA, night: ATM.uNight.value, temp: tempNow, hour: S.hour, wind: Math.min(1, ATM.uWind?.value || 0) }), active: () => active, people: () => (mode === 'hike' || !active ? 0 : active.social?.count || 0), asleep: () => !!camp?.sleeping, resting: () => mode === 'camp' || mode === 'arrive' || !!townScene, inTown: () => !!townScene,
  airTent: () => breaks.lunch(true), redraw: () => arrivePanel(), gut: (k) => eat(k), free: () => mode === 'hike' && started && !beastNow() && !watchNow() && !townWalk && !townScene && !fall && !rescue && !bath && !clean, deep: () => swimOn || wade.depth > 0.12, busy: () => !!bath,
  start(after) { bathStart(after); return true; }, end: () => bathEnd(bath?.after), panel: bathPanel, here: here3, spot(v) { if (v !== undefined) bathSpot = v; return bathSpot; }, yaw: () => playerYaw ?? heading + Math.PI, tall: () => player?.height || 1.75
});
// somebody plays at the fire: softer from further away. Returns how long the tune lasts, 0 when it is out of earshot
function fireTune(at) { const d = Math.hypot(at.x - P.x, at.z - P.z); if (d > 38 || !audio.on || bath) return 0; const k = Object.keys(SONGS), yaw = heading + yawOff, dx = at.x - P.x, dz = at.z - P.z; return playSong(audio, k[Math.floor(Math.random() * k.length)], { vol: 0.34 * Math.min(1, 6 / (3 + d)), pan: clamp((Math.cos(yaw) * dx - Math.sin(yaw) * dz) / Math.max(4, d), -0.7, 0.7) }); }

/* ---------- camp anywhere: a tent on a level spot, or a hammock between two trees (wildcamp.js) ---------- */
let kept = null, sitesFound = null;          // kept: the shelter or camp that was already standing nearby, put back when you pack up
// what you can sleep in tonight: the shelter in your pack (or both, if you carry two), on any kind of hike. With none, a sleeping bag under the sky
const bedKinds = () => { const L = [...new Set(Gear.shelters(S).map((g) => Gear.kindOf(g.v)))]; return L.length ? L : ['cowboy']; };
const senseAt = (q) => senseSite({ x: q.x, z: q.z, groundH, standing: (x, z, r) => world.standing(x, z, r), waterAt });
const chooserHead = () => `<h2>Make camp here?</h2><p>${clockText(S.hour)} · ${Math.round(tempNow)}°F${rainA > 0.2 ? ' · 🌧️ raining' : ''}</p>`;
function makeCamp() {
  if (mode !== 'hike' || !started || beastNow() || townWalk || townScene || fall || rescue || bath || S.visit?.beast) return;
  if (swimOn) return toast('Not in deep water', 'swim to the shore first', 3);
  if (trail.townHere()) return toast('Too close to the road', 'go a little way into the woods', 4);
  const bed = bedOf(S), reach = roam ? 7 : 17, big = Math.max(wideOf(bed, 'tent'), 0), L = {}; setWalking(false);
  for (const k of bedKinds()) L[k] = k === 'hammock' ? hammockSpot(world, P.x, P.z, reach + 4) : tentSpot(world, P.x, P.z, reach, k, k === 'tent' ? big : wideOf(bed, k));
  if (!L.cowboy && Object.values(L).every((q) => q.why)) { const q = tentSpot(world, P.x, P.z, reach, 'cowboy', 0); if (!q.why) L.cowboy = q; }          // it will not go up here: you can still lie down under the sky
  if (L.hammock?.why) {          // no trees here: say where the nearest good pair is
    const q = hammockSpot(world, P.x, P.z, 32); if (!q.why) { const y = roam ? roam.yaw : heading, dx = q.x - P.x, dz = q.z - P.z, f = -Math.sin(y) * dx - Math.cos(y) * dz, r = Math.cos(y) * dx - Math.sin(y) * dz; L.hammock.why = `No hammock trees here. Try ${Math.round(q.d * 3.28)} ft ${Math.abs(f) > Math.abs(r) ? (f > 0 ? 'ahead' : 'behind you') : r > 0 ? 'to your right' : 'to your left'}`; }
  }
  const all = Object.values(L); if (all.every((q) => q.why)) return toast(all[0].why, roam ? 'try a few steps further' : 'leave the trail with ◀ ▶ and look around', 6);
  sitesFound = L; mode = 'arrive'; $('bottom').style.visibility = 'hidden'; chooser(); show('arrive');
}
function chooser() {
  const bed = bedOf(S), HOW = { tent: 'Pitch your', hammock: 'Hang your', tarp: 'Set up your', bivy: 'Roll out your', cowboy: '' }, far = (q) => (q.d < 2.5 ? 'right here' : `${Math.round(q.d * 3.28)} ft away`), L = Object.entries(sitesFound).sort((a, b) => (b[0] === bed.kind) - (a[0] === bed.kind));
  $('arrive').innerHTML = `${chooserHead()}<div class="choices">${L.map(([k, q]) => { const n = k === 'cowboy' ? 'Cowboy camp under the sky' : `${HOW[k]} ${bedName(bed, k)}`; return q.why ? `<button disabled style="opacity:.5">${BEDS[k][0]} ${q.why}</button>` : `<button data-wc="${k}">${BEDS[k][0]} ${n} <small>(${far(q)}${k === 'hammock' ? '' : siteTags(senseAt(q))})</small></button>`; }).join('')}<button data-wc="style">🎨 Change style and colors</button><button data-wc="no">⬅️ Not here</button></div>${canSwap(S) ? `<p><small>Want to sleep in something else? ${S.mode === 'peaceful' ? 'Change it in your pack 🎒 any time, or trade' : 'Trade'} 🤝 with hikers at camps, shelters and on the trail.</small></p>` : ''}`;
}
$('arrive').addEventListener('click', (ev) => {
  const k = ev.target.closest('[data-wc]')?.dataset.wc; if (!k) return;
  if (k === 'restyle' && active?.wild) {          // at your own camp: it changes in front of you
    $('arrive').innerHTML = `<h2>🎨 Your ${bedName(S.bed, active.kind)}</h2><div id="bedEd"></div><div class="choices"><button data-wc="styled">✅ Done</button></div>`; bedOf(S).kind = active.kind; bedEditor($('bedEd'), S, { kinds: [active.kind], pic: false, onChange: (b) => active?.restyle?.(b) }); return;
  }
  if (k === 'styled') { save(); return active?.wild ? arrivePanel() : sitesFound ? chooser() : null; }
  if (!sitesFound) return;
  if (k === 'style') { $('arrive').innerHTML = '<h2>🎨 Your camp</h2><div id="bedEd"></div><div class="choices"><button data-wc="styled">✅ Done</button></div>'; bedEditor($('bedEd'), S, { kinds: Object.keys(sitesFound) }); return; }
  const q = sitesFound[k]; sitesFound = null; show('arrive', false); $('bottom').style.visibility = ''; mode = 'hike'; if (q && !q.why) { bedOf(S).kind = k; keepBed(S); pitchAt(q); }
});
function pitchAt(q) {
  if (mode !== 'hike') return; mode = 'arrive'; $('bottom').style.visibility = 'hidden'; $('fade').style.opacity = 1;
  setTimeout(() => {
    if (mode !== 'arrive' || active?.wild) return; kept = active; const m = q.s / D.MI, n = bedName(S.bed, q.kind), at = `near mile ${m.toFixed(1)}`;
    active = buildWild(scene, world, q, { mile: m, ele: Math.round(D.eleAt(q.s) * 3.28084), fire: true, bed: S.bed, from: { x: P.x, z: P.z } });
    const st = active.stand; S.s = clamp(q.s, 0, D.TOTAL_M); if (!roam) document.body.classList.add('roam'); roam = { x: st.x, z: st.z, yaw: st.yaw, t: 0, slope: 0, auto: false, drunk: 0 }; heading = st.yaw; yawOff = pitchOff = 0; playerYaw = null;
    D.pathPos(S.s, P); P.x = st.x; P.z = st.z; P.y = groundH(st.x, st.z); world.update(P.x, P.z, S.s, 1); world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z);
    if (S.mode !== 'peaceful') active.sense = senseAt(q); field.pitched(active); addHours(q.kind === 'cowboy' ? 0.05 : 0.2); active.lit = ATM.uNight.value > 0.3 || S.hour > 19 || S.hour < 6; trail.note(q.kind === 'cowboy' ? `Cowboy camped ${at}.` : q.kind === 'hammock' ? `Hung my ${n} between two trees ${at}.` : `Set up my ${n} in the woods ${at}.`);
    arrivePanel(); show('arrive'); $('fade').style.opacity = 0; toast(q.kind === 'cowboy' ? 'Home for the night' : `${n[0].toUpperCase()}${n.slice(1)} up`, `mile ${m.toFixed(1)}, all to yourself`, 4); save();
  }, 650);
}
function strikeCamp() {          // pack up: whatever stood here before comes back
  if (!active?.wild) return; field.struck(active); yawOff = pitchOff = 0; delete S.done[active.data.m]; active.dispose(); active = kept; kept = null; if (S.mode !== 'peaceful') addHours(0.15); world.update(P.x, P.z, S.s, 1); world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z);
  toast('All packed up', roam ? '↩ Trail leads you back' : '', 4);
}
const wildWet = () => [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9], [18, 0], [-18, 0], [0, 18], [0, -18]].some(([x, z]) => waterAt(P.x + x, P.z + z).depth > 0.05);
function wildPanel() {
  const a = active, n = nearest(P.x, P.z, 400), wet = wildWet(), fkt = S.type === 'fkt';
  $('arrive').innerHTML = `<h2>${BEDS[a.kind][0]} Your ${bedName(S.bed, a.kind)}</h2><p>Mile ${a.data.m.toFixed(1)} · ${a.data.e.toLocaleString()} ft · ${n ? Math.round(n.d * 3.28) : 0} ft off the trail</p>${S.mode === 'peaceful' ? '' : siteLines(a.sense)}${field.notice()}
    <p>⚡${Math.round(S.energy)}% · 💧${S.water.toFixed(1)} L · 🥪${S.food.toFixed(1)} lb · ${clockText(S.hour)} · ${Math.round(tempNow)}°F</p>
    <div class="choices">${fkt ? '<button data-act="fnap">😴 Power nap (90 min)</button><button data-act="fsleep">🛌 Sleep 3 hours</button>' : `<button data-act="sleep">😴 ${a.kind === 'cowboy' ? 'Lie down under the stars' : a.kind === 'hammock' ? 'Climb in for the night' : 'Crawl in for the night'}</button><button data-act="cook">🍳 Eat, cook or make coffee</button><button data-act="fire">${a.fireOk ? '🔥 Sit by your fire' : '🌄 Sit outside a while'}</button><button data-act="zero">🛋️ Take a zero day</button>`}
    <div class="pair">${wet ? '<button data-act="fill">💧 Fill water</button>' + washBtn() : ''}<button data-act="wear">👕 Clothes</button><button data-wc="restyle">🎨 Style</button>${field.rows()}</div>
    <button data-act="pass">🎒 Pack up</button></div>`;
}
const WILD_NIGHT = ['Nobody for miles. A barred owl asks who cooks for you, and nobody answers but another owl.', 'Deer step right past in the dark, one careful hoof at a time.', 'You wake once and lie there listening to nothing at all. It is wonderful.', 'Acorns drop all night. Every one of them sounds like a bear.'];

/* ---------- shelters ---------- */
// trading what you sleep in with the hikers at this shelter (swap.js)
const swapHere = () => traders(S, `${active.data.m}|${Math.floor(S.day)}|${isEvening(S.hour) ? 1 : 0}`, active.social?.count || 0);
function swapPanel(msg) {
  const L = active.social?.count ? swapHere() : [], have = Gear.shelters(S).map((g) => Gear.aShelter(g.v)).join(' and ');
  $('arrive').innerHTML = `<h2>🤝 Trade shelters</h2>${msg ? `<p class="good">${msg}</p>` : ''}<p>You carry <b>${have}</b>. A trade is one for one, no money.</p>${L.length ? '' : '<p>Nobody is here to trade with right now. Hikers come in for the night from about 4:30 pm.</p>'}
    ${L.map((q) => `<p><b>${q.who}</b> has <b>${Gear.aShelter(q.v)}</b>. “${quote(q)}”</p><div class="choices">${deals(S, q).map((d) => `<button data-act="sw:${q.i}:${d.give}">${d.label}</button>`).join('')}</div>`).join('')}<div class="choices"><button data-act="back">⬅️ Back to the shelter</button></div>`;
}
function swapGo(i, give) {
  const q = swapHere().find((x) => x.i === +i), done = q && trade(S, q, give); if (!done) return swapPanel();
  trail.note(done.note); save(); swapPanel(done.msg);
}
function arrive() {
  const sh = active.data, d = dir();
  S.s = active.s - 2 * d;
  setWalking(false); mode = 'arrive'; $('bottom').style.visibility = 'hidden';
  if (['menu', 'guide', 'statsBox', 'sheet'].some((id) => !$(id).classList.contains('hidden'))) toast(active.data.n, 'you have arrived; close this to see', 6);
  if (!S.visited.includes(sh.m)) { S.visited.push(sh.m); trail.note(`Reached ${sh.n}.`); }
  active.hung = active.tucked = active.airing = false; delete active.canQ;
  arrivePanel(); show('arrive');
}
// Partnership Shelter has a pizza menu on the wall and a phone: a place in Marion delivers to the door
const pizzaPlace = () => active?.data.n === 'Partnership Shelter' && S.type !== 'fkt';
const pizzaBtn = () => pizzaPlace() ? `<button data-act="pizza">🍕 Order a pizza${S.mode === 'peaceful' ? '' : ` ($${PRICE.pizza})`}</button>` : '';
function orderPizza() {
  const free = S.mode === 'peaceful', h = S.hour;
  const say = (m) => { arrivePanel(); toast('Pizza', m, 5); };
  if (h < 11 || h >= 21) return say('The pizza place is closed. They deliver 11 am to 9 pm.');
  if (!free) { if ((S.cash ?? 0) < PRICE.pizza) return say(`A large pizza is $${PRICE.pizza}. You do not have enough cash.`); S.cash -= PRICE.pizza; }
  addHours(0.9);
  S.energy = Math.min(100, S.energy + 35); S.bonusKcal = (S.bonusKcal || 0) + 1800; S.meals++; eat('pizza');
  if (S.dog && !S.dogOut) dog?.wagTail(4);
  const n = active.social?.count || 0;
  trail.note(`Had a pizza delivered to ${active.data.n}.`); save();
  say(`A car crunches up the gravel and a hot pizza arrives${n ? `, and ${n > 1 ? 'the whole shelter wants a slice' : 'you share a slice with a hiker'}` : ''}. ${clockText(S.hour)}.`);
}
// washing at a shelter or camp that has water
const washBtn = (src = active.wild ? 'stream' : 'shelter') => (breaks.row({ src }) ? `<button data-act="wash">${S.soil || S.dirty ? '🧺 Wash clothes!' : '🧺 Wash clothes'}</button>` : '');
function arrivePanel() {
  if (active?.wild) return wildPanel();
  const sh = active.data, d = dir();
  const nx = d > 0 ? SHELTERS.find((h) => h.m > sh.m + 0.05) : [...SHELTERS].reverse().find((h) => h.m < sh.m - 0.05);
  const e = estimates(S, trail.prog(), cfg.hpd), gap = nx && Math.abs(nx.m - sh.m);
  $('arrive').innerHTML = `<h2>${sh.n}</h2><p>Mile ${sh.m.toFixed(1)} · ${sh.e.toLocaleString()} ft · ${D.stateAt(sh.m)}${sh.off ? ' · off the A.T. on a side trail' : ''}</p>${field.notice()}
    <p>${nx ? `Next: <b>${nx.n}</b>, ${gap.toFixed(1)} miles on${e ? ` (about ${fmtHours(gap / e.mph)} of hiking)` : ''}.` : 'The last shelter on your hike.'}</p>
    <p>⚡${Math.round(S.energy)}% · 💧${S.water.toFixed(1)} L · 🥪${S.food.toFixed(1)} lb · ${clockText(S.hour)} · ${Math.round(tempNow)}°F</p>
    <div class="choices">${S.type === 'fkt' ? '<button data-act="fnap">😴 Power nap (90 min)</button><button data-act="fsleep">🛌 Sleep 3 hours</button><button data-act="eat">🥪 Eat and continue</button>' : '<button data-act="sleep">🏕️ Stay the night</button><button data-act="cook">🍳 Eat, cook or make coffee</button>'}${S.type !== 'fkt' ? '' + (wetOut() ? '<button data-act="dry">🌧️ Sit inside until it eases (30 min)</button>' : '') + '<button data-act="fire">🔥 Hang out by the fire</button><button data-act="zero">🛋️ Take a zero day</button>' : ''}${canSwap(S) ? '<button data-act="swap">🤝 Trade shelters with a hiker</button>' : ''}${pizzaBtn()}
    ${trail.moments.buttons(sh)}<div class="pair"><button data-act="book">📖 Logbook</button><button data-act="fill">💧 Fill water</button>${washBtn()}<button data-act="wear">👕 Clothes</button>${active?.privy ? '<button data-act="privy">🚽 Privy</button>' : ''}${field.rows()}</div>
    <button data-act="pass">🥾 ${S.water >= U.cap(S) - 0.05 ? 'Pass it by' : 'Walk on'}</button></div>`;
}
// the shelter's panel steps aside while you are at the privy or the creek
const panelAway = () => show('arrive', false), panelBack = () => { mode = 'arrive'; show('arrive'); arrivePanel(); };
// water at a shelter or camp: as much as you want, not always the lot (a player's wish, 2026-12-29)
function waterPanel() {
  const cap = U.cap(S), room = cap - S.water, b = U.belly(S), peace = S.mode === 'peaceful', B = (k, t) => `<button data-act="w:${k}">${t}</button>`, one = room > 1.05, thirsty = b < 0.9;
  $('arrive').innerHTML = `<h2>💧 Water at ${active.data.n}</h2><p>You are carrying <b>${S.water.toFixed(1)} of ${cap} L</b>${b > 0.05 ? `, and ${b.toFixed(1)} L in you` : ''}.</p><p><small>Camel up: drink a liter here. It is used before your bottles and weighs nothing on your back.</small></p>
    <div class="choices">${room > 0.05 ? B('fill', `💧 Fill up (+${(room * 2.2).toFixed(1)} lb)`) : ''}${one ? B('one', '💧 Take 1 liter') : ''}${!peace && thirsty ? B('camel', '🐪 Camel up') : ''}${!peace && thirsty && one ? B('camelone', '🐪 Camel up and take 1 liter') : ''}${!peace && thirsty && room > 0.05 ? B('camelfill', '🐪 Camel up and fill up') : ''}<button data-act="back">⬅️ Back</button></div>`;
}
function drinkHere(k) {
  let sick = false; if (k.startsWith('camel')) sick = U.camel(S, true); if (k.endsWith('fill')) sick = U.fill(S, 99, true) || sick; if (k.endsWith('one')) sick = U.fill(S, 1, true) || sick; addHours(0.05);
  toast(sick ? 'Stomach bug' : k === 'camel' ? 'Ahh.' : k.endsWith('one') ? 'One liter' : 'Bottles full', sick ? 'that water wanted treating; the next miles will be slow' : k.startsWith('camel') ? 'a full belly is good for the first 4 or 5 miles' : '', sick ? 6 : 3); arrivePanel(); save();
}
$('arrive').addEventListener('click', (ev) => {
  const act = ev.target.dataset.act; if (!act || !active) return;
  if (act === 'book') { trail.logbook(active.data); return; }
  if (trail.moments.act(act, active.data, arrivePanel)) return;
  if (act === 'wear') { creator(() => {}, 'Clothes'); return; }
  if (act === 'privy') { panelAway(); mode = 'event'; bathroom(panelBack); return; }
  if (act === 'wash') { washBtn(); panelAway(); breaks.wash(panelBack); return; }
  if (act === 'fill') { waterPanel(); return; }
  if (act.startsWith('w:')) { drinkHere(act.slice(2)); return; }
  if (field.act(act)) return;
  if (act === 'fnap' || act === 'fsleep') { const h = act === 'fnap' ? 1.5 : 3; S.fktStop = (S.fktStop || 0) + h; S.hour = (S.hour + h) % 24; S.energy = Math.min(100, S.energy + (act === 'fnap' ? 22 : 55)); toast(act === 'fnap' ? 'Power nap' : 'Three hours of sleep', fktLine(), 5); arrivePanel(); return; }
  if (act === 'fire') { fireChat(); return; }
  if (act === 'dry') { sitOut(); return; }
  if (act === 'swap') { swapPanel(); return; }
  if (act.startsWith('sw:')) { swapGo(...act.split(':').slice(1)); return; }
  if (act === 'cook') { kitchen(); return; }
  if (act === 'zero') { zeroAsk(); return; }
  if (act === 'z:eat' || act === 'z:rest') { zeroGo(act === 'z:eat'); return; }
  if (act === 'pizza') { orderPizza(); return; }
  if (act.startsWith('k:')) { cookItem(act.slice(2)); return; }
  if (act === 'back') { if (!active.wild) active.lit = false; arrivePanel(); return; }
  S.done[active.data.m] = 1; show('arrive', false); $('bottom').style.visibility = '';
  if (act === 'pass' && active.wild) { $('fade').style.opacity = 1; setTimeout(() => { mode = 'hike'; $('fade').style.opacity = 0; save(); }, 600); return; }
  if (act === 'pass') { active.lit = false; mode = 'hike'; setWalking(true); return; }
  $('fade').style.opacity = 1;
  setTimeout(() => {
    mode = 'camp'; camp = { type: act, t: 0, from: S.hour };
    yawOff = pitchOff = 0; active.lit = act === 'sleep';
    if (act !== 'sleep') { camp.hours = 0.4; S.meals++; }
    show('hud', false); show('camp');
    $('camp').innerHTML = act === 'sleep' ? `<h2>A night at ${active.data.n}</h2><p id="campText">${active.wild ? inBed(active.kind, active.fireOk) : `${active.wild && !active.fireOk ? 'Boots off. Not a sound but the woods.' : 'Boots off. The fire crackles.'}`}</p><div class="choices"><button id="campGo">Go to sleep</button></div>`
      : `<h2>Lunch at ${active.data.n}</h2><p id="campText">${S.food > 0 ? (!Food.noFlame(S) && !Food.soaking(S) ? 'A hot lunch off the stove, tortillas and cold spring water.' : 'Cold-soaked noodles, peanut butter and cold spring water.') : 'Your food bag is empty. Water will have to do.'}</p><div class="choices"><button id="campGo">Shoulder the pack</button></div>`;
    if (act === 'sleep') wakeRow($('campGo').parentNode, { cfg, now: S.hour, rise: sunNow.rise, clock: clockText, real: S.mode !== 'peaceful', onset: (h) => { camp.hours = h; } });
    if (act === 'sleep') beforeBed();
    $('fade').style.opacity = 0;
  }, 900);
  save();
});
// a zero: a whole day off right here (zero.js). It runs on the camp's own night, only longer, and ends in the same morning
const zeroWater = () => !active.wild || wildWet();      // every shelter here has water; a camp of your own only if it is beside some
function zeroAsk() {
  const q = zeroPlan(S, cfg, sunNow.rise), real = S.mode !== 'peaceful', wet = zeroWater(), lb = Math.min(MEALS_LB, S.food), dry = real && !wet && S.water < DRINK;
  $('arrive').innerHTML = `<h2>🛋️ A zero day at ${active.data.n}</h2><p>${q.today ? 'No miles today. Rest here all day, sleep, and head out <b>tomorrow</b>' : 'Sleep here tonight, take <b>all of tomorrow off</b>, sleep again, and head out the morning after'} at ${clockText((S.hour + q.hours) % 24 + 1e-6)}.</p>
    <p>Sore feet heal much more than in one night.${real ? wet ? ' There is water here, so you leave with full bottles.' : dry ? ` <b>There is no water here, and a day in camp takes ${DRINK} L. You have ${S.water.toFixed(1)} L: you would head out thirsty and tired, with empty bottles.</b>` : ` There is no water here: the day takes ${DRINK} L of your ${S.water.toFixed(1)} L.` : ''}</p>
    <div class="choices">${real ? `${lb >= 0.3 ? `<button data-act="z:eat">🥘 Rest and eat ${lb < MEALS_LB ? 'what is left' : 'three good meals'} (${lb.toFixed(1)} lb)</button>` : ''}<button data-act="z:rest">😴 Rest, ${lb >= 0.3 ? 'and save the food' : 'on an empty stomach'}</button>` : '<button data-act="z:rest">🛋️ Take the day off</button>'}<button data-act="back">⬅️ Not today</button></div>`;
}
function zeroGo(eats) {
  const q = zeroPlan(S, cfg, sunNow.rise), wet = zeroWater(); S.done[active.data.m] = 1; show('arrive', false); $('bottom').style.visibility = ''; $('fade').style.opacity = 1;
  setTimeout(() => {
    mode = 'camp'; camp = { type: 'sleep', t: 0, from: S.hour, hours: q.hours, sleeping: true, zero: { ...q, eats, wet, seed: Math.floor(Math.random() * 6) }, night: rollNight() }; yawOff = pitchOff = 0; active.lit = true; if (active.mine) active.mine.visible = true; show('hud', false); show('camp');
    $('camp').innerHTML = `<h2>🛋️ Zero day at ${active.data.n}</h2><p id="campText"></p><div class="choices"><button id="campGo" disabled>Zero miles today</button></div>`; $('fade').style.opacity = 0;
  }, 900);
  save();
}
$('camp').addEventListener('click', (ev) => {               // the morning after: stay another day
  if (ev.target.id !== 'campZero' || !camp || camp.type !== 'done' || camp.leaving) return;
  camp = null; mode = 'arrive'; $('bottom').style.visibility = 'hidden'; show('camp', false); show('hud'); show('arrive'); zeroAsk(); save();
});
// staying the night is not the same as going to bed: everything the shelter (or your camp) offers stays on the card until you sleep, and there is a way back
function beforeBed() {
  arrivePanel(); const all = [...$('arrive').querySelectorAll('button[data-act], button[data-wc="restyle"]')].filter((b) => !b.disabled && !['sleep', 'pass', 'eat'].includes(b.dataset.act));
  all.sort((a, b) => (b.dataset.act === 'f:store') - (a.dataset.act === 'f:store')); const out = S.food > 0.2 && all[0]?.dataset.act === 'f:store' && !active.hung && active.canQ === undefined;          // the food first: it is what people forget
  const el = document.createElement('div'); el.id = 'campPre'; el.innerHTML = `<p>${out ? '🐻 Your food is still lying about. ' : ''}Before bed:</p><div class="choices">${all.map((b) => `<button data-pre="${b.dataset.act || 'restyle'}">${b.innerHTML}</button>`).join('')}</div>`;
  const no = document.createElement('button'); no.id = 'campNo'; no.dataset.pre = 'back'; no.textContent = '⬅️ Not yet'; $('campGo').after(no); $('campGo').parentNode.after(el);
}
$('camp').addEventListener('click', (ev) => {
  const k = ev.target.closest('[data-pre]')?.dataset.pre; if (!k || !camp || camp.type !== 'sleep' || camp.sleeping || camp.leaving) return;
  camp = null; mode = 'arrive'; $('bottom').style.visibility = 'hidden'; show('camp', false); show('hud'); show('arrive'); arrivePanel(); save();
  if (k !== 'back') $('arrive').querySelector(k === 'restyle' ? '[data-wc="restyle"]' : `[data-act="${k}"]`)?.click();
});
$('camp').addEventListener('click', (ev) => {
  if (ev.target.id !== 'campGo' || !camp || camp.leaving) return;
  if (camp.type === 'sleep' && !camp.sleeping) { camp.sleeping = true; camp.t = 0; ev.target.disabled = true; $('wakeRow')?.remove(); $('campPre')?.remove(); $('campNo')?.remove(); camp.night = rollNight(); startMice(camp.night); $('campText').textContent = camp.night.sleepLine || 'Sleeping… the stars wheel over the ridge.'; return; }
  if (camp.type === 'eat') U.eat(S, 0.5, 55);
  if (camp.type === 'fire' || camp.type === 'dry') { camp.leaving = true; $('fade').style.opacity = 1; setTimeout(() => { if (active) active.lit = false; camp = null; mode = 'hike'; show('camp', false); show('hud'); $('fade').style.opacity = 0; save(); }, 600); return; }
  leaveCamp();
});
// Cooking at the shelter: you stay, eat what you like, then decide whether to sleep or walk on.
const addHours = (h) => { const n = S.hour + h; if (n >= 24) S.day += Math.floor(n / 24); S.hour = n % 24; };
const cookWet = () => Math.max(rainA, snowA * 0.6, (S.wet || 0) * 0.6) * (active && !active.wild ? 0.3 : 1);          // dry wood is easier to find at a shelter
function kitchen(msg) {
  const sh = active.data, cold = Food.noFlame(S, cookWet());
  active.lit = true;
  $('arrive').innerHTML = `<h2>Cooking at ${sh.n}</h2><p>${clockText(S.hour)} · ⚡${Math.round(S.energy)}% · 🥪 ${S.food.toFixed(1)} lb of food${Food.soaking(S) ? ' · 🧊 cold soaking' : cold ? ` · ${cold}: cold-soaked tonight` : S.mode === 'peaceful' ? ' · 🔥 stove' : ` · 🔥 fuel ${S.gear.stove.v === 'wood' ? 'from the woods' : Math.ceil(S.fuel) + '%'}`}</p>${msg ? `<p>${msg}</p>` : ''}
    <div class="choices">${Food.soakRow(S).map((q) => `<button data-act="k:${q.k}">${q.label}</button>`).join('')}${Food.table(S, S.hour).map((q) => `<button data-act="k:${q.k}"${q.off ? ' disabled' : ''}>${q.label}</button>`).join('')}${S.dog && !S.dogOut ? `<button data-act="k:feeddog">${petWords(S.dog.kind).icon} Feed ${DOGS[S.dog.kind].name}</button><button data-act="k:petdog">🐾 Pet ${DOGS[S.dog.kind].name}</button>` : ''}<button data-act="back">⬅️ Back to ${active.wild ? 'camp' : 'the shelter'}</button></div>`;
}
const dogFed = (lb) => { S.dogHunger = Math.max(0, (S.dogHunger || 0) - lb * 1.6); S.dogAsk = S.dogHunger + 0.7; };
function cookItem(k, cooked = null) {
  if (k === 'feeddog' || k === 'petdog') {
    const W = petWords(S.dog.kind), nm = W.name, lb = W.cat ? 0.15 : 0.4;
    if (k === 'feeddog') { if (S.food < lb && S.mode !== 'peaceful') return kitchen(`Not enough food left to feed ${nm}.`); if (S.mode !== 'peaceful') S.food -= lb; dogFed(lb); dog?.wagTail(4); addHours(0.1); return kitchen(W.cat ? `${nm} eats ${W.their} dinner, then sits and washes ${W.their} face.` : `${nm} wolfs down ${W.their} dinner and licks the bowl clean.`); }
    dog?.wagTail(5); return kitchen(W.cat ? `${nm} climbs into your lap and purrs. Best part of the day.` : `${nm} leans against your leg. Best part of the day.`);
  }
  if (k === 'soak') { kitchen(Food.flipSoak(S)); return save(); }
  // something hot: light the stove yourself, once per meal time (or skip it)
  const hotK = Food.foodOf(k)?.fuel && !Food.soaking(S) && !Food.noFlame(S, cookWet()), slot = Math.floor(S.day) * 4 + Math.floor(S.hour / 6), sv = S.gear.stove?.v;
  if (hotK && sv !== 'wood' && !cooked && S.stoveAt !== slot && cfg.view === 'third' && !beastNow() && !spiritNow()) { S.stoveAt = slot; return void stoveGame(stage(), { kind: sv, wind: Math.min(1, ATM.uWind?.value || 0), cold: tempNow < 30, onDone: (g) => { mode = 'arrive'; show('arrive'); cookItem(k, g); } }).catch((e) => { console.warn('stove', e); if (bath) bathEnd(bath.after); }); }
  const m = Food.eatFood(S, k, { wet: cookWet(), temp: tempNow }); if (!m) return kitchen('Not enough food left in your bag for that.');
  if (cooked && !cooked.skip) { if (cooked.over && S.mode !== 'peaceful') S.water = Math.max(0, S.water - 0.2); S.energy = Math.max(0, Math.min(100, S.energy + (cooked.q === 1 ? 5 : (cooked.q - 1) * 8))); if (cooked.singed) { S.singed = (S.singed || 0) + 1; if (S.singed === 1) trail.note('Lit the stove. Lost some eyebrow.'); } }
  eat(m.gut); if (m.meal) S.meals++;
  S.coffees = (S.coffees || 0) + (k === 'coffee' ? 1 : 0);
  addHours(m.hrs); toast(Food.foodOf(k).n.replace(/^\S+\s/, ''), clockText(S.hour), 2.5); save();
  kitchen(m.say);
}
// sitting out the rain on the edge of the shelter floor, half an hour at a time (a player's wish, AT-24)
const wetOut = () => Math.max(rainNow(), snowNow()) > 0.12, LEANTO = new Set(['lean', 'smokies', 'shenandoah', 'newengland', 'ski']);
function drySeat() { if (!LEANTO.has(active.style) || !active.dims) return null; const G = active.G, c = Math.cos(G.rotation.y), s = Math.sin(G.rotation.y), lx = active.dims.W2 * 0.22, lz = active.dims.Dp / 2 + 0.12; return { x: G.position.x + lx * c + lz * s, z: G.position.z - lx * s + lz * c, y: G.position.y + 0.55 - (player?.height || 1.75) * 0.245, yaw: G.rotation.y }; }
const DRIP = ['Rain drums on the roof. You are dry, and you have nowhere to be.', 'Water runs off the eaves in a long, uneven curtain.', 'You wring out your socks and hang them on a nail. It is mostly for show.', 'You read what forty other hikers wrote in the logbook about the rain.', 'A mouse looks at you, looks at the weather, and goes back in.', 'You eat one gummy bear at a time to make it last.'];
function sitOut() {
  show('arrive', false); $('bottom').style.visibility = ''; mode = 'camp'; camp = { type: 'dry', t: 0, from: S.hour, seat: drySeat(), n: 0 }; yawOff = pitchOff = 0; show('hud', false); show('camp'); drier();
}
function drier() {
  camp.n++; addHours(0.5); S.wet = (S.wet || 0) * 0.55; U.rest(S, 3); S.energy = Math.min(100, S.energy + 3); const over = !wetOut();
  $('camp').innerHTML = `<h2>${over ? '🌤️ It has eased off' : '🌧️ Out of the rain'}</h2><p id="campText">${over ? 'The drumming thins to a drip, and then you can hear birds again.' : DRIP[(camp.n + S.day) % DRIP.length]} (${clockText(S.hour)})</p><div class="choices">${over ? '' : '<button id="campDry">🌧️ Wait another half hour</button>'}<button id="campBack">🏕️ Back to the shelter</button><button id="campGo">🥾 Hit the trail</button></div>`; save();
}
$('camp').addEventListener('click', (ev) => { if (ev.target.id === 'campDry' && camp?.type === 'dry' && !camp.leaving) drier(); });
function fireChat() {
  S.done[active.data.m] = 1; show('arrive', false); $('bottom').style.visibility = '';
  mode = 'camp'; camp = { type: 'fire', t: 0, from: S.hour, hours: 1 }; yawOff = pitchOff = 0; active.lit = true; show('hud', false); show('camp');
  const line = () => CHAT[Math.floor(Math.random() * CHAT.length)];
  const talkHtml = () => (n > 1 ? fireTalk() : [[ 'A hiker', CHAT[Math.floor(Math.random() * CHAT.length)].replace(/[“”]/g, '')]]).map(([w, l]) => `<p class="fireLine"><b>${w}:</b> “${l}”</p>`).join('');
  const n = active.social?.count || 0;
  $('camp').innerHTML = `<h2>By the fire at ${active.data.n}</h2><p id="campText">${n ? `${n} hiker${n > 1 ? 's' : ''} sit around the fire.` : 'Nobody else is here. Just the fire and the trees.'}</p><div id="fireTalk">${n ? talkHtml() : ''}</div><div class="choices"><button id="campMore">Stay a while longer (1 hr)</button><button id="campBack">🏕️ Back to ${active.wild ? 'camp' : 'the shelter'} (to sleep, eat or restock)</button><button id="campGo">Head back to the trail</button></div>`;
  $('camp').dataset.chat = '1';
  S.meals += 0; save();
}
$('camp').addEventListener('click', (ev) => { if (ev.target.id === 'campWear') creator(() => {}, 'Clothes'); });
// the privy before you set off, after breakfast too (report AT-28)
$('camp').addEventListener('click', (ev) => { if (ev.target.id !== 'campPrivy' || !camp || camp.leaving || camp.type !== 'done') return; show('camp', false); mode = 'event'; bathroom(() => { mode = 'camp'; show('camp'); }); });
$('camp').addEventListener('click', (ev) => {
  const mk = ev.target.dataset?.mk; if (!mk || !camp || camp.type !== 'done') return;
  const m = Food.eatFood(S, mk, { wet: cookWet(), temp: tempNow }); if (!m) { toast('Not enough food', 'for that', 2.5); return; }
  eat(m.gut); if (mk === 'coffee') S.coffees = (S.coffees || 0) + 1; else if (m.meal) S.meals++;
  addHours(m.hrs); ev.target.disabled = true; ev.target.textContent = '✅ ' + Food.foodOf(mk).n.replace(/^\S+\s/, '');
  $('campText').textContent = m.say + ` (${clockText(S.hour)})`; save();
});
$('camp').addEventListener('click', (ev) => {
  if (ev.target.id !== 'campBack' || !camp || !['fire', 'dry'].includes(camp.type) || camp.leaving) return;
  camp = null; mode = 'arrive'; $('bottom').style.visibility = 'hidden'; show('camp', false); show('hud'); show('arrive'); arrivePanel(); save();
});
$('camp').addEventListener('click', (ev) => {
  if (ev.target.id !== 'campMore' || !camp || camp.type !== 'fire') return;
  S.hour = (S.hour + 1) % 24; if (S.hour < 1) S.day++;
  U.rest(S, 6); S.energy = Math.min(100, S.energy + 4);
  const n = active?.social?.count || 0;
  $('campText').textContent = (n ? 'The conversation drifts…' : 'The fire pops. Stars start to show.') + ` (${clockText(S.hour)})`; if (n) $('fireTalk').innerHTML = (n > 1 ? fireTalk() : [['A hiker', CHAT[Math.floor(Math.random() * CHAT.length)].replace(/[“”]/g, '')]]).map(([w, l]) => `<p class="fireLine"><b>${w}:</b> “${l}”</p>`).join('');
  camp.from = S.hour;
});

/* ---------- night visitors at the shelter: mice mostly, now and then something bigger ---------- */
const NIGHT_FLAVOR = [
  'A barred owl asks who cooks for you, three times, then goes quiet.', 'A whippoorwill starts up at midnight and does not stop until two.', 'Something big walks past the shelter in the dark. Leaves crunch. You hold your breath. It moves on.',
  'Coyotes yip somewhere down the valley, close and then far.', 'A flying squirrel glides from the roof beam to a tree. You only see a shadow.', 'Spring peepers sing all night. It sounds like sleigh bells.'
];
function rollNight() {
  if (active?.wild) return { mice: 0, bag: false, bagCall: false, pole: false, calm: S.mode === 'peaceful', extra: S.mode !== 'peaceful' && !active.hung && !(Gear.has(S, 'bear') && S.gear.bear.v === 'can') && Math.random() < 0.08 ? 'raccoon' : null, flavor: rainA > 0.2 ? 'Wind and water worked at the woods all night.' : WILD_NIGHT[Math.floor(Math.random() * WILD_NIGHT.length)], sleepLine: { hammock: 'Sleeping… the hammock sways a little, and the trees go on up into the dark.', cowboy: 'Sleeping… nothing over you but the sky.' }[active.kind] || null };
  const calm = S.mode === 'peaceful', safe = Gear.has(S, 'bear') && S.gear.bear.v === 'can', hung = !!active?.hung, n = { mice: 0, bag: false, bagCall: false, pole: false, extra: null, calm, flavor: NIGHT_FLAVOR[Math.floor(Math.random() * NIGHT_FLAVOR.length)] };
  const busy = Math.min(0.7, 0.28 + (active?.social?.count || 0) * 0.06);          // a busy shelter means crumbs, and crumbs mean mice
  if (!safe && Math.random() < (hung ? 0.12 : busy)) {
    n.mice = 1 + Math.floor(Math.random() * 3);
    const r = Math.random();
    if (r < 0.4) n.bag = true; else if (r < 0.7) n.bagCall = true; else if (r < 0.85) n.pole = true;
    n.sleepLine = 'Sleeping… something small scrabbles across the shelter floor in the dark.';
  } else if (!calm && !safe && Math.random() < 0.06) n.extra = Math.random() < 0.5 ? 'raccoon' : 'skunk';
  return n;
}
function nightResult(n) {
  let t = '';
  if (n.mice) {
    S.mice = (S.mice || 0) + 1;
    if (n.bag && !n.calm && S.food > 0) { const lost = Math.min(S.food, Math.max(0.2, S.food * (0.1 + Math.random() * 0.15))); S.food -= lost; t += ` Mice chewed a hole in your food bag and ate through ${lost.toFixed(1)} lb of food.`; trail.note('Mice got into my food bag at ' + active.data.n + '.'); }
    else if (n.bagCall && !n.calm) { S.energy = Math.max(30, S.energy - 12); t += ' A mouse crawled into your sleeping bag around 2 a.m. and you did not sleep much after that.'; trail.note('A mouse got into my sleeping bag at ' + active.data.n + '.'); }
    else if (n.pole && !n.calm) { t += ' A mouse chewed the salty grips on your trekking poles. They are a little wetter and a lot gnawed.'; trail.note('Mice chewed my trekking pole grips.'); }
    else t += ' A mouse ran across the shelter all night. It found nothing, and you slept anyway.';
    if (!n.calm) t += active?.hung ? '' : ' (Hanging your food on the mouse line would have helped.)';
  } else if (n.extra === 'raccoon' && S.food > 0) { const lost = S.food * 0.15; S.food -= lost; t += ` A raccoon unzipped a pocket on your pack and made off with ${lost.toFixed(1)} lb of food.`; }
  else if (n.extra === 'skunk') t += ' A skunk wandered through camp at 3 a.m. Nobody moved. Nobody breathed.';
  else t += ' ' + n.flavor;
  return t;
}
// little mice that scurry on the shelter floor while you sleep
let miceG = null;
function startMice(n) {
  stopMice(); if (!n.mice || !active?.fire) return;
  const w = active.fire.getWorldPosition(new THREE.Vector3()); miceG = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a7863, roughness: 0.9 });
  for (let i = 0; i < n.mice + 1; i++) {
    const m = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat); body.scale.set(1, 0.8, 1.8); m.add(body);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 4), new THREE.MeshStandardMaterial({ color: 0xc9a79b })); tail.rotation.x = Math.PI / 2; tail.position.z = -0.1; m.add(tail);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), mat); ear.position.set(0.03, 0.04, 0.05); m.add(ear); const e2 = ear.clone(); e2.position.x = -0.03; m.add(e2);
    m.userData = { a: Math.random() * 6.28, r: 1.2 + Math.random() * 2.2, v: 0.5 + Math.random() * 0.9, ph: Math.random() * 9, cx: w.x, cz: w.z };
    miceG.add(m);
  }
  scene.add(miceG);
}
function stopMice() { if (miceG) { scene.remove(miceG); miceG = null; } }
function miceTick(dt) {
  if (!miceG) return;
  for (const m of miceG.children) {
    const u = m.userData; u.ph += dt; u.a += (Math.sin(u.ph * 1.3) * 1.6) * dt; const sp = Math.max(0, Math.sin(u.ph * 0.9) + 0.35) * u.v;     // dash, freeze, dash
    const nx = m.position.x + Math.sin(u.a) * sp * dt, nz = m.position.z + Math.cos(u.a) * sp * dt;
    if (!u.init || Math.hypot(nx - u.cx, nz - u.cz) > u.r) { u.init = 1; m.position.x = u.cx + Math.sin(u.a + 2) * u.r * 0.5; m.position.z = u.cz + Math.cos(u.a + 2) * u.r * 0.5; }
    else { m.position.x = nx; m.position.z = nz; }
    m.position.y = groundH(m.position.x, m.position.z) + 0.04; m.rotation.y = u.a;
  }
}
function morning() {
  camp.sleeping = false; camp.type = 'done'; S.nights++;
  settleBody(); let off = ''; if (camp.zero) {
    const z = camp.zero, sick = z.wet && U.fill(S, 99, true), ate = restDay(S, { eat: z.eats, wet: z.wet }); z.thirsty = S.mode !== 'peaceful' && !z.wet && S.water <= 0; if (sick) S.sick = Math.max(S.sick, 10); S.nights += z.nights - 1; settleBody(); trail.note(`Took a zero at ${active.data.n}. No miles, no regrets.`);
    off = `A whole day off. ${S.blisters < 5 ? 'Your feet feel new' : 'Your feet are much better'}, your gear is dry and your legs are fresh${ate > 0.05 ? `, and you ate ${ate.toFixed(1)} lb of good food` : ''}.${sick ? ' That water wanted treating, though: your stomach is not happy.' : ''}${z.thirsty ? ' But the bottles are empty and your mouth is dry: find water first.' : ''} `;
  }
  const fed = S.mode === 'peaceful' || U.hunger(S) < 1.5;          // nothing is eaten in your sleep: supper and breakfast are yours to choose
  if (S.bw && Math.abs(S.bw - S.bwShown) >= 8 && S.look) { S.look.size = Math.max(0.02, Math.min(1, (S.look.size ?? 0.5) + (S.bw - S.bwShown) / 160)); S.bwShown = S.bw; ensurePlayer(); } const rested = S.mode === 'peaceful' ? 1 : Math.min(1, restOf(camp.hours) + (Gear.has(S, 'comfort') ? 0.15 : 0)); S.energy = lerp(S.energy, fed ? 100 : 70, rested); U.rest(S, 20 * rested); if (camp.zero?.thirsty) S.energy = Math.min(S.energy, 60);
  const siteN = siteNight(active.sense, { wind: WXN.wind || 0, rain: rainA }); if (siteN.energy) S.energy = Math.max(10, S.energy + siteN.energy); if (siteN.torn) { S.tentWet = Math.max(S.tentWet || 0, 0.5); trail.note('A dead limb fell on my tent in the night. Look up before you pitch.'); }
  const rough = S.mode === 'peaceful' ? '' : U.night(S, lowTonight()) + siteN.text;
  const roof = active.wild ? bedNight(S, S.bed, active.kind, { rain: rainA > 0.2, lowF: J.temperature(trail.date(), D.latAt(S.s), D.eleAt(S.s), 4, 0) + airNow() }) : '';
  let text = fed ? wakeSay(S.hour, sunNow.rise) || 'Morning. Mist in the hollows and birds in the canopy.' : S.food >= 0.5 ? 'You slept hungry, and woke up tired. Breakfast would help.' : 'You slept hungry. Find a town soon.';
  const raid = field.raid(active); if (raid) { text = raid; S.raids = (S.raids || 0) + 1; } else trail.note(`Slept at ${active.data.n}.`);
  if (camp.night) text += nightResult(camp.night);
  stopMice();
  if (rough) text += ' ' + rough;
  if (roof) text += ' ' + roof;
  text += field.morning();
  text = off + text + trail.moments.morning();
  $('campText').textContent = text; const b = $('campGo'); b.disabled = false; b.textContent = 'Hit the trail'; save();
  const row = document.createElement('div'); row.className = 'choices'; row.id = 'campMorning';
  row.innerHTML = `${Food.table(S, 8).filter((q) => !q.off).sort((a, b) => (b.k === 'coffee') - (a.k === 'coffee')).slice(0, 4).map((q) => `<button data-mk="${q.k}">${q.label}</button>`).join('')}${active?.privy ? '<button id="campPrivy">🚽 Use the privy</button>' : active?.wild ? `<button id="campPrivy">🧻 ${S.poo >= 55 || S.pee >= 70 ? 'Bathroom (you need to go)' : 'Bathroom'}</button>` : ''}<button id="campWear">👕 Change clothes</button>${S.type === 'fkt' ? '' : `<button id="campZero">🛋️ ${camp.zero ? 'Another zero day' : 'Take a zero day'}</button>`}`;
  b.parentNode.insertBefore(row, b);
}
function leaveCamp() {
  camp.leaving = true; $('campGo').disabled = true;
  $('fade').style.opacity = 1;
  setTimeout(() => {
    if (camp.type === 'eat') S.hour = (camp.from + camp.hours) % 24;
    if (active) active.lit = false;
    camp = null; mode = 'hike'; show('camp', false); show('hud'); $('fade').style.opacity = 0; save();
  }, 700);
}
function finish() {
  if (mode === 'finish') return;
  if (S.visit) { setWalking(false); toast(dir() > 0 ? 'Katahdin, the end of the trail' : 'Springer Mountain, the end of the trail', 'you are only looking around; your own hike still has this ahead', 6); return; }
  setWalking(false); mode = 'finish';
  if (!((S.tpMi || 0) > 5)) track('finish', { days: trail.day(), mode: S.mode, type: S.type || 'hiker', route: S.route }); boardPost(true);
  const where = dir() > 0 ? 'Katahdin' : 'Springer Mountain';
  trail.note(`${S.name || 'I'} reached ${where}. 2,197.9 miles.`);  if (S.hiked / D.MI > 1978) markDone('at', S.name || 'A hiker');
  const fktBlock = S.type === 'fkt' ? (() => { const h = fktHours(), d = h / 24; return `<p><b>FKT time: ${fmtDH(h)}</b>${S.mode === 'peaceful' ? ' (peaceful mode)' : ''}</p><p>${d < REC_SUP ? 'That beats the supported record of 40d 18h 5m (Tara Dower, 2024).' : d < REC_UNS ? 'The supported record is 40d 18h 5m (Tara Dower, 2024). You beat the unsupported record of 54d 7h 48m (Heather Anderson, 2015).' : 'The records are 40d 18h 5m supported and 54d 7h 48m unsupported.'}</p>`; })() : '';
  $('statsBox').innerHTML = `<h2>🏔️ ${where}. You made it, ${S.name || 'hiker'}.</h2><p>2,197.9 miles, day ${trail.day()} on the trail.</p>${trail.moments.finale(where).map((l) => `<p>${esc(l)}</p>`).join('')}${(S.tpMi || 0) > 0.5 ? `<p>You walked ${(S.hiked / D.MI).toFixed(0)} miles of it and jumped to the rest. A Peaceful Walk goes where you like.</p>` : ''}${(S.yellow || 0) > 0.5 ? `<p>Well… ${(S.hiked / D.MI).toFixed(0)} of them on foot. ${S.yellow.toFixed(0)} miles went by ${S.aqua > 0.5 ? 'car and canoe' : 'car'}. The purists at the summit sign politely say nothing. Hike your own hike.</p>` : ''}<img id="finCard" alt="Your finish card" style="min-height:120px"><div class="choices"><button data-card="share">📤 Share my finish card</button><button data-card="save">⬇️ Save the image</button><button data-board>🏆 See the leaderboard</button></div>` + fktBlock + statsHTML(S, mile(), cfg.hpd, SHELTERS.length, trail.prog()) + '<div class="choices"><a class="coffee" href="https://buymeacoffee.com/Tonyispht" target="_blank" rel="noopener">☕ Buy me a coffee</a><button data-close>Take in the view</button></div>';
  show('statsBox');
  finishCard(where).then((c) => { finCardCanvas = c; const im = $('finCard'); if (im) im.src = c.toDataURL('image/jpeg', 0.88); }).catch((e) => { const im = $('finCard'); if (im) im.remove(); document.querySelectorAll('[data-card]').forEach((b) => b.remove()); console.warn('finish card', e); });
}
/* ---------- finish card: a picture of the summit plus the numbers, to share ---------- */
let finCardCanvas = null;
let sect = { atEnd: () => false, left: () => null };      // section hikes (sectionrun.js), made in boot() once the trail is there
const makeSect = () => makeSections({ S: () => S, MI: D.MI, total: D.META.total, $, show, toast, trail, jump, settle, save, hud, post: () => boardPost(true), walk: setWalking, clock: fktHours, fmt: fmtDH, close: closeAll, whole: () => markDone('at', S.name || 'A hiker'), trailName: 'Appalachian Trail',
  card: () => finishCard('').then((c) => (finCardCanvas = c)) });
const GAME_URL = 'https://tonyispht.github.io/AppalachianTrail/';
function loadImg(src) { return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
async function finishCard(where) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1d3325'); bg.addColorStop(1, '#0b130e'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const HERO = 700;
  try {                                                     // the view from the summit, as the game draws it right now
    post.render(scene, camera, farScene, farCam, nightNow);
    const src = renderer.domElement, k = Math.max(W / src.width, HERO / src.height), dw = src.width * k, dh = src.height * k;
    g.save(); g.beginPath(); g.rect(0, 0, W, HERO); g.clip(); g.drawImage(src, (W - dw) / 2, (HERO - dh) / 2, dw, dh); g.restore();
  } catch {}
  const sh = g.createLinearGradient(0, HERO - 340, 0, HERO); sh.addColorStop(0, 'rgba(8,14,10,0)'); sh.addColorStop(1, 'rgba(8,14,10,.92)'); g.fillStyle = sh; g.fillRect(0, HERO - 340, W, 340);
  g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 18;
  const name = S.name || 'A hiker', route = S.route === 'sobo' ? 'Southbound' : S.route === 'flip' ? 'Flip-flop' : 'Northbound';
  g.fillStyle = '#f4efdc'; g.font = '700 70px Georgia, serif'; const sc = secOf(S), T = sc && sect.tally(); g.fillText(sc ? sc.n : 'I hiked the Appalachian Trail', W / 2, HERO - 120, W - 80);
  g.fillStyle = '#e0a560'; g.font = '600 38px Georgia, serif'; g.fillText(sc ? `${name} · ${route} section hike · Appalachian Trail` : `${name} · ${route} · finished at ${where}`, W / 2, HERO - 56, W - 80);
  drawQR(g, W - 270, 24, 246, GAME_URL); g.fillStyle = '#fff'; g.font = '600 26px Georgia, serif'; g.fillText('Scan to play', W - 147, 304); g.shadowBlur = 0;
  const fkt = S.type === 'fkt', miles = sc ? T.miles : S.hiked / D.MI;
  const pet = S.dog ? petWords(S.dog.kind) : null;
  const cells = sc ? [
    [fkt ? fmtDH(T.fkt) : String(T.days), fkt ? 'time' : T.days === 1 ? 'day' : 'days'], pair(miles.toFixed(1), 'miles walked'), pair(Math.round(T.up * 3.28084).toLocaleString(), 'feet climbed'),
    [String(T.nights), 'nights out'], [String(T.shelters), 'shelters reached'], [fmtHours(T.walkSec / 3600).replace(' min', 'm').replace(' h ', 'h '), 'time walking']
  ] : [
    [fkt ? fmtDH(fktHours()) : String(trail.day()), fkt ? 'FKT time' : 'days on trail'],
    pair(miles.toFixed(0), 'miles walked'),
    pair(Math.round(S.up * 3.28084).toLocaleString(), 'feet climbed'),
    [String(S.nights), 'nights out'],
    [`${S.visited.length}`, 'shelters reached'],
    [fmtHours(S.walkSec / 3600).replace(' min', 'm').replace(' h ', 'h '), 'time walking']
  ];
  const cw = (W - 120) / 3, y0 = HERO + 40;
  cells.forEach(([v, l], i) => {
    const x = 60 + (i % 3) * cw, y = y0 + Math.floor(i / 3) * 128;
    g.fillStyle = 'rgba(240,232,200,.07)'; rr(x + 8, y, cw - 16, 112, 18); g.fill();
    g.fillStyle = '#f4efdc'; g.font = '700 50px Georgia, serif'; g.fillText(v, x + cw / 2, y + 62);
    g.fillStyle = 'rgba(240,232,200,.65)'; g.font = '24px Georgia, serif'; g.fillText(l, x + cw / 2, y + 96);
  });
  // up to three of your own journal photos, or a line about the trail when there are none
  let pics = [];
  try {
    const store = JSON.parse(localStorage.getItem('at-hike-photos' + KEYX) || (PREVIEW && localStorage.getItem('at-hike-photos')) || 'null') || {}, have = S.journal.filter((e) => e.photo && store[e.photo]);
    const pick = have.length <= 3 ? have : [have[0], have[Math.floor(have.length / 2)], have[have.length - 1]];
    pics = (await Promise.all(pick.map((e) => loadImg(store[e.photo])))).filter(Boolean);
  } catch {}
  const py = y0 + 2 * 128 + 24, ph = 230;
  if (pics.length) {
    const pw = (W - 120 - (pics.length - 1) * 16) / pics.length;
    pics.forEach((im, i) => {
      const x = 60 + i * (pw + 16), k = Math.max(pw / im.width, ph / im.height);
      g.save(); rr(x, py, pw, ph, 16); g.clip(); g.drawImage(im, x + (pw - im.width * k) / 2, py + (ph - im.height * k) / 2, im.width * k, im.height * k); g.restore();
    });
  } else {
    g.fillStyle = 'rgba(240,232,200,.8)'; g.font = 'italic 34px Georgia, serif';
    g.fillText(sc ? `${S.route === 'sobo' ? sc.t : sc.f} to ${S.route === 'sobo' ? sc.f : sc.t}` : 'Springer Mountain to Katahdin', W / 2, py + 90, W - 80); g.fillText(say(sc ? `mile ${sc.a.toFixed(1)} to mile ${sc.b.toFixed(1)}` : '2,197.9 miles on foot'), W / 2, py + 140);
  }
  g.fillStyle = 'rgba(240,232,200,.8)'; g.font = '27px Georgia, serif';
  g.fillText(say(`${S.mode === 'peaceful' ? 'Peaceful Walk' : 'Real Hike'}${pet ? ` · with ${DOGS[S.dog.kind].name}` : ''}${(S.yellow || 0) > 0.5 ? ` · ${S.yellow.toFixed(0)} mi yellow-blazed` : ''}${(S.tpMi || 0) > 0.5 ? ` · ${(S.hiked / D.MI).toFixed(0)} mi on foot` : ''}`), W / 2, H - 76);
  g.fillStyle = '#8fcf8a'; g.font = '600 30px Georgia, serif'; g.fillText('Play it free: ' + GAME_URL.replace('https://', ''), W / 2, H - 32);
  return c;
}
async function shareCard(how) {
  if (!finCardCanvas) return;
  const blob = await new Promise((r) => finCardCanvas.toBlob(r, 'image/png')); if (!blob) return;
  const fname = `${(S.name || 'Hiker').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'Hiker'} AT finish.png`, file = new File([blob], fname, { type: 'image/png' });
  if (how === 'share' && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: secOf(S) ? `Section hike: ${S.sec.n}` : 'I hiked the Appalachian Trail', text: `${secOf(S) ? `I finished a section hike on the Appalachian Trail: ${S.sec.n}.` : `I walked the whole Appalachian Trail in this game.`} Play it free: ${GAME_URL}`, url: GAME_URL }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  if (how === 'share') toast('Saved to your downloads', 'this device cannot open the share sheet, so post the image yourself', 5);
}
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-card]'); if (b) shareCard(b.dataset.card); });

/* ---------- leaderboard + stats card ---------- */
// For the owner's dashboard: the player's own hike, also while they are visiting somebody, scouting, flying as a bird or at a festival.
let homeAt = '', homeIs = null;
const homeHike = () => { const b = S.visit?.back || S.fest?.back; if (!b || b === '{}') return S; if (b !== homeAt) { homeAt = b; try { homeIs = JSON.parse(b); } catch { homeIs = null; } } return homeIs?.s >= 0 ? homeIs : S; };
// Milestones: once a minute (with the ping) the hike is compared with what was already reported (S.mk). The first time only takes note.
function marks(h) {
  if (h !== S || !S.cid && !S.name) return; const st = MARK_STATES ? String(D.stateAt(mile())) : '', now = { hun: Math.floor(S.hiked / D.MI / 100), sec: Object.keys(S.secs || {}).length, noro: S.noroN || 0, bear: S.raids || 0, selfie: S.selfies ? 1 : 0, uke: S.tunes ? 1 : 0, dixie: S.dixie?.n ? 1 : 0, zero: S.zeroDays ? 1 : 0 };
  if (!S.mk) { S.mk = { ...now, st: st ? [st] : [] }; return; } const say = (what, to) => track('milestone', { what, ...(to ? { to } : {}) });
  for (const k in now) { if (now[k] > (S.mk[k] || 0)) say(k, k === 'hun' ? now.hun * 100 + ' miles' : ''); S.mk[k] = now[k]; } if (st && !(S.mk.st ||= []).includes(st)) { S.mk.st.push(st); if (st.length === 2) say('state', st); }
}
const MARK_STATES = true;
const tracked = () => {
  const mi = D.MI, f1 = (v) => Math.round((v || 0) * 10) / 10;
  return { hiked: f1(S.hiked / mi), up: Math.round((S.up || 0) * 3.28084), down: Math.round((S.down || 0) * 3.28084), nights: S.nights || 0, meals: S.meals || 0, shelters: S.visited.length, falls: S.falls || 0, hospital: S.collapses || 0, drinks: Math.round(S.drinks || 0), noRush: S.noRush || 0, privies: S.privies || 0, catholes: S.catholes || 0, offMi: f1((S.offMi || 0) / mi), yellow: f1(S.yellow), aqua: f1(S.aqua), walkH: f1(S.walkSec / 3600),
    pos: f1(S.s / mi), sec: secOf(S) ? 1 : 0, selfies: S.selfies || 0, tunes: S.tunes || 0, noro: S.noroN || 0, zero: S.zeroDays || 0, raids: S.raids || 0, hangs: S.hangs || 0, ...weightStats(S) };
};
function boardSnapshot() {
  if (!started || (TEST && !window.__boardTest) || TRAILER || !S.name || S.hiked < 30 || S.fest || S.visit) return null;     // (a visit to Trail Days is not progress)
  if (!S.cid) { S.cid = crypto.randomUUID ? crypto.randomUUID() : 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36); save(); }
  const days = trail.day(), fkt = S.type === 'fkt', foot = S.hiked / D.MI, at = S.sec ? Math.min(foot, coveredMiles(S) + (S.sec.done ? 0 : trail.prog())) : trail.prog(), onFoot = foot >= at - 0.5 ? at : foot;      // only miles walked count: rides and old jumps do not
  return { cid: S.cid, name: S.name, mile: Math.round(onFoot * 10) / 10, days, hrs: Math.round((fkt ? fktHours() : days * 24) * 10) / 10, mode: S.mode, route: S.route, type: S.type || 'hiker', finished: !S.sec && (mode === 'finish' || at >= D.META.total - 0.3) && onFoot >= 2190, stats: tracked() };
}
const boardCtx = { box: null, show, total: D.META.total, me: () => S.cid || '', onCard: () => openStatsCard() };
function openLeaderboard() { closeAll(); boardCtx.box = $('boardBox'); openBoard(boardCtx); }
let statCardCanvas = null;
// the same for somebody who walks as their spirit animal. sign: stand beside it; near: at the end of an outstretched paw
function spiritShot(w, h, sign = null, near = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const G = self.group, U = post.mat.uniforms, was = [camera.position.clone(), camera.quaternion.clone(), camera.aspect, camera.fov, G.visible, U.expo.value, U.shaft.value, U.dof.value, SEE.uSee.value, G.position.clone(), G.rotation.clone(), U.mb.value.w, self.fly]; U.mb.value.w = 0;
  try {
    let { x, z } = G.position, f = G.rotation.y; if (sign) { f = sign.yaw; x = sign.x + Math.sin(f) * 0.7 - Math.cos(f) * 0.9; z = sign.z + Math.cos(f) * 0.7 + Math.sin(f) * 0.9; } self.lift = 0; for (let i = 0; i < 4; i++) spiritBody(self, 0.03, { x, z, yaw: f, speed: 0, ground: drawnH, pose: 'stand', camD: 2, look: near ? 0.25 : 0.3 });
    const H = self.h, y = drawnH(x, z), a = f + (sign ? 0.1 : near ? 0.35 : 0.5), d = sign ? 2.6 : near ? Math.max(0.5, H * 1.4 + self.k.far * 0.6) : Math.max(0.62, H * 3 + self.k.far * 0.4), cx = x + Math.sin(a) * d, cz = z + Math.cos(a) * d; G.visible = true; if (player) player.group.visible = false; G.updateMatrixWorld(true);
    camera.position.set(cx, Math.max(y + H * 0.7 + 0.08, groundH(cx, cz) + 0.14), cz); camera.lookAt(sign ? sign.x : x, y + (sign ? 0.75 : H * (near || w / h > 2 ? 0.52 : 0.28)), sign ? sign.z : z); camera.aspect = farCam.aspect = w / h; camera.fov = farCam.fov = near ? 46 : w / h > 2 ? 30 : 40; if (nightNow > 0.5) U.expo.value *= 3.4; U.shaft.value = U.dof.value = 0; SEE.uSee.value = 3.4; SEE.uSeeP.value.set(x, y + H * 0.6, z);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); farCam.updateProjectionMatrix(); farCam.position.copy(camera.position); farCam.quaternion.copy(camera.quaternion); farCam.updateMatrixWorld(); post.render(scene, camera, farScene, farCam, nightNow); c.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
  } catch (e) { console.warn('spirit picture', e); }
  camera.position.copy(was[0]); camera.quaternion.copy(was[1]); camera.aspect = farCam.aspect = was[2]; camera.fov = farCam.fov = was[3]; G.visible = was[4]; U.expo.value = was[5]; U.shaft.value = was[6]; U.dof.value = was[7]; SEE.uSee.value = was[8]; G.position.copy(was[9]); G.rotation.copy(was[10]); U.mb.value.w = was[11]; self.fly = was[12]; camera.updateProjectionMatrix(); farCam.updateProjectionMatrix(); camera.updateMatrixWorld(); return c;
}
// a picture of the hiker from the front for the card. The whole screen is used for the wide strip (drawn squeezed, stretched again), so it stays sharp on an upright phone
function portrait() { if (spiritNow() && self) return spiritShot(1080, 470);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 470; const U = post.mat.uniforms, was = [camera.position.clone(), camera.quaternion.clone(), camera.aspect, camera.fov, player?.group.visible, U.expo.value, U.shaft.value, U.dof.value, SEE.uSee.value];
  try {
    if (player) {
      player.group.visible = true; const p = player.group.position, a = player.group.rotation.y + 0.42, d = 4.9, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; camera.position.set(x, Math.max(p.y + 1.15, groundH(x, z) + 0.6), z); camera.lookAt(p.x, p.y + 0.74, p.z); SEE.uSee.value = 3.4; SEE.uSeeP.value.set(p.x, p.y + 1.1, p.z);      // (no leaf in front of the hiker)
      camera.aspect = farCam.aspect = 1080 / 470; camera.fov = farCam.fov = 33; if (nightNow > 0.5) U.expo.value *= 3.4; U.shaft.value = U.dof.value = 0;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(); farCam.updateProjectionMatrix(); farCam.position.copy(camera.position); farCam.quaternion.copy(camera.quaternion); farCam.updateMatrixWorld();
    }
    post.render(scene, camera, farScene, farCam, nightNow); c.getContext('2d').drawImage(renderer.domElement, 0, 0, 1080, 470);
  } catch (e) { console.warn('portrait', e); }
  camera.position.copy(was[0]); camera.quaternion.copy(was[1]); camera.aspect = farCam.aspect = was[2]; camera.fov = farCam.fov = was[3]; if (player) player.group.visible = was[4]; U.expo.value = was[5]; U.shaft.value = was[6]; U.dof.value = was[7]; SEE.uSee.value = was[8];
  camera.updateProjectionMatrix(); farCam.updateProjectionMatrix(); camera.updateMatrixWorld(); return c;
}
// a selfie: the lens at the end of your own arm, with whatever you were looking at (or the sign) behind you. Returns a small picture, or null
function selfieShot(sign) { if (spiritNow() && self && !sign?.pal) return spiritShot(480, 360, sign || null, true).toDataURL('image/jpeg', 0.78);
  const friend = sign?.pal, pal = friend?.group, palWas = pal && [pal.position.clone(), pal.rotation.y]; if (pal) sign = null;                       // pal: somebody who stands beside you in the picture
  if (!player) return null; const G = player.group, U = post.mat.uniforms, was = [camera.position.clone(), camera.quaternion.clone(), camera.aspect, camera.fov, G.visible, U.expo.value, U.shaft.value, U.dof.value, SEE.uSee.value, G.position.clone(), G.rotation.y, player.gait.sit]; let out = null;
  try {
    let f, x = G.position.x, z = G.position.z; if (sign) { f = sign.yaw; const g = (sign.gap || 1.16) * (sign.flip ? -1 : 1); x = sign.x + Math.sin(f) * 0.7 - Math.cos(f) * g; z = sign.z + Math.cos(f) * 0.7 + Math.sin(f) * g; } else { const v = camera.getWorldDirection(new THREE.Vector3()); f = Math.atan2(-v.x, -v.z); }
    const y = groundH(x, z), h = player.height || 1.75, fx = Math.sin(f), fz = Math.cos(f); G.visible = true; G.position.set(x, y, z); G.rotation.y = f; player.gait.sit = 0; for (let i = 0; i < 3; i++) player.update(0.02, { speed: 0, selfie: 1, gaze: [0, 0] }); G.updateMatrixWorld(true);
    if (pal) { const a = x + fz * 0.62 - fx * 0.12, b = z - fx * 0.62 - fz * 0.12; pal.position.set(a, groundH(a, b), b); pal.rotation.y = f - 0.5; for (let i = 0; i < 3; i++) friend.update(0.02, { speed: 0 }); pal.updateMatrixWorld(true); }
    const lt = sign?.flip ? -0.2 : 0.2; camera.position.set(x + fx * 1.12 - fz * lt, Math.max(y + h * 0.99, groundH(x + fx * 1.12, z + fz * 1.12) + 0.5), z + fz * 1.12 + fx * lt); { const side = sign ? (sign.side || 0.54) * (sign.flip ? -1 : 1) : pal ? 0.36 : 0.14; camera.lookAt(x + fz * side, y + h * (sign ? 0.8 : 0.86), z - fx * side); } camera.aspect = farCam.aspect = 4 / 3; camera.fov = farCam.fov = 62; if (nightNow > 0.5) U.expo.value *= 3; U.shaft.value = U.dof.value = 0; SEE.uSee.value = 3.4; SEE.uSeeP.value.set(x, y + 1.3, z);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); farCam.updateProjectionMatrix(); farCam.position.copy(camera.position); farCam.quaternion.copy(camera.quaternion); farCam.updateMatrixWorld(); post.render(scene, camera, farScene, farCam, nightNow);
    const c = document.createElement('canvas'); c.width = 480; c.height = 360; c.getContext('2d').drawImage(renderer.domElement, 0, 0, 480, 360); out = c.toDataURL('image/jpeg', 0.78);
  } catch (e) { console.warn('selfie', e); }
  if (pal) { pal.position.copy(palWas[0]); pal.rotation.y = palWas[1]; }
  camera.position.copy(was[0]); camera.quaternion.copy(was[1]); camera.aspect = farCam.aspect = was[2]; camera.fov = farCam.fov = was[3]; G.visible = was[4]; U.expo.value = was[5]; U.shaft.value = was[6]; U.dof.value = was[7]; SEE.uSee.value = was[8]; G.position.copy(was[9]); G.rotation.y = was[10]; player.gait.sit = was[11]; player.update(0.0001, { speed: 0 });
  camera.updateProjectionMatrix(); farCam.updateProjectionMatrix(); camera.updateMatrixWorld(); return out;
}
function openQRBox() { closeAll(); show('boardBox'); openQR({ box: $('boardBox'), url: GAME_URL, toast }); }
async function openStatsCard() {
  if (S.visit) return toast('This is not your own hike', 'tap ↩ My hike first, then make your card', 5);
  closeAll(); const box = $('boardBox'); box.innerHTML = '<h2>📸 Your hiker card</h2><p>Drawing your card…</p>'; show('boardBox');
  let rank = null;
  if (S.cid && boardPosting()) { try { boardPost(true); await new Promise((r) => setTimeout(r, 900)); const d = await fetchBoard({ me: S.cid, limit: 1 }); if (d.mine) rank = { n: d.mine.rank, of: d.total }; } catch {} }
  const t = tracked(), p = trail.prog(), fkt = S.type === 'fkt', sc = secOf(S), done = sc ? !!sc.done : p >= D.META.total - 0.3;
  const heroCopy = portrait();
  const route = S.route === 'sobo' ? 'Southbound' : S.route === 'flip' ? 'Flip-flop' : 'Northbound', pet = S.dog ? petWords(S.dog.kind) : null;
  const n0 = (v) => Math.round(v).toLocaleString();
  const cells = [
    pair(t.hiked.toFixed(1), 'miles walked'), [fkt ? fmtDH(fktHours()) : String(trail.day()), fkt ? 'FKT time' : 'days on trail'], pair(n0(t.up), 'feet climbed'),
    pair(n0(t.down), 'feet descended'), [String(t.nights), 'nights out'], [`${t.shelters}`, 'shelters reached'],
    [String(t.falls), 'cliff falls · airlifted', t.falls > 0], [String(t.hospital), 'hospital trips', t.hospital > 0], [fmtHours(S.walkSec / 3600).replace(' min', 'm').replace(' h ', 'h '), 'time walking'],
  ];
  if (t.drinks) cells.push([String(t.drinks), 'drinks in town']); else cells.push([String(t.meals), 'meals eaten']);
  if (t.offMi >= 0.1) cells.push(pair(t.offMi.toFixed(1), 'miles off trail')); else cells.push([String(t.noRush), 'No Rush coffees']);
  cells.push([String(t.privies + t.catholes), 'privies + cat holes']);
  const extras = [t.yellow > 0.05 ? `${(t.yellow - t.aqua).toFixed(0)} mi yellow-blazed` : '', t.aqua > 0.05 ? `${t.aqua.toFixed(0)} mi canoe` : '', t.drinks && t.noRush ? `${t.noRush} coffees with No Rush` : '', pet ? `hiking with ${DOGS[S.dog.kind].name}` : ''].filter(Boolean);
  statCardCanvas = drawStatsCard({ hero: heroCopy, name: S.name || 'A hiker', line: `${route} · ${sc ? `Section hike: ${sc.n}` : S.mode === 'peaceful' ? 'Peaceful Walk' : 'Real Hike'}${done ? ' · finished!' : ''}`, mile: p, total: goalOf(S, D.META.total), stateName: D.stateAt(mile()), badge: sc ? (done ? '🧩 Section finished' : `${p.toFixed(1)} mi done`) : done ? '🏔️ Finished the trail' : `Mile ${p.toFixed(1)}`, cells, extras, rank, url: GAME_URL });
  box.innerHTML = `<h2>📸 Your hiker card</h2><img id="cardPrev" alt="Your Appalachian Trail stats card" src="${statCardCanvas.toDataURL('image/jpeg', 0.88)}"><div class="choices two"><button data-scard="share">📤 Share</button><button data-scard="save">⬇️ Save</button><button data-qr>📱 Big QR code</button><button data-board>🏆 Leaderboard</button><button data-close>Close</button></div>`;
}
async function shareStatsCard(how) {
  if (!statCardCanvas) return;
  const blob = await new Promise((r) => statCardCanvas.toBlob(r, 'image/png')); if (!blob) return;
  const fname = `${(S.name || 'Hiker').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'Hiker'} AT stats.png`, file = new File([blob], fname, { type: 'image/png' });
  const text = say(secOf(S) ? `I am section hiking the Appalachian Trail: ${S.sec.n}. Play it free: ${GAME_URL}` : `Here is how far I got on the Appalachian Trail: mile ${trail.prog().toFixed(0)} of 2,197. Play it free: ${GAME_URL}`);
  if (how === 'share' && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'My Appalachian Trail stats', text, url: GAME_URL }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  if (how === 'share') toast('Saved to your downloads', 'this device cannot open the share sheet, so post the image yourself', 5);
}
document.addEventListener('click', (e) => {
  const t = e.target.closest?.('[data-board],[data-scard],[data-qr]'); if (!t) return;
  if (t.hasAttribute('data-qr')) openQRBox(); else if (t.hasAttribute('data-board')) openLeaderboard(); else if (t.dataset.scard) shareStatsCard(t.dataset.scard); else openStatsCard();
});

/* ---------- interface ---------- */
const clockText = (h) => { const m = Math.floor(h * 60), H = Math.floor(m / 60) % 24; return `${H % 12 || 12}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };
function closeAll() { for (const id of ['sayBox', 'beastBox', 'spawnBox', 'watchBox', 'menu', 'guide', 'anyBox', 'statsBox', 'mapBox', 'boardBox', 'hikersBox', 'offBox', 'sheet', 'dev']) show(id, false); if (mode === 'finish') mode = 'hike'; }
document.addEventListener('click', (e) => { if (e.target.hasAttribute?.('data-close')) closeAll(); });
$('walk').onclick = () => { audio.start(); if (flight.perched) return takeOff(); if (flight.flying) return flight.hover(); setWalking(!walking); };
$('turn').onclick = () => { audio.start(); turnAround(); };
$('runBtn').onclick = () => { audio.start(); if (flight.flying) return flyDo('boost'); setRunning(!running); if (running && !walking && !flight.air) setWalking(true); };
$('viewBtn').onclick = () => setView(cfg.view === 'third' ? 'first' : 'third');
watchUnits(() => { drawProfile.dirty = true; if (started || $('mile').textContent) hud(); });
$('hsSel').onchange = async (e) => {
  const was = cfg.hs, name = (v) => HSPEEDS.find((p) => p[0] === v)?.[1] || ''; cfg.hs = +e.target.value; save(); const walked = S.day - 1 - (S.zeroDays || 0), d = walked - Math.round(walked * was / cfg.hs), k0 = S.hiked > 20 * D.MI && walked >= 3 && d && mode === 'hike' && !S.visit && !S.fest && S.type !== 'fkt'; if (!k0) return toast('Hiking speed', name(cfg.hs), 3);
  // the days behind you: as they were, or as if you had always walked like this (a player's wish, AT-29)
  closeAll(); const n = Math.abs(d), k = await realism?.pick('🥾 ' + name(cfg.hs), `<p>You have hiked for ${S.day - 1} days at “${name(was).replace(/ \(.*/, '')}”. What about those?</p>`, ['👣 Keep them. Only change from here on', `📅 As if from the start: ${n} day${n > 1 ? 's' : ''} ${d > 0 ? 'earlier' : 'later'} in the year`]);
  if (k === 1) { S.day = Math.max(1, S.day - d); S.dayAt = S.day; for (const q of ['needT', 'bwT', 'buzzT', 'noroSafe', 'ibuT', 'layerT', 'washAt', 'tickOn']) if (S[q] > 0) S[q] = Math.max(0, S[q] - d * 24); if (S.lymeAt) S.lymeAt = Math.max(1, S.lymeAt - d); save(); hud(); toast('📅 ' + J.fmtDate(trail.date()), `day ${J.trailDay(S, mile(), D.META.total)}. Your miles stay the same`, 6); } else toast('Hiking speed', name(cfg.hs) + ', from here on', 4);
};
$('viewSel').onchange = (e) => setView(e.target.value);
makeFps($('fpsSel'), () => QNAME[cfg.quality] + (cfg.autoQ ? ' (Auto)' : ''));
startGratitude({ sel: $('gaveSel'), skip: TEST || TRAILER, sound: () => audio.thanks(), free: () => started && mode === 'hike' && !document.querySelector('.modal:not(.hidden),#reportBox,#replyBox,#donorBox,#stwBox') });      // a tiny thank-you when somebody donates
$('cineSel').onchange = (e) => { cfg.cine = +e.target.value; lastInput = t; save(); toast('Cinematic camera', cfg.cine ? 'drifting shots start after a quiet spell' : 'off', 3); };
// one hiker for all four trails (src/myhiker.js): put on the newest one, or keep this one for the others
const HERE = 'at', sharing = !TEST && !TRAILER && !PREVIEW;
const keepHiker = () => { if (sharing) shareHiker(S, HERE); };
function syncHiker() { if (TRAILER || S.visit || S.fest || document.getElementById('creator')) return; if (wearHiker(S, HERE)) { ensurePlayer(); if (started) toast('Your hiker is up to date', 'the same one on every trail', 4); } if (started) save(); }
addEventListener('storage', (e) => { if (e.key === BACKUP_KEY && !TEST && !TRAILER && !PREVIEW) { frozen = true; location.reload(); } else if (e.key === 'trails-hiker' && player && !frozen) syncHiker(); }); addEventListener('pageshow', (e) => { if (e.persisted && player) syncHiker(); });
function creator(after, tab) {
  closeAll(); const was = walking; setWalking(false);
  openCreator({ tab, look: S.look || defaultLook(), pack: playerSpec(), gear: S, Gear, here: HERE, own: !!S.ownHiker, onDone(look, dogKey, own, animal) { if (look && animal) setTimeout(() => spirit?.choose(animal), 400); if (look) { track('char', lookSummary(look)); S.look = look; S.ownHiker = own ? 1 : 0; { const g = S.gear?.poles, on = look.pack?.poles !== 'none'; if (g && !!g.on !== on) { g.on = on; g.v ||= 'alu'; } } keepHiker(); ensurePlayer(); if (dogKey !== undefined) { S.dog = dogKey === 'none' ? null : { kind: dogKey }; S.dogOut = false; ensureDog(); } save(); } if (after) after(); else if (was) setWalking(true); } });
}
$('lookBtn').onclick = () => creator();
$('wearBtn').onclick = () => creator(null, 'Clothes');
// the flying stick (birds only): press anywhere beside or below the round buttons (never above the highest one: that is for looking round and tapping branches) and it comes up under your thumb. Sideways turns, up climbs, down dives;
// go past the rim and the whole stick follows. A quick tap there is still a tap on a tree.
const stick = { id: null, x: 0, y: 0, turn: 0, lift: 0, t: 0, far: 0 }, STICK_R = 54;
const stickTop = () => { let y = innerHeight; for (const b of $('beastBar').querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (r.height) y = Math.min(y, r.top); } return y < innerHeight ? Math.min(y, innerHeight - 150) : innerHeight * 0.62; };
function stickOff() { if (stick.id === null) return; stick.id = null; stick.turn = stick.lift = 0; $('stick').className = 'rest'; $('stick').removeAttribute('style'); }
addEventListener('pointerdown', (e) => {
  if (!flight.air || mode !== 'hike' || stick.id !== null || e.button > 0 || e.clientY < stickTop() || e.target.closest?.('button,a,input,select,textarea,label,.modal,.panel')) return;
  e.preventDefault(); e.stopPropagation(); audio.start(); lastInput = t; Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, turn: 0, lift: 0, t: performance.now(), far: 0, top: stickTop(), view: e.target === $('view') });
  const s = $('stick'); s.className = ''; s.style.left = stick.x + 'px'; s.style.top = stick.y + 'px'; s.firstChild.style.transform = '';
}, { capture: true, passive: false });
addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.id) return; e.preventDefault(); e.stopPropagation(); lastInput = t; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy); stick.far = Math.max(stick.far, Math.hypot(e.clientX - stick.x0, e.clientY - stick.y0));
  if (d > STICK_R) { const k = Math.min(1, STICK_R * 1.25 / d); stick.x += dx * (1 - k); stick.y = Math.max(Math.min(stick.top, stick.y), stick.y + dy * (1 - k)); dx = e.clientX - stick.x; dy = e.clientY - stick.y; const q = Math.min(1, STICK_R / Math.hypot(dx, dy)); dx *= q; dy *= q; $('stick').style.left = stick.x + 'px'; $('stick').style.top = stick.y + 'px'; }
  const dead = Math.min(1, Math.max(0, Math.hypot(dx, dy) - 4) / (STICK_R - 4)) / (Math.hypot(dx, dy) || 1), f = (v) => { const a = Math.abs(v * dead); return a < 0.07 ? 0 : Math.sign(v) * Math.pow((a - 0.07) / 0.93, 1.45); };      // a thumb is never quite still, and it starts gently (as in Born To Live)
  stick.turn = -f(dx); stick.lift = -f(dy); $('stick').firstChild.style.transform = `translate(${dx}px,${dy}px)`;
  if (flight.perched && stick.lift > 0.5) takeOff();
}, { capture: true, passive: false });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, (e) => { if (e.pointerId !== stick.id) return; e.stopPropagation(); const tap = ev === 'pointerup' && stick.far < 10 && performance.now() - stick.t < 350; stickOff(); if (tap && !clean) tapBranch(e.clientX, e.clientY); }, { capture: true });
// phones make no click for a second finger while the first is held down, so buttons tapped beside the stick (a bird's call, 📷, ⛺...) get theirs here
const second = new Map(); let pressed = null;
addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || e.isPrimary && stick.id === null) return; const b = e.target.closest?.('button,summary,label'); if (b) second.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); }, true);
addEventListener('pointerup', (e) => { const q = second.get(e.pointerId); if (!q) return; second.delete(e.pointerId); if (!q.b.isConnected || q.b.disabled || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 24) return; pressed = null; const at = document.elementFromPoint(q.x, q.y); (q.b.contains(at) ? at : q.b).click(); pressed = { b: q.b, t: performance.now() }; }, true);
addEventListener('pointercancel', (e) => second.delete(e.pointerId), true);
addEventListener('click', (e) => { if (e.isTrusted && pressed && performance.now() - pressed.t < 500 && pressed.b.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);      // and never twice
addEventListener('blur', () => { stickOff(); if (!boostKept) flight.boost(0); });
// ⚡ Boost: hold it for speed, or tap it to keep it on (as in Born To Live). The bar is drawn again while a finger is on it, so the lift is listened for everywhere
let boostId = null, boostT = 0, boostWas = 0, boostKept = 0;
$('beastBar').addEventListener('pointerdown', (e) => { if (!e.target.closest?.('[data-fly=boost]') || boostId !== null) return; e.preventDefault(); boostId = e.pointerId; boostT = performance.now(); boostWas = flight.F.boost; boostKept = 0; flight.boost(1); hikers?.paintBeast(); });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, (e) => { if (e.pointerId !== boostId) return; boostId = null; const keep = ev === 'pointerup' && performance.now() - boostT < 260 && !boostWas; boostT = performance.now(); boostKept = keep ? 1 : 0; flight.boost(boostKept); hikers?.paintBeast(); }, true);
// which way the stick climbs; the same choice as in Born To Live
let flyInv = 0; try { flyInv = localStorage.getItem('btl.flyinv') === '1' ? 1 : 0; } catch { /* private window */ } $('flySel').value = String(flyInv);
$('flySel').onchange = (e) => { flyInv = +e.target.value; try { localStorage.setItem('btl.flyinv', String(flyInv)); } catch { /* private window */ } toast('Flying stick', flyInv ? 'up dives, down climbs' : 'up climbs, down dives', 3); };
const liftNow = () => (flyInv ? -stick.lift : stick.lift); addEventListener('contextmenu', (e) => { if (flight.air) e.preventDefault(); });
for (const [id, side] of [['stL', 'L'], ['stR', 'R']]) {
  const b = $(id), on = (v) => (e) => { e.preventDefault(); if (side === 'L') steerL = v; else steerR = v; b.classList.toggle('on', v); if (v) audio.start(); };
  b.addEventListener('pointerdown', (e) => { b.setPointerCapture?.(e.pointerId); on(true)(e); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, on(false));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}
$('bathBtn').onclick = () => bathroom(); $('tentBtn').onclick = makeCamp; $('lastBeast').onclick = () => hikers?.quickBeast(); $('campMenu').onclick = () => { closeAll(); makeCamp(); }; $('jumpBtn').onclick = () => hop(); $('lunchBtn').onclick = () => breaks.lunch(); $('lunchMenu').onclick = () => { closeAll(); breaks.lunch(); };
$('townBtn').onclick = () => { if (mode !== 'hike') return; const e = trail.townHere(); if (e) trail.openTown(e); };
$('waterBtn').onclick = () => { if (mode !== 'hike') return; const e = waterNow(); if (e) trail.openWater(e, walking); };
// water within reach: beside the trail, or a creek you walked up to in the woods
const drawnH = (x, z) => world.drawnH(x, z);
const beastNow = () => S.visit?.beast || '', spiritNow = () => (TRAILER ? '' : spirit?.now || ''); let spirit = null;      // spirit: your own hike in the body of your spirit animal (spirit.js)
function newSelf(k) { const c = new Critter(k); scene.add(c.group); const p = player?.group; c.put(p ? p.position.x : P.x, p ? p.position.z : P.z, p ? p.rotation.y : 0, drawnH); return c; }
function spiritCall(k = spiritNow()) { const q = KINDS[k]; if (!q) return; audio.start(); audio.snd?.ready(q.snd[0]); audio.animal(q.snd[0], q.snd[1], q.snd[2] * 0.85, 0, 0); self?.act('call'); } let self = null;      // the owner as an animal
/* ---------- the owner as a bird (flight.js): anywhere on the map, not only beside the trail ---------- */
const rush = makeRush(scene); let flyFov = 0, lookT = -9, camWas = null; const rushV = new THREE.Vector3(), rushP = new THREE.Vector3(), tipL = new THREE.Vector3(), tipR = new THREE.Vector3();
const birdNow = () => isBird(beastNow()); let flyLab = '', farOut = 0, birdT = 0, birdLandT = 0, birdLa = null, upK = false, dnK = false;      // farOut: metres from the trail when it is further than anyone walks
const mapped = (x, z) => { const la = D.latOf(z), lo = D.lonOf(x); return LAND.farCover(la, lo) >= 0 || LAND.midH(la, lo) === LAND.midH(la, lo) || LAND.hzH(la, lo) === LAND.hzH(la, lo); };
const flight = makeFlight({ groundH, waterAt, perches: (x, z, r) => world.perches(x, z, r), toast, known: mapped, sound: (n, r, v) => audio.animal(n, r, v, 0, 0), trail: () => { const q = D.pathPos(S.s, {}); return { x: q.x, z: q.z, y: groundH(q.x, q.z) }; } });
// the land under a bird comes with the bird, and never stops the game to be laid again
function birdLand(force) { const la = D.latOf(P.z), lo = D.lonOf(P.x); if (!force && birdLa && Math.hypot((la - birdLa[0]) * 111000, (lo - birdLa[1]) * 85000) < 400 && Math.abs(S.s - landS) < 250) return; birdLa = [la, lo]; landS = S.s; const had = LAND.ready(S.s), p = LAND.want(S.s, la, lo); if (!had) p.then(() => { if (world) world.midC = null; }); return p; }
function takeOff() { if (!birdNow() || mode !== 'hike' || !started) return; audio.start(); setWalking(false); const x = P.x, z = P.z, yaw = roam ? roam.yaw : heading; if (flight.perched) flight.launch(beastNow()); else flight.launch(beastNow(), x, z, yaw); roam ||= { x, z, yaw, t: 0, slope: 0, auto: false, drunk: 0 }; roam.auto = false; hikers?.stand(); document.body.classList.add('roam'); toast('🪽 Airborne', 'the stick steers · hold ⚡ for speed · tap a tree to land', 6); }
function flyDo(w) { if (w === 'up') return takeOff(); if (w === 'branch') return flight.land(); if (w === 'ground') return flight.landGround(); if (w === 'hover') return flight.hover(); if (w === 'boost' && performance.now() - boostT > 500) { boostKept = flight.F.boost ? 0 : 1; flight.boost(boostKept); } }
let boostSeen = 0;
function flyTick(dt) {
  const bird = birdNow(); if (flight.air && (!bird || !roam)) { flight.off(); if (roam && farOut) backToPath(); }                       // changed back into something without wings
  document.body.classList.toggle('bird', bird); document.body.classList.toggle('air', flight.air); if (!flight.air || mode !== 'hike') stickOff(); show('flyTag', flight.air); const was = flight.air, lab = flight.perched ? '🪽 Fly' : flight.flying ? (flight.F.hover ? '▶ Fly on' : '⏸ Hover') : ''; if (lab !== flyLab) { flyLab = lab; $('walk').textContent = lab || (walking ? '■ Stop' : '▶ Walk'); }
  if (flight.air && mode === 'hike') { const F = flight.F; F.kind = beastNow(); flight.step(dt, { turn: clamp(steerIn() + stick.turn, -1, 1), up: Math.max(liftNow(), upK || keys.KeyW || keys.ArrowUp ? 1 : 0), down: Math.max(-liftNow(), dnK || keys.KeyS || keys.ArrowDown ? 1 : 0), pace: cfg.pace }); if (F.boost !== boostSeen) { boostSeen = F.boost; if (!F.boost) boostKept = 0; $('runBtn').classList.toggle('on', !!F.boost); hikers?.paintBeast(); } roam.x = F.x; roam.z = F.z; roam.yaw = F.yaw; roam.slope = 0; if (steerIn()) lastInput = t; if (was && !flight.air && F.landed?.path && F.mode === 'ground') { F.landed = null; const n = nearest(F.x, F.z, 60); if (n) S.s = clamp(n.s, 0, D.TOTAL_M); roam = null; farOut = 0; document.body.classList.remove('roam'); heading = dirAt(S.s); yawOff = 0; toast('Back on the white blazes', 'tap 🪽 to fly again', 3); return; } if (was && !flight.air) toast(farOut ? 'Down in the wild' : 'Touchdown', 'tap 🪽 to fly again', 3); }
  if (roam && farOut && !bird) return backToPath(); if (!roam || !bird) { farOut = 0; return; }
  if ((birdT -= dt) > 0) return; birdT = 0.3;                                                             // which bit of the trail is nearest: the hash round you first, then the whole trail
  const n = nearest(roam.x, roam.z, 900); if (n) { S.s = clamp(n.s, 0, D.TOTAL_M); farOut = n.d > 215 ? n.d : 0; } else { const [s, d] = D.nearestS(D.latOf(roam.z), D.lonOf(roam.x)); S.s = clamp(s, 0, D.TOTAL_M); farOut = d; }
  if (flight.air) { const F = flight.F, away = n ? n.d : farOut; $('flyTag').textContent = `${Math.round(F.alt * 3.28084).toLocaleString()} ft up${flight.perched ? ' · on a branch' : ` · ${Math.round((F.speed || 0) * 2.237)} mph`}${away > 160 ? `\n${(away / D.MI).toFixed(1)} mi from the trail` : ''}`; }
}
// speed you can see (rush.js, post.js) and hear, once a frame, when the bird and the camera are where they will be drawn
function speedLook(dt, third) {
  const F = flight.F, M = post.mat.uniforms, k = flight.air ? F.rush : 0; audio.rush?.(flight.flying ? clamp((F.speed || 0) / 60, 0, 1) * (0.35 + 0.65 * k) : 0);
  if (!flight.flying || k < 0.004 && F.boom < 0.01) { if (M.mb.value.w) { M.mb.value.set(0, 0, 0, 0); M.rb.value.set(0, 0); } if (camWas) { camWas = null; rush.off(); } return; }
  const sp = Math.max(1, F.speed || 1), ch = Math.sqrt(Math.max(0, sp * sp - F.vy * F.vy)), h = self?.h || 0.5, e = camera.matrixWorld.elements; rushV.set(-Math.sin(F.yaw) * ch, F.vy, -Math.cos(F.yaw) * ch); rushP.set(F.x, F.y + h * 0.3, F.z);
  const ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * camera.aspect, x = (rushV.x * e[0] + rushV.y * e[1] + rushV.z * e[2]) / sp, y = (rushV.x * e[4] + rushV.y * e[5] + rushV.z * e[6]) / sp, z = -(rushV.x * e[8] + rushV.y * e[9] + rushV.z * e[10]) / sp;
  M.mb.value.set(x / (2 * tx), y / (2 * ty), z, k * 0.2 + F.boom * 0.05); const D = Math.max(0.5, rushP.distanceTo(camera.position)); tipL.copy(rushP).project(camera); if (third) M.mc.value.set(tipL.x / 2 + 0.5, tipL.y / 2 + 0.5, h * 0.46 / (tx * D), h * 0.46 / (ty * D)); else M.mc.value.set(0.5, 0.5, 1e-3, 1e-3);
  const cy = camera.rotation.y, cx = camera.rotation.x; if (camWas && dt > 0) { const f = Math.min(1, 0.5 * k + 0.25) * 0.011 / Math.max(dt, 0.008); M.rb.value.set(clamp(Math.atan2(Math.sin(cy - camWas[0]), Math.cos(cy - camWas[0])) / (2 * tx) * f, -0.05, 0.05), clamp(-(cx - camWas[1]) / (2 * ty) * f, -0.05, 0.05)); } camWas = [cy, cx];
  if (F.bang) { rush.bang(rushP, rushV, h / 0.62); audio.whoomp?.(); }
  let tips = null; const T = self?.beast.tip; if (third && T && self.beast.core) { const c = self.beast.core; c.updateWorldMatrix(true, false); tips = [tipL.set(T[0], T[1], T[2]).applyMatrix4(c.matrixWorld), tipR.set(-T[0], T[1], T[2]).applyMatrix4(c.matrixWorld)]; } rush.update(dt, k, rushP, rushV, tips, camera, h / 0.62);
}
// put somebody who cannot fly back on the path
function backToPath() { farOut = 0; noRoam(); D.pathPos(S.s, P); heading = dirAt(S.s); yawOff = 0; playerYaw = null; rebase(); warm(); }
// where the trail follows a road you walk on its left shoulder, facing the cars, not down the middle (AT-24). laneK: metres to the left of the path; it comes and goes at a walk
let laneK = 0, laneD = 1;
// on a boardwalk there is just room for two: you step to the right for somebody who comes towards you, to the left for somebody who passes you (AT-51)
function makeWay() { if (D.lane(S.s, 2) > 1.2) return 0; const w = passers?.live.find((q) => Math.abs(q.s - S.s) * D.stretchAt(S.s) < 7), r = D.lane(S.s, 0.45); return w ? (w.dir === dir() ? r : -r) : 0; }
function keepLeft(dt) {
  if (dir() !== laneD) { laneD = dir(); laneK = -laneK; } if (roam || farOut || fall) { laneK = 0; return; }
  const a = dirAt(S.s), fx = -Math.sin(a), fz = -Math.cos(a), want = started && !trailerOn ? trail.shoulder(P, fx, fz) || makeWay() : 0, q = Math.max(1.3, walking ? curSpeed * 0.8 : 0) * dt; laneK += clamp(want - laneK, -q, q); if (Math.abs(laneK) < 0.02) return;
  const y = groundH(P.x, P.z); P.x += fz * laneK; P.z -= fx * laneK; P.y += groundH(P.x, P.z) - y;
}
// a pond or lake the map draws but the water list does not know: you can stand in it, so you can drink from it (PCT-13)
function pond() { if (!(wade.depth > 0.1 || [[2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].some(([x, z]) => waterAt(P.x + x, P.z + z).depth > 0.1))) return null; return { kind: 'water', src: 'lake', name: 'The water’s edge', m: mile(), s: S.s, flow: 2, off: 0 }; }
function waterNow() { if (beastNow() || watchNow() || mode !== 'hike' || !started || fall || bath) return null; const by = creeks ? creeks.nearest(P.x, P.z).dist : 99; if (!roam) return trail.waterHere() || (by < 6 ? trail.waterHere(16, true) : null) || pond(); return (by < 4 ? trail.waterHere(400, true) : null) || pond(); }
$('stBack').onclick = () => { if (!roam || mode !== 'hike') return; if (flight.air) { flight.goHome(); return toast('Flying back to the trail', 'steer to do something else', 4); } const near = nearest(roam.x, roam.z, 400); if (!near || near.d > 212) { backToPath(); return toast('Back on the trail', 'you were a long way out', 4); } roam.auto = true; roam.drunk = 0; setWalking(true); toast('Heading back to the trail', 'follow your nose', 3); };
$('mile').onclick = () => { cfg.mini = !cfg.mini; $('hud').classList.toggle('mini', cfg.mini); drawProfile.dirty = true; save(); };
// ☰ > World > Slow down for: what fast viewing (2x, 4x) drops to 1x for, picked from a list (slow.js)
// the moves of the club at home, anywhere on the trail (dance.js)
let dance = null; const mayDance = () => mode === 'hike' && started && !beastNow() && !spiritNow() && !watchNow() && !flight.air && !townWalk && !swimOn && wade.depth <= 0.12 && !fall && !rescue && !bath && !clean && !walking && curSpeed < 0.3;
let sightK = 0, slow = null;
function sightTick(dt) { sightK = !slow || cfg.pace <= 1 || mode !== 'hike' || !walking || flight.flying ? 0 : slow.tick(dt); }
const paceNow = () => (sightK ? 1 : cfg.pace);
slow = makeSlow({ D, cfg, S: () => S, P: () => P, dir, passers: () => passers?.live || [], small: () => smallWild?.live || [], herd: () => wildlife?.near?.(26) || [], hawks: () => raptors?.live || [], flies: () => fx?.flies || [], box: $('anyBox'), show: () => show('anyBox'), closeAll, save, toast, label: $('sightBtn') }); $('sightBtn').onclick = () => slow.open();
dance = makeDance({ free: mayDance, hold: () => { closeAll(); setWalking(false); curSpeed = 0; }, face: (v) => { yawOff = v ? 2.75 : 0; pitchOff = v ? -0.04 : 0; }, loud: () => (audio.on ? audio.vol : 0), toast }); $('danceBtn').onclick = () => dance.toggle();
// look left, look right, and back: 👀 beside a road (a player's wish, 2026-12-29). Drivers do stop for hikers; this shows what is coming
let glance = null; const CARS_SEE = 95;
function lookBoth() { if (glance || mode !== 'hike') return; if (walking) setWalking(false); glance = { t: 0, y: yawOff, p: pitchOff }; }
function glanceTick(dt) {
  if (!glance) return; if (walking || drag || mode !== 'hike') { glance = null; return; } const g = glance, L = 1.25; g.t += dt; const e = (v) => { const q = clamp(v, 0, 1); return q * q * (3 - 2 * q); };
  yawOff = g.t < 0.7 ? lerp(g.y, L, e(g.t / 0.55)) : g.t < 1.9 ? lerp(L, -L, e((g.t - 0.8) / 0.75)) : lerp(-L, 0, e((g.t - 2) / 0.5)); pitchOff = lerp(g.p, 0, e(g.t / 0.5)); lastInput = t;
  if (g.t < 2.55) return; glance = null; yawOff = 0; const n = cars().filter((c) => Math.hypot(c.position.x - P.x, c.position.z - P.z) < CARS_SEE).length; toast(n ? `🚗 ${n === 1 ? 'A car' : `${n} cars`} on the road` : '👀 Clear both ways', n ? 'drivers brake for you once you step out' : 'off you go', 4);
}
$('roadBtn').onclick = lookBoth; addEventListener('keydown', (e) => { if (e.key?.toLowerCase() === 'l' && !e.repeat && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !$('roadBtn').classList.contains('hidden')) lookBoth(); });
const paceLabel = () => { $('pace').textContent = (PACES.find((p) => p[0] === cfg.pace) || PACES[1])[0] + '×'; };
$('pace').onclick = () => { const i = PACES.findIndex((p) => p[0] === cfg.pace); cfg.pace = PACES[(i + 1) % PACES.length][0]; paceLabel(); toast(PACES.find((p) => p[0] === cfg.pace)[1], 'walking speed', 2); save(); };
const openStats = () => { $('statsBox').innerHTML = '<h2>Trail stats</h2>' + statsHTML(S, mile(), cfg.hpd, SHELTERS.length, trail.prog()) + '<div class="choices"><button data-board>🏆 Leaderboard</button><button data-scard>📸 My hiker card</button><button data-close>Close</button></div>'; show('statsBox'); };
const openMap = () => {
  if (!Gear.canMap(S)) return toast(Gear.has(S, 'phone') ? '📱 Your phone is dead' : 'No map in your pack', 'charge it, or carry a paper map. The white blazes still show the way', 5); if (Gear.counts(S) && !Gear.has(S, 'map')) field.use(1);
  closeAll();
  const km = (D.META.total * D.MI - S.s) / D.MI, pct = (S.s / D.MI) / D.META.total * 100;
  $('mapBox').innerHTML = `<h2>Trail map</h2><canvas id="mapCv"></canvas><p class="note">Tap the map to zoom in · pinch or scroll to zoom · drag to move</p><p>${metric() ? 'Km' : 'Mile'} <b>${(mile() * per('mi')).toFixed(1)}</b> of ${(D.META.total * per('mi')).toFixed(1)} · ${D.stateAt(mile())} · ${pct.toFixed(1)}% of the way${S.route === 'sobo' ? '' : ''}</p>${secOf(S) ? `<p>🧩 ${esc(S.sec.n)}: <b>${Math.max(0, S.sec.b - S.sec.a - trail.prog()).toFixed(1)} mi</b> to go (in gold)</p>` : ''}<p class="note">🟢 your walked route · 🔵 towns · 🔶 famous summits${hikers?.marks().length ? ' · 🔹 real hikers you follow · players in green · your group in gold (a ring = not on now)' : ''}</p><div class="choices"><button data-trails>🧭 Change trail</button>${guideOk() ? '<button id="mapAny">✨ Go to any mile</button>' : ''}<button id="mapHik">👥 Hikers</button><button id="mapStats">📊 Trail stats</button><button data-close>Close</button></div>`;
  show('mapBox');
  openTrailMap($('mapCv'), { s: S.s, metric: metric(), startS: (S.tpAt ?? J.startMile(S.route, D.META.total, secOf(S))) * D.MI, walked: [...(S.tpLegs || []), ...(S.visit || S.fest ? [] : (S.secs || []).filter((x) => x.foot).map((x) => [x.a, x.b]))], section: secOf(S) && [S.sec.a, S.sec.b], shelters: SHELTERS, towns: trail.points.filter((p) => p.kind === 'town').map((p) => ({ m: p.m, name: p.name })), landmarks: D.META.landmarks, states: D.META.states, marks: hikers?.marks() });
  if ($('mapAny')) $('mapAny').onclick = anyMile;
  if ($('mapHik')) $('mapHik').onclick = () => hikers?.show();
  $('mapStats').onclick = () => { closeAll(); openStats(); };
};
$('beastBtn').onclick = () => hikers?.zoo(); $('spawnBtn').onclick = $('devSpawn').onclick = () => (isOwner() ? hikers?.spawn.open() : toast('Your owner key is needed', 'open the owner page once in this browser', 5)); $('devWatch').onclick = () => hikers?.show(); $('statsBtn').onclick = openMap; $('hikersBtn').onclick = () => hikers?.show(); $('offBtn').onclick = () => { closeAll(); showOffline($('offBox'), cfg.quality); show('offBox'); };
// Peaceful Walk may go anywhere: the shelter guide, visiting people, the ride to Trail Days. A Real Hike moves on foot (or by paid ride, which the leaderboard leaves out). (Also not while a Real Hike is visiting someone, which looks peaceful)
const guideOk = () => { try { return (S.visit ? JSON.parse(S.visit.back).mode : S.mode) === 'peaceful'; } catch { return false; } };
// Report a problem (report.js): the picture is taken as the menu opens
const shotNow = () => { post.render(scene, camera, farScene, farCam, nightNow); const s = renderer.domElement, k = Math.min(1, 1280 / Math.max(s.width, s.height)), c = document.createElement('canvas'); c.width = Math.round(s.width * k); c.height = Math.round(s.height * k); c.getContext('2d').drawImage(s, 0, 0, c.width, c.height); return c; };
const wxWord = () => (blizA > 0.3 ? 'blizzard' : snowA > 0.3 ? 'snow' : rainA > 0.3 ? 'rain' : fogNow > 0.5 ? 'fog' : 'clear');
const doingNow = () => [mode !== 'hike' && mode, ...['event', 'arrive', 'camp'].map((id) => { const e = $(id); return e && !e.classList.contains('hidden') && 'panel: ' + e.textContent.replace(/\s+/g, ' ').trim().slice(0, 80); }), beastNow() && `as an animal (${beastNow()})`, watchNow() && 'watching a player', S.visit && !beastNow() && !watchNow() && 'visiting', swimOn && 'swimming', roam && !birdNow() && `off the trail at ${roam.x.toFixed(0)}, ${roam.z.toFixed(0)}`, walking ? (running ? 'running' : 'walking') : 'standing'].filter(Boolean).join(', ').slice(0, 200);
const report = startReport({ api: (TEST && new URLSearchParams(location.search).get('net')?.match(/^http:\/\/127\.0\.0\.1:\d+$/)?.[0]) || 'https://ai-showcase-api.tonyispht.workers.dev', site: 'appalachian', visitor: 'at-visitor', skip: (TEST && !/[?&]net=/.test(location.search)) || TRAILER, shot: shotNow, toast, owner: isOwner, close: () => { reportClosed?.(); reportClosed = null; },
  info: () => ({ trail: 'Appalachian Trail', owner: isOwner(), q: `${cfg.quality}${cfg.autoQ ? ' (auto)' : ''}, picture ${Math.round(resK * 100)}%`, view: cfg.view, ...(started ? { name: S.name || '', cid: S.cid || '', mile: Math.round(mile() * 100) / 100, place: D.stateAt(mile()), clock: `day ${trail.day()}, ${clockText(S.hour)}`, hour: Math.round(S.hour * 100) / 100, hike: `${S.mode === 'peaceful' ? 'Peaceful Walk' : 'Real Hike'}, ${S.route}${S.type === 'fkt' ? ', record attempt' : ''}`, hiked: Math.round((S.hiked || 0) / D.MI * 10) / 10, wx: wxWord(), doing: doingNow(), ...(S.bw && S.mode !== 'peaceful' ? { weight: weightLine(S) } : {}) } : { doing: 'title page' }) }),
  ready: () => started && mode === 'hike' && !TRAILER, go: (mi, label, hour, w) => { if (!hikers.visit(mi * D.MI, label, null, true, true)) return; if (hour !== null) S.hour = hour; if (w) S.vwx = w; hud(); } });
// the badge for 20 problem reports (steward.js)
startSteward({ changed: () => { if (player) sewBadge(player); }, free: () => started && mode === 'hike' && !document.getElementById('reportBox') && !document.getElementById('replyBox') && !document.querySelector('.modal:not(.hidden)'), test: TEST });
// donor rewards: the panel (anything with data-donor), the patch and the birds (hikers.js)
let donorClosed = null; const donor = startDonor({ api: (TEST && new URLSearchParams(location.search).get('donor')?.match(/^http:\/\/127\.0\.0\.1:\d+$/)?.[0]) || 'https://ai-showcase-api.tonyispht.workers.dev', started: () => started, who: () => (started && !S.visit && !S.fest && S.cid && S.name ? { site: 'appalachian', cid: S.cid, name: S.name, mile: Math.round(mile() * 10) / 10 } : null), fly: () => hikers?.zoo(), changed: () => { sewPatch(player, patchOn()); sewBadge(player); hikers?.net.rejoin(); }, lost: () => hikers?.grounded(), close: () => { donorClosed?.(); donorClosed = null; } });
document.addEventListener('click', (e) => { if (!e.target.closest?.('[data-donor]')) return; const was = walking; closeAll(); setWalking(false); donorClosed = () => { if (was) setWalking(true); }; donor.open(); }); $('birdBtn').onclick = () => hikers?.zoo(); $('birdGo').onclick = () => { setWalking(false); hikers?.goBird(); };
// the flying lesson (tutorial.js): offered the first time you are a bird, and always in ☰ > How to fly
let wantFly = false; $('flyHow').onclick = () => { closeAll(); if (mode !== 'hike') return toast('Finish what you are doing first', 'then open the menu again', 4); if (birdNow()) return tour.start('fly'); wantFly = true; hikers?.goBird(); };
const bornBird = () => { if (wantFly) { wantFly = false; setTimeout(() => { if (birdNow()) tour?.start('fly'); }, 700); } else if (!TEST || /[?&]names/.test(location.search)) tour?.offer('fly'); };
document.addEventListener('click', (e) => { if (!e.target.closest?.('[data-report]')) return; const was = walking; closeAll(); setWalking(false); reportClosed = () => { if (was) setWalking(true); }; report.open(); });
let reportClosed = null;
menuTabs($('menu')); closeCrosses();
$('menuBtn').onclick = () => { report.snap(); closeAll(); paintWx(); show('beastBtn', isOwner() && started); show('birdBtn', isDonor() && !isOwner() && started); show('flyHow', (isDonor() || isOwner()) && started); show('flyRow', isDonor() || isOwner()); show('spawnBtn', isOwner() && started); show('cleanBtn', mayClean() && started); show('guideBtn', guideOk()); show('anyBtn', guideOk() && started); show('festMenu', guideOk() || !!trail.fest.here()); $('time').value = S.hour; $('clockLabel').textContent = clockText(S.hour); show('menu'); };
$('quality').onchange = (e) => { const v = e.target.value; cfg.autoQ = v === 'auto'; cfg.quality = cfg.autoQ ? guessQuality() : v; perf.n = perf.sum = perf.slow = 0; perf.grace = 3; perf.warned = false; applyQuality(); save(); if (cfg.quality === 'ultra') toast('Ultra graphics', 'volumetric fog, light shafts, 4K shadows, denser woods · needs a powerful device', 6); };
function paintWx() {      // the menu's weather and clock: a choice in Peaceful Walk, only shown in a Real Hike
  const set = clockFree(); $('time').classList.toggle('hidden', !set); $('dayLenRow').classList.toggle('hidden', !set);
  const free = wxFree(); $('weather').classList.toggle('hidden', !free); $('wxSay').classList.toggle('hidden', free); if (free || !started) return;
  const q = skyWord(), f = S.fest ? 'fine for the festival' : WX.outlook(skyAt, S.hour); $('wxSay').innerHTML = `${q[0]} ${q[1]}, ${Math.round(tempNow)}°F<small>${f[0].toUpperCase() + f.slice(1)}</small>`;
}
$('weather').onchange = (e) => { if (!wxFree()) return; cfg.weather = e.target.value; save(); if (cfg.weather === 'blizzard') toast('Blizzard', S.mode === 'peaceful' ? 'a whiteout: you can hardly see, but nothing costs you' : 'a whiteout: slow, bitter cold, and it drains you without warm layers', 6); else if (cfg.weather === 'snow') toast('Snowing', 'new snow settles on the trail', 4); };
$('dayLen').onchange = (e) => { if (!clockFree()) return; cfg.dayLen = +e.target.value; save(); };
$('hpd').onchange = (e) => { cfg.hpd = +e.target.value; save(); };
$('time').oninput = (e) => { if (!clockFree()) return; S.hour = +e.target.value; $('clockLabel').textContent = clockText(S.hour); };
$('packBtn').onclick = () => { closeAll(); trail.packSheet(); };
$('chips').onclick = (e) => { if (e.target.closest('.meters') && mode === 'hike' && started) $('packBtn').click(); };
$('photoBtn').onclick = () => (Gear.canShoot(S) ? trail.snapshot() : Gear.has(S, 'phone') ? toast('📱 Your phone is dead', 'charge it from a power bank (🎒) or in town', 4) : toast('No camera in your pack', 'add a phone or camera from 🎒', 4));
$('selfieBtn').onclick = () => { closeAll(); if (mode !== 'hike' || !started || beastNow() || watchNow()) return toast('Not right now', 'stand still on the trail first', 3); trail.selfie(''); }; $('ukeBtn').onclick = () => { closeAll(); field.uke(); };
$('journalBtn').onclick = () => { closeAll(); trail.journal(); };
$('boardBtn').onclick = openLeaderboard; const pickTrail = () => { const was = walking; setWalking(false); trailMenu({ here: 'at', save: () => { if (started) save(); }, close: () => { if (was) setWalking(true); } }); };      // from the title, the menu, the map or the plan sheet; whatever was open is still there if you stay
$('trailsBtn').onclick = pickTrail; document.addEventListener('click', (e) => { if (e.target.closest?.('[data-trails]')) pickTrail(); if (e.target.closest?.('[data-backup]')) backupHiker(); });
// save the hiker and every hike as a code or a file, or load one (src/backup.js)
const backupHiker = () => { const was = walking; closeAll(); setWalking(false); openBackup({ link, save: () => { if (started) save(); }, freeze: (v = true) => { frozen = v; }, close: () => { if (was) setWalking(true); } }); };
if (PREVIEW) document.querySelectorAll('[data-backup]').forEach((b) => b.remove());
$('festBtn').onclick = () => { closeAll(); trail.fest.open(); };
$('festMenu').onclick = () => { closeAll(); if (mode !== 'hike') return toast('Finish what you are doing first', 'then open the menu again', 4); if (trail.fest.here()) trail.fest.open(); else if (guideOk()) { roam = null; document.body.classList.remove('roam'); trail.fest.visit(); } };
$('planBtn').onclick = () => { closeAll(); trail.planner(); };
const paintSound = () => { const v = Math.round(audio.vol * 100); $('sound').textContent = audio.on ? '🔊 Sound: on' : '🔇 Sound: off'; $('vol').value = v; $('volLabel').textContent = audio.on ? v + '%' : 'off'; };
$('sound').onclick = () => { audio.start(); audio.toggle(); paintSound(); }; $('vol').oninput = (e) => { audio.start(); audio.volume(e.target.value / 100); paintSound(); }; paintSound(); addEventListener('storage', (e) => { if (e.key === 'trails-sound') paintSound(); });
function toggleFull() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
}
if (!TRAILER) makeFullBtn(toggleFull);
$('full').onclick = toggleFull;
let restartArm = 0;
$('restart').onclick = () => {
  if (performance.now() - restartArm > 4000) { restartArm = performance.now(); $('restart').innerHTML = '<i>⚠️</i>Tap again to erase this hike'; return; }
  const kept = { gear: S.gear, custom: S.custom, waterCap: S.waterCap, gearFx: S.gearFx, look: S.look, lookT: S.lookT, ownHiker: S.ownHiker, secs: S.secs };
  forgetHome(); S = Object.assign(fresh(), kept); setWalking(false); $('restart').innerHTML = '<i>↺</i>Start a new hike'; closeAll(); camp = null; mode = 'hike'; noRoam(); $('fade').style.opacity = 0; show('camp', false); show('arrive', false); $('bottom').style.visibility = ''; rebase(); warm();
  trail.setup(() => { noRoam(); advance.st = D.stateAt(mile()); heading = dirAt(S.s); rebase(); warm(); drawProfile.dirty = true; save(); }, { lockMode: null });
};
// Go to any mile: a Peaceful Walk moves for good (anymile.js keeps the books); on a scouting trip or as an animal only the visit moves
const anyMile = () => {
  closeAll(); if (!guideOk() || !started) return; setWalking(false);
  openAnyMile({ box: $('anyBox'), mile, visiting: !!S.visit, back: () => (!S.visit && Number.isFinite(S.tpFrom) && Math.abs(S.tpFrom - mile()) > 0.1 ? S.tpFrom : null),
    places: () => [...D.META.landmarks.map(([m, n]) => [m, n]), ...SHELTERS.map((h) => [h.m, h.n]), ...trail.points.filter((q) => q.kind === 'town').map((q) => [q.m, q.name])], go: goMile });
  show('anyBox');
};
function goMile(mi) {
  if (camp || S.fest || (mode !== 'hike' && mode !== 'arrive')) { toast('Finish up here first', 'then go anywhere you like', 5); return false; }
  const to = clamp(mi * D.MI, 0, D.TOTAL_M), label = `mile ${mi.toFixed(1)}`;
  if (S.visit && !S.visit.beast && !S.visit.watch) return hikers.visit(to, label, null, true);
  closeAll(); if (!S.visit) { moveHike(S, to / D.MI); trail.note(`Jumped to ${label}.`); }
  settle(); jump(to); save(); hud(); toast(`Mile ${mi.toFixed(1)}`, `${D.stateAt(mile())} · ${Math.round(D.eleAt(S.s) * 3.28084).toLocaleString()} ft`, 5); return true;
}
$('anyBtn').onclick = anyMile;
$('guideBtn').onclick = () => {
  closeAll(); if (!guideOk()) return; show('guide');
  $('guideList').innerHTML = SHELTERS.map((h, i) => `<button data-i="${i}"><span>${S.visited.includes(h.m) ? '✓ ' : ''}${h.n} <small>${D.stateAt(h.m)}</small></span><b>mi ${h.m.toFixed(1)}</b></button>`).join('');
  const i = Math.max(0, SHELTERS.findIndex((h) => h.m * D.MI > S.s));
  $('guideList').children[i]?.scrollIntoView({ block: 'center' });
};
$('guideList').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const h = SHELTERS[+b.dataset.i];
  hikers.visit(clamp(h.m * D.MI - 32 * dir(), 0, D.TOTAL_M), h.n, null, true);      // a scouting trip: never moves the real hike
};
function jump(s) { ease.skip(1); setWalking(false); noRoam(); S.s = s; yawOff = pitchOff = 0; advance.st = D.stateAt(mile()); rebase(); warm(); drawProfile.dirty = true; }

// developer mode: move anywhere without hiking there
function settle() {                                   // drop whatever stop we were in
  show('arrive', false); show('camp', false); $('bottom').style.visibility = ''; $('fade').style.opacity = 0; camp = null; mode = 'hike';
}
function devGo(mi) {
  if (camp) { toast('At camp', 'finish up here first', 3); return false; }
  const was = walking, sh = SHELTERS.find((h) => (h.m - mi) * dir() > -0.01);
  if (sh) delete S.done[sh.m];
  settle(); jump(clamp(mi * D.MI, 0, D.TOTAL_M)); setWalking(was); save(); hud(); return true;
}
function devRestore(json) {
  if (camp) { toast('At camp', 'finish up here first', 3); return false; }
  const settings = { gear: S.gear, custom: S.custom, waterCap: S.waterCap, gearFx: S.gearFx, look: S.look, lookT: S.lookT, ownHiker: S.ownHiker };
  S = Object.assign(fresh(), JSON.parse(json), settings); settle(); jump(S.s); save(); hud(); return true;
}

// look around by dragging; in third person, wheel or pinch to move the camera in and out
let drag = null, dragPan = false;
const tpan = (dx, dy) => {                                       // slide the town camera over the ground (screen right / forward)
  const fw = new THREE.Vector3(); camera.getWorldDirection(fw); fw.y = 0; if (fw.lengthSq() < 1e-6) return; fw.normalize();
  const k = 0.0016 * Math.max(3, camera.position.distanceTo(tcam.at || camera.position)) * 1.0;
  tcam.px = clamp(tcam.px + (-fw.z * -dx + fw.x * dy) * k, -70, 70); tcam.pz = clamp(tcam.pz + (fw.x * -dx + fw.z * dy) * k, -70, 70);
};
// at camp you look at the whole place from outside: drag goes round it, two fingers (or the wheel) go nearer and further
const ccam = { zoom: 1, of: null, k: 0.25 };
// crawled in for the night at a camp of your own: in the bag, not on the log. On a zero day you are up and about till dark
let abed = false; const tucked = () => mode === 'camp' && camp?.type === 'sleep' && !!active?.wild && !(camp.zero && ATM.uNight.value < 0.5);
const atCamp = () => !!active && (mode === 'camp' || (mode === 'arrive' && !!active.wild)) && !townWalk && !bathSpot;
const zoomCam = (k) => { if (atCamp()) ccam.zoom = clamp(ccam.zoom * k, 0.3, 2.2); else cfg.camDist = clamp(cfg.camDist * k, 1.4, mode === 'arrive' ? 14 : 8); };
function campOrbit() {
  if (active.orbit) return active.orbit; const a = active.views.arrive.at, f = active.fire.position.clone(); if (active.fire.parent && active.fire.parent !== scene) active.fire.parent.localToWorld(f);
  const c = { x: (a.x + f.x) / 2, z: (a.z + f.z) / 2 }; c.y = groundH(c.x, c.z) + 1.1; const yaw = Math.atan2(f.x - a.x, f.z - a.z) + 0.42;
  return (active.orbit = { c, hw: Math.max(3.6, (active.dims?.W2 || 5) / 2 + 1.4), yaw, f });
}
// your own place at a shelter's fire, clear of whoever is sitting there
function campSeat() {
  const o = campOrbit(); if (!o.f) return null; if (o.seat) return o.seat; let b = null, bq = -1; const G2 = active.social?.group, L = [...(active.social?.places() || [])]; G2?.children.forEach((q) => { if (q.position.x || q.position.z) L.push(q.position); });
  for (let i = 0; i < 16; i++) { const a = o.yaw + (i - 7.5) * 0.24, x = o.f.x + Math.sin(a) * 1.9, z = o.f.z + Math.cos(a) * 1.9, q = Math.min(2, ...L.map((p) => Math.hypot(p.x - x, p.z - z))) - Math.abs(Math.abs(i - 7.5) - 5) * 0.06; if (q > bq) { bq = q; b = { x, z, yaw: Math.atan2(o.f.x - x, o.f.z - z) }; } }
  b.y = groundH(b.x, b.z); const a = active, log = seatLog(scene, b, player?.height || 1.75), d0 = a.dispose; a.dispose = function () { log.dispose(); return d0.apply(this, arguments); }; active.social?.clearOf(b); return (o.seat = b);
}
function campCam() {
  const o = campOrbit(), asp = innerWidth / innerHeight, half = Math.tan((innerWidth < innerHeight ? 76 : 62) * Math.PI / 360); if (ccam.of !== active) { ccam.of = active; ccam.zoom = 1; ccam.k = -1; yawOff = pitchOff = 0; }
  const pan = $(mode === 'camp' ? 'camp' : 'arrive'), pk = Math.min(0.5, (pan.offsetHeight || 0) / innerHeight); ccam.k = ccam.k < 0 ? pk : lerp(ccam.k, pk, 0.08);          // how much of the screen the panel takes
  const D0 = clamp(o.hw / (half * Math.min(1, asp)), 5.5, 13) * (1.12 + 0.55 * ccam.k) * ccam.zoom, yaw = o.yaw + yawOff, el = clamp(0.36 - pitchOff, 0.04, 1.35), ce = Math.cos(el), x = o.c.x + Math.sin(yaw) * ce * D0, z = o.c.z + Math.cos(yaw) * ce * D0;
  let y = o.c.y + Math.sin(el) * D0; const w = waterAt(x, z); y = Math.max(y, groundH(x, z) + 0.6, w.depth > 0.1 ? w.y + 0.4 : -1e9);
  for (const q of [0.3, 0.55, 0.8]) { const g = groundH(o.c.x + (x - o.c.x) * q, o.c.z + (z - o.c.z) * q) + 0.35; y = Math.max(y, o.c.y + (g - o.c.y) / q); }          // over a rise in the ground, not through it
  camera.position.set(x, y, z); camera.lookAt(o.c.x, o.c.y, o.c.z); camera.rotateX(-Math.atan(ccam.k * half));          // in the middle of what the panel leaves free
}
const touches = new Map();
// Phones do not always tell the page that a finger was lifted (iPhones above all: a swipe from the edge, a notification). One forgotten finger and the next single
// finger counts as the second of two: it zooms instead of turning the view. So the fingers are counted afresh from what the screen itself reports.
for (const ev of ['touchstart', 'touchend', 'touchcancel']) addEventListener(ev, (e) => {
  if (!e.touches.length) { touches.clear(); stickOff(); return; }
  const n = [...e.touches].filter((q) => q.target === $('view')).length - (stick.id !== null && stick.view ? 1 : 0); while (touches.size > Math.max(0, n)) touches.delete(touches.keys().next().value);
}, { capture: true, passive: true });
addEventListener('blur', () => touches.clear()); for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });      // Safari's own page zoom, which ignores the viewport line
$('view').addEventListener('wheel', (e) => { lastInput = t; if (inTown()) { tcam.zoom = clamp(tcam.zoom * Math.exp(e.deltaY * 0.001), 0.15, 3); e.preventDefault(); return; } zoomCam(Math.exp(e.deltaY * 0.001)); e.preventDefault(); }, { passive: false });
$('view').addEventListener('contextmenu', (e) => e.preventDefault());
$('view').addEventListener('pointerdown', (e) => { lastInput = t; if (e.isPrimary) touches.clear(); touches.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; dragPan = e.button === 2 || e.button === 1 || e.shiftKey; $('view').setPointerCapture(e.pointerId); audio.start(); });
$('view').addEventListener('pointermove', (e) => {
  if (touches.size === 2 && touches.has(e.pointerId)) {
    const [a, b] = [...touches.values()], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]);
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    const [c, d] = [...touches.values()], d1 = Math.hypot(c[0] - d[0], c[1] - d[1]);
    if (inTown()) {
      if (d0 > 0 && d1 > 0) tcam.zoom = clamp(tcam.zoom * d0 / d1, 0.15, 3);
      tpan(((c[0] + d[0]) - (a[0] + b[0])) / 2, ((c[1] + d[1]) - (a[1] + b[1])) / 2);   // two fingers also slide the view
      drag = null; return;
    }
    if (d0 > 0 && d1 > 0) zoomCam(d0 / d1);
    drag = null; return;
  }
  if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (!drag || (e.pointerType === 'touch' && !touches.has(e.pointerId))) return;
  if (dragPan && inTown()) { tpan(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; return; }
  lastInput = t; yawOff -= (e.clientX - drag[0]) * 0.0048; pitchOff = clamp(pitchOff - (e.clientY - drag[1]) * 0.0035, -0.9, atCamp() ? 0.32 : 0.9);
  drag = [e.clientX, e.clientY];
});
let tapDown = null; const ray = new THREE.Raycaster();
$('view').addEventListener('pointerdown', (e) => { tapDown = { x: e.clientX, y: e.clientY, t: performance.now(), n: touches.size }; });
$('view').addEventListener('pointerup', (e) => {
  touches.delete(e.pointerId); drag = touches.size === 1 ? [...touches.values()][0] : null; dragPan = false;
  // a quick tap on the shelter sign opens the shelter menu (sleep, cook, logbook...)
  const td = tapDown; tapDown = null;
  if (clean) {
    if (!td || td.n > 1 || performance.now() - td.t > 450 || Math.hypot(e.clientX - td.x, e.clientY - td.y) > 10) return;
    if (cleanTap) return setClean(false);
    cleanTap = setTimeout(() => { cleanTap = 0; if (clean && mode === 'hike') setWalking(!walking); }, 300); return;
  }
  if (!td || td.n > 1 || mode !== 'hike' || !started || performance.now() - td.t > 450 || Math.hypot(e.clientX - td.x, e.clientY - td.y) > 10) return;
  const r = $('view').getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  if (hikers?.tap(ray)) return;
  if (flight.air) return tapBranch(e.clientX, e.clientY);
  {                                                              // an animal under the finger (generous: they are small on a phone)
    const v = new THREE.Vector3(), near = (p, up, far) => { if (Math.hypot(p.x - P.x, p.z - P.z) > far) return false; v.set(p.x, p.y + up, p.z).project(camera); return Math.abs(v.z) < 1 && Math.hypot(e.clientX - (v.x + 1) / 2 * r.width - r.left, e.clientY - (1 - v.y) / 2 * r.height - r.top) < Math.max(38, r.height * 0.055); };
    if (!beastNow() && !watchNow() && !roam) { { const w = passers?.live.find((q) => q.star && near(q.p.group.position, 1, 30)); if (w) return isSpoon(w.star) ? trail.spoonman(w) : trail.dixie(w); } if (trail.moments.tapFriend(near)) return; if (trail.tapWild(near)) return; const a = smallWild?.live.find((q) => q.mode !== 'climb' && near(q.c.group.position, 0.08, 15)); if (a) { setWalking(false); return trail.meet(a.kind, KINDS[a.kind], () => { a.mode = 'go'; }); } }
  }
  { const te = trail.tapTown(ray); if (te) return trail.openTown(te); }          // tap a shop or the depot to open its menus
  if (!active?.post) return;
  { const v = active.post.position.clone(); v.y += 1.3; v.project(camera);   // generous: a sign is small on a phone screen
    const px = (v.x + 1) / 2 * r.width + r.left, py = (1 - v.y) / 2 * r.height + r.top;
    if (v.z < 1 && v.z > -1 && Math.hypot(e.clientX - px, e.clientY - py) < Math.max(44, r.height * 0.07) && camera.position.distanceTo(active.post.position) < 80) return arrive(); }
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  active.post.updateMatrixWorld(true);
  if (ray.intersectObject(active.post, true).length) arrive();
});
$('view').addEventListener('pointercancel', (e) => { touches.delete(e.pointerId); drag = null; });
$('view').addEventListener('dblclick', () => { if (!clean) yawOff = pitchOff = 0; });
// Clean screen for filming (owner or developer only): nothing but the trail. Tap = walk or stop, drag = look, pinch = zoom, double tap (or H, Esc) = controls back.
// Nothing stops the hike meanwhile; if something does need an answer (a fall, a collapse), the controls come back by themselves.
const mayClean = () => isOwner() || !$('devBtn').classList.contains('hidden');
function setClean(on) {
  if (on && (!mayClean() || !started)) return; if (!!clean === !!on) return; clearTimeout(cleanTap); cleanTap = 0;
  if (on) { closeAll(); clean = { mode }; document.body.classList.add('clean'); $('cleanTip').classList.remove('gone'); setTimeout(() => $('cleanTip').classList.add('gone'), 2600); }
  else { clean = null; document.body.classList.remove('clean'); }
}
// a tap on a tree while you are a bird: fly to the branch nearest to the finger
function tapBranch(cx, cy) {
  if (!flight.air) return; const r = $('view').getBoundingClientRect(), v = new THREE.Vector3(), F = flight.F, big = KINDS[F.kind].h > 0.4; let b = null, bs = 1e9;
  for (const p of world.perches(F.x, F.z, 95)) { if (big && p.r < 0.022 && !p.top) continue; const d = Math.hypot(p.x - F.x, p.y - F.y, p.z - F.z); if (d < 1.5) continue; v.set(p.x, p.y, p.z).project(camera); if (Math.abs(v.z) >= 1) continue; const px = Math.hypot(cx - (v.x + 1) / 2 * r.width - r.left, cy - (1 - v.y) / 2 * r.height - r.top), s = px + d * 0.35; if (px < Math.max(46, r.height * 0.07) && s < bs) { bs = s; b = p; } }
  if (b) { if (flight.perched) flight.launch(beastNow()); roam.auto = false; flight.land(b); }
}
const cleanCheck = () => { if (clean && mode !== clean.mode) { if (['event', 'arrive', 'camp'].includes(mode)) setClean(false); else clean.mode = mode; } };
$('cleanBtn').onclick = $('devClean').onclick = () => setClean(true);
const keys = {};
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  keys[e.code] = true; if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') lastInput = t;
  if (flight.air && ['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) { e.preventDefault(); if (e.repeat) return; if (flight.perched && e.code !== 'KeyS' && e.code !== 'ArrowDown') takeOff(); else if (e.code === 'Space') flight.land(); return; }
  if (e.code === 'KeyJ' && !e.repeat) { if (birdNow()) return takeOff(); hop(); }
  if ((e.code === 'KeyW' || e.code === 'Space' || e.code === 'ArrowUp') && !e.repeat) { e.preventDefault(); audio.start(); setWalking(!walking); }
  if ((e.code === 'KeyS' || e.code === 'ArrowDown') && !e.repeat) { e.preventDefault(); turnAround(); }
  if (e.code === 'KeyH' && !e.repeat && mayClean()) setClean(!clean); if (e.code === 'Escape' && clean) return setClean(false);
  if (e.code === 'KeyF') toggleFull(); if (e.code === 'KeyT' && !e.repeat && mode === 'hike' && hikers?.chat.open()) { keys[e.code] = false; e.preventDefault(); return; }
  if (e.code === 'KeyU' && !e.repeat && mode === 'hike') field.uke();
  if (e.code === 'KeyV' && !e.repeat) setView(cfg.view === 'third' ? 'first' : 'third');
  if (flight.flying && (e.code === 'KeyR' || e.code === 'ShiftLeft' || e.code === 'ShiftRight')) { if (!e.repeat) { if (e.code === 'KeyR') flyDo('boost'); else flight.boost(1); } return; }
  if ((e.code === 'KeyR' || e.code === 'ShiftLeft') && !e.repeat && mode === 'hike') { setRunning(!running); if (running && !walking) setWalking(true); }
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Escape') closeAll();
});
addEventListener('keyup', (e) => keys[e.code] = false);

/* ---------- elevation profile ---------- */
function drawProfile() {
  const c = $('profile'), w = c.clientWidth, h = c.clientHeight, pr = Math.min(2, devicePixelRatio || 1);
  if (!w) return;
  if (c.width !== Math.round(w * pr) || c.height !== Math.round(h * pr)) { c.width = Math.round(w * pr); c.height = Math.round(h * pr); }
  const g = c.getContext('2d'); g.setTransform(pr, 0, 0, pr, 0, 0); g.clearRect(0, 0, w, h);
  const big = h > 55, fs = big ? 13 : 11.5; g.fillStyle = 'rgba(10,18,13,.86)'; g.beginPath(); g.roundRect(0, 0, w, h, 10); g.fill(); g.save(); g.clip();
  const a = S.s - 1 * D.MI * dir(), b = S.s + 6 * D.MI * dir(), N = 140, ys = [];
  for (let i = 0; i <= N; i++) { const s = a + (b - a) * i / N; ys.push(D.eleAt(clamp(s, 0, D.TOTAL_M))); }
  let lo = Math.min(...ys), hi = Math.max(...ys); const pad = Math.max(0, 180 - (hi - lo)) / 2; lo -= pad; hi += pad;
  const X = (s) => (s - a) / (b - a) * w, Y = (e) => h - 6 - (e - lo) / (hi - lo) * (h - fs - 14);
  g.beginPath(); g.moveTo(0, h);
  ys.forEach((e, i) => g.lineTo(i / N * w, Y(e))); g.lineTo(w, h); g.closePath();
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(176,196,92,1)'); gr.addColorStop(1, 'rgba(74,108,52,.95)'); g.fillStyle = gr; g.fill();
  g.beginPath(); ys.forEach((e, i) => g.lineTo(i / N * w, Y(e))); g.strokeStyle = '#f0f4c4'; g.lineWidth = big ? 2 : 1.6; g.stroke(); g.restore();
  g.font = `600 ${fs}px system-ui`; g.fillStyle = '#f3efe2';
  for (const sh of SHELTERS) {
    const s = sh.m * D.MI; if ((s - a) / (b - a) < 0 || (s - a) / (b - a) > 1) continue;
    const x = X(s), y = Y(D.eleAt(s));
    g.fillStyle = '#ffd36a'; g.beginPath(); g.moveTo(x - 5, y - 2); g.lineTo(x, y - 11); g.lineTo(x + 5, y - 2); g.closePath(); g.strokeStyle = '#1a2415'; g.lineWidth = 2; g.stroke(); g.fill();
  }
  g.fillStyle = '#ff6a4a'; g.beginPath(); g.arc(X(S.s), Y(D.eleAt(S.s)), big ? 6 : 5, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 2; g.fill(); g.stroke();
  g.fillStyle = '#fffbe9'; g.textAlign = 'left'; g.fillText(say(`${Math.round(hi * 3.28084).toLocaleString()} ft`), 7, fs + 2);
  g.textAlign = 'right'; g.fillText(metric() ? 'next 10 km →' : 'next 6 miles →', w - 7, fs + 2);
}

// FKT clock: moving time plus every stop, against the records
const REC_SUP = 40 + 18 / 24 + 5 / 1440, REC_UNS = 54 + 7 / 24 + 48 / 1440;
const fmtDH = (h) => `${Math.floor(h / 24)}d ${Math.floor(h % 24)}h ${String(Math.floor((h % 1) * 60)).padStart(2, '0')}m`;
const fktHours = () => S.hikerSec / 3600 + (S.fktStop || 0);
function fktLine() {
  const h = fktHours(), sc = secOf(S), c0 = sc?.base?.fkt || 0, prog = trail.prog() / goalOf(S, D.META.total), pace = prog > 0.002 ? (h - c0) / prog : 0;
  if (sc) return `⏱ ${fmtDH(h - c0)}${pace ? ` · on pace for ${fmtDH(pace)}` : ''}`;
  return `⏱ ${fmtDH(h)}${pace ? ` · on pace for ${(pace / 24).toFixed(1)} d (record ${REC_SUP.toFixed(1)} d)` : ''}`;
}
// the little bars at the bottom: how everything stands, before it is too late (owner's wish, 2026-12-29). [icon, name, number shown, how full 0-100, warn, alarm, up = a full bar is the bad one]
function meters() {
  const real = S.mode !== 'peaceful', cap = U.cap(S) || 1, fed = clamp(100 - U.hunger(S) * 50, 0, 100), stove = Gear.has(S, 'stove') && S.gear.stove.v !== 'wood';
  const L = [...(real ? [['⚡', 'Energy', S.energy, S.energy, 55, 30], ['🍽️', 'Fed', fed, fed, 50, 20], ['🥪', 'Food bag, pounds', S.food.toFixed(1), S.food / 8 * 100, 40, 19], ['💧', 'Water, liters', S.water.toFixed(1), S.water / cap * 100, 45, 23], ['🦶', 'Feet', 100 - S.blisters, 100 - S.blisters, 75, 55]] : []),
    ['🚻', 'Bladder', S.pee, S.pee, 60, 85, 1], ['💩', 'Bowels', S.poo, S.poo, 55, 85, 1],
    ...(real && Gear.has(S, 'phone') ? [['📱', 'Phone battery', S.batt, S.batt, 40, 20]] : []), ...(real && stove ? [['🔥', 'Stove fuel', S.fuel, S.fuel, 35, 15]] : [])];
  const txt = (v) => (typeof v === 'string' ? v : String(Math.round(v)));
  return `<div class="meters" title="Tap for your pack">${L.map(([i, n, v, f, w, a, up]) => { const p = clamp(f, 0, 100), c = up ? (p >= a ? 'bad' : p >= w ? 'mid' : '') : p <= a ? 'bad' : p <= w ? 'mid' : ''; return `<div class="mt ${c}" role="img" aria-label="${n} ${txt(v)}"><b><i>${i}</i>${txt(v)}</b><u><s style="width:${Math.max(p, 3).toFixed(0)}%"></s></u></div>`; }).join('')}${real ? `<div class="mt" role="img" aria-label="Pack weight"><b><i>🎒</i>${(U.weight(S) * per('lb')).toFixed(0)}</b><u class="no"></u></div>` : ''}</div>`;
}
const lampBtn = lampButton({ state: () => field.lampState(), press: () => field.lampPress() });
function hud() {
  settleBody(); lampBtn.paint();
  $('festBtn').classList.toggle('hidden', !(started && mode === 'hike' && trail.fest.here()));
  $('steer').style.visibility = mode === 'hike' && started ? '' : 'hidden'; $('roadBtn').classList.toggle('hidden', !(mode === 'hike' && started && !flight.air && !watchNow() && trail.roadHere())); $('waterBtn').classList.toggle('hidden', !breaks.passing(waterNow())); $('lunchBtn').classList.toggle('hidden', !(mode === 'hike' && started && !beastNow() && !watchNow() && !swimOn && wade.depth <= 0.12)); $('jumpBtn').classList.toggle('hidden', !(mode === 'hike' && started && wade.depth > 0.06 && !beastNow())); $('tentBtn').classList.toggle('hidden', !(mode === 'hike' && started && !beastNow() && !watchNow() && !swimOn)); $('birdGo').classList.toggle('hidden', !(mode === 'hike' && started && !beastNow() && !watchNow() && (isDonor() || isOwner()))); hikers?.paintQuick($('lastBeast'), mode === 'hike' && started); $('bathBtn').style.visibility = beastNow() || watchNow() ? 'hidden' : ''; $('townBtn').classList.toggle('hidden', !(mode === 'hike' && started && !roam && !beastNow() && trail.townHere()));
  trail.refresh();
  const m = mile(), d = dir(), ft = Math.round(D.eleAt(S.s) * 3.28084), g = D.gradeAt(S.s) * d * 100;
  const total = goalOf(S, D.META.total), prog = Math.min(total, trail.prog()), [lo0] = boundsOf(S, total), toEnd = sect.left(mile(), dir());
  $('mile').innerHTML = `${(m * per('mi')).toFixed(2)} <small>${unit('mi')} ${d > 0 ? '▲N' : '▼S'}</small>`;
  const e = estimates(S, prog, cfg.hpd);
  $('right').innerHTML = `${ft.toLocaleString()} ft · ${g >= 0.5 ? '↗' : g <= -0.5 ? '↘' : '→'} ${Math.abs(g).toFixed(0)}%<br>Day ${trail.day()} · ${J.fmtDate(trail.date())} · ${clockText(S.hour)}<br>${skyWord()[0]} ${Math.round(tempNow)}°F · ${J.seasonName(seasonNow)} · ${D.stateAt(m)}<br>${inDamascus(m) ? 'Trail Town USA' : BIOME_NAME[lastBio] || ''}${S.type === 'fkt' ? '<br>' + fktLine() : ''}`;
  const [from, to] = J.doneSpan(S, m, total);
  $('fill').style.left = ((from - lo0) / total * 100).toFixed(3) + '%';
  $('fill').style.width = ((to - from) / total * 100).toFixed(3) + '%';
  $('pct').textContent = (prog / total * 100).toFixed(2) + '%';
  const nx = shelterAhead(-4), a = trail.ahead();
  if (roam) { const n = nearest(roam.x, roam.z, 400); $('next').innerHTML = `🌲 Off the trail · ${n ? Math.round(n.d) + ' m' : farOut ? (farOut / D.MI).toFixed(1) + ' mi' : '? m'} from the white blazes${S.buzz >= 2 ? ' · 🍺 ' + (S.buzz >= 5 ? 'drunk' : 'buzzed') : ''}`; } else
  $('next').innerHTML = (toEnd && (!nx || Math.abs(nx.m - m) > toEnd.mi) ? `${toEnd.text} in <b>${toEnd.mi.toFixed(1)} mi</b>` : nx ? `⛺ ${nx.n} in <b>${Math.abs(nx.m - m).toFixed(1)} mi</b>` : d > 0 ? '🏔️ Katahdin ahead' : '🏁 Springer ahead') +
    `${a.water && S.mode !== 'peaceful' ? ` · 💧 ${a.water.mi.toFixed(1)} mi` : ''}${a.town ? ` · 🏘️ ${a.town.name} ${a.town.mi.toFixed(a.town.mi < 10 ? 1 : 0)} mi` : ''}`;
  const boozeChip = beastNow() ? '' : field.chip() + breaks.chip() + (S.buzz >= 0.5 ? `<span${S.buzz >= 5 ? ' class="low"' : ''}>🍺 ${S.buzz >= 5 ? 'drunk' : S.buzz >= 2 ? 'buzzed' : 'relaxed'}</span>` : S.hang > 0 ? '<span class="low">🤕 hangover</span>' : '');
  $('chips').innerHTML = (boozeChip ? `<div class="stat">${boozeChip}</div>` : '') + (beastNow() ? '' : meters());
  drawProfile();
}

/* ---------- regional colour grading: mile, tint rgb, saturation, contrast ---------- */
const GRADES = [
  [0, 1.02, 1.01, 0.97, 1.02, 1.0], [60, 1.0, 1.01, 0.99, 1.0, 1.0], [195, 0.97, 1.0, 1.05, 0.95, 0.97], [275, 0.98, 1.01, 1.03, 0.98, 0.99],
  [450, 1.02, 1.01, 0.97, 1.03, 1.0], [650, 1.04, 1.0, 0.94, 1.06, 1.02], [1000, 1.0, 1.0, 0.99, 1.0, 1.0], [1300, 0.99, 1.01, 0.99, 1.0, 1.0],
  [1500, 0.98, 1.03, 0.99, 1.04, 1.01], [1750, 0.98, 1.02, 1.01, 1.02, 1.03], [1830, 0.96, 1.0, 1.05, 0.96, 1.09], [1900, 0.95, 1.02, 1.03, 1.0, 1.05], [2198, 0.96, 1.02, 1.03, 1.02, 1.05]
];
const gradeNow = [1, 1, 1, 1, 1];
function gradeAt(m, out) {
  let i = 0; while (i < GRADES.length - 2 && m > GRADES[i + 1][0]) i++;
  const a = GRADES[i], b = GRADES[i + 1], k = clamp((m - a[0]) / (b[0] - a[0]), 0, 1);
  for (let j = 0; j < 5; j++) out[j] = lerp(a[j + 1], b[j + 1], k);
}

/* ---------- cinematic camera: after a quiet spell the camera drifts through slow film shots of your hiker ---------- */
let lastInput = 0, cineK = 0, cineShot = -1, cineT = 0, cineDur = 9, cineSide = 1, cineFov = 62, cineFocus = 4, sweatNow = 0, dressT = 0, ridgeT = 0, ridgeDrop = 0, invNow = 0, lensNow = 0;
const cinePos = new THREE.Vector3(), cineLook = new THREE.Vector3(), cineTgt = new THREE.Vector3(), cineLookT = new THREE.Vector3(), cineQ = new THREE.Quaternion(), userQ = new THREE.Quaternion(), userPos = new THREE.Vector3(), cineM = new THREE.Matrix4(), UPV = new THREE.Vector3(0, 1, 0);
const headV = new THREE.Vector3(), headD = new THREE.Vector3(), FORCE = {};
// every shot stays inside the cleared corridor along the trail (about 1 m either side, 1 to 2.8 m up), so no branch gets in the lens.
// each is [lens fov, u => [metres along the trail (+ ahead of you), metres to the side, metres above the ground]]
const SHOTS = [
  [50, (u) => [7 - 3.5 * u, 0.4, 1.1 + 0.3 * u]],         // low front dolly, the hiker walks toward the camera
  [55, (u) => [-5.5 + 2 * u, 0.5, 1.9 + 0.5 * u]],        // high follow from behind
  [30, (u) => [14 - 4 * u, 0, 1.6]],                      // long lens from ahead, the forest stacked up behind him
  [30, (u) => [-12 + 3 * u, 0.2, 1.7]],                   // long lens from behind
  [40, (u) => [2.5 - 5 * u, 0.95, 1.0 + 0.2 * u]],        // close pass along his side
  [45, (u) => [5 - 1.5 * u, -0.5 + u, 0.95]]              // low hero angle looking up the trail
];
const cineP = {};
let expoNow = -1;

/* ---------- frame ---------- */
let noRender = false;
let t = 0, last = performance.now(), fogNow = 0;
function frame(now) {
  if (!TEST) requestAnimationFrame(frame);
  const raw = Math.min(0.5, Math.max(0, (now - last) / 1000)), dt = Math.min(0.1, raw); last = now; t += dt;
  trailer?.tick();
  watchPerf(raw);
  step(dt);
}
// everybody a driver has to look out for: you, your pet, passing hikers, partners and other players
function lookOut(dt) {
  const L = [], add = (g) => g && L.push({ k: g, x: g.position.x, y: g.position.y, z: g.position.z });
  if (started && !watchNow() && !flight.air) { if (player?.group.visible) add(player.group); else L.push({ k: P, x: P.x, y: groundH(P.x, P.z), z: P.z }); }
  if (dog?.root.visible) { const q = started && besideCar(dog.x, dog.z); if (q) { [dog.x, dog.z] = q; dog.root.position.x = q[0]; dog.root.position.z = q[1]; } add(dog.root); } for (const w of passers?.live || []) add(w.p.group); for (const g of trail.moments.folk()) add(g); for (const g of hikers?.spots?.() || []) add(g);
  onFoot(dt, L);
}
const carNear = (dt) => { const a = roam ? roam.yaw : heading; return !flight.air && carInWay(dt, P.x, P.z, -Math.sin(a), -Math.cos(a)); };
function step(dt) {
  if (started && !S.visit && !S.fest && !TRAILER && (!TEST || window.__days)) countDays(S, J.milesDay(S, mile(), D.META.total), D.MI, mode === 'hike');
  cleanCheck(); if ((landT += dt) > 1) { landT = 0; fetchLand(); }
  drinkTick(); needsTick(); bathTick(dt);
  if ((privyT += dt) > 0.5) { privyT = 0; privyTick(); }
  if (mode === 'hike' && !fall) {
    const st = flight.air ? 0 : steerIn();
    if (st && !roam && started) startRoam(heading);
    if (roam) {
      if (st) { roam.yaw += st * dt * 1.5; roam.auto = false; roam.drunk = 0; lastInput = t; }
      else if (roam.auto) { const n = nearest(roam.x, roam.z, 400); if (n) { const w = Math.atan2(-(n.x - roam.x), -(n.z - roam.z)); roam.yaw += Math.atan2(Math.sin(w - roam.yaw), Math.cos(w - roam.yaw)) * Math.min(1, dt * 3); } }
      else if (roam.drunk > 0) { roam.drunk -= dt; roam.yaw += Math.sin(t * 0.8) * dt * 0.5; }
    }
  }
  flyTick(dt);
  if (mode === 'hike') {
    if (walking) advance(dt);
    else { curSpeed = 0; if (started) S.restSec += dt; }
    if (!walking && dayLen() && !clockHeld()) { const h = S.hour + dt * (clockFree() ? 1 : cfg.pace) * 24 / (dayLen() * 60); if (h >= 24) S.day++; S.hour = h % 24; }
  } else if (mode === 'camp') {
    camp.t += dt;
    if (camp.sleeping) {
      const k = Math.min(1, camp.t / (camp.zero ? 18 : 11)), before = S.hour; if (camp.zero) { const say = zeroLine(before, camp.zero.seed); if ($('campText').textContent !== say) $('campText').textContent = say; }
      S.hour = (camp.from + camp.hours * smooth(0, 1, k)) % 24;
      if (S.hour < before) S.day++;
      active.lit = k < 0.6;
      if (k >= 1) morning();
    }
  }
  glanceTick(dt);
  if (keys.ArrowLeft) yawOff += dt * 1.8;
  if (keys.ArrowRight) yawOff -= dt * 1.8;

  // where are we
  D.pathPos(S.s, P);
  keepLeft(dt);
  if (Math.hypot(P.x, P.z) > 3500 && !flight.air && !farOut || roam && Math.hypot(roam.x, roam.z) > 9000 && flight.mode !== 'land') { const away = flight.air || farOut; rebase(); if (away && roam) { P.x = roam.x; P.z = roam.z; world.update(P.x, P.z, S.s, 12); } else { D.pathPos(S.s, P); warm(); } }
  if (fall) { P.x = fall.x; P.z = fall.z; P.y = groundH(fall.x, fall.z); }
  else if (roam) { P.x = roam.x; P.z = roam.z; P.y = groundH(roam.x, roam.z); }
  else {                                               // on the trail: down the bank and over the stones of a creek, up onto a bridge deck
    const q = groundH(P.x, P.z) - P.y, off = Math.abs(q) < 0.13 ? 0 : q; stepOff = Math.abs(S.s - stepS) > 12 ? off : lerp(stepOff, off, 1 - Math.exp(-Math.min(dt, 0.1) * 9 * Math.max(1, cfg.pace || 1))); stepS = S.s; P.y += stepOff;
  }
  ensureShelter(); ensureSites();
  const ele = P.y, lat = D.latAt(S.s), m = mile();
  lastBio = ownBiome(m, D.eleAt(S.s), lat);
  world.update(P.x, P.z, S.s, QUALITY[cfg.quality].ultra ? 1 : 2);     // Ultra's chunks are bigger: stream one per frame so walking stays smooth

  // weather, season and light
  sunNow = trail.sun(); seasonNow = FORCE.season || trail.season(); lookWx(); tempNow = trail.temp(rainA);
  if (mode !== 'title') { snowA = lerp(snowA, snowNow(), Math.min(1, dt * 0.5)); blizA = lerp(blizA, blizNow(), Math.min(1, dt * 0.35)); cloudA = lerp(cloudA, WXN.sky, Math.min(1, dt * 0.4)); }
  if (snowA > 0.02 && wx() !== 'auto') tempNow = Math.min(tempNow, lerp(tempNow, 26 - 18 * blizA, snowA));        // snow means cold: about 26 F, and 8 F in a blizzard
  ATM.uFall.value = seasonNow.autumn; ATM.uFresh.value = seasonNow.fresh; ATM.uBare.value = seasonNow.bare; ATM.uBloom.value = seasonNow.bloom;
  world.setBare(seasonNow.bare);
  const freezing = tempNow < 33;
  { const falling = Math.max(snowA, freezing ? rainA : 0);                                   // new snow settles on the ground and slowly melts when it stops
    if (mode !== 'title') snowCover = clamp(snowCover + dt * (falling > 0.3 ? falling * (0.02 + 0.035 * blizA) : -(tempNow > 36 ? 0.004 : 0.0008)), 0, 1);
    ATM.uSnow.value = Math.max(seasonNow.snow, snowCover); }
  const dawn = Math.exp(-((S.hour - sunNow.rise - 0.7) ** 2) / 3);
  let fog = wx() === 'clear' || wx() === 'wet' ? 0 : wx() === 'rain' ? 0.3 : wx() === 'fog' ? 0.85 : clamp((noise2(m * 0.22, S.day * 3.7) - 0.55) * 3.2, 0, 1) * (lastBio === 'sprucefir' ? 1 : 0.7);
  if (wx() === 'auto') { const em = emerald(S.s) * (1 - (seasonNow.snow || 0)); if (em > 0) fog = Math.max(fog, em * (world.vistas.some((v) => Math.hypot(v.x - P.x, v.z - P.z) < 130) ? 0.12 : 0.2 + 0.5 * smooth(0.35, 0.65, noise2(S.day * 2.3 + 7, S.hour * 0.22 + m * 0.4)))); }      // cloud hangs in the moss forest of the high Smokies most days
  if (wx() === 'auto') fog = Math.max(fog * (0.35 + 0.65 * WXN.sky), dawn * WXN.mist * 0.9, WXN.inCloud, Math.max(WXN.rain, WXN.snow) * 0.3, WXN.blizzard * 0.95);
  if (wx() === 'auto' && S.fest) fog = Math.min(fog, 0.04);      // a visit to Trail Days gets a sunny weekend
  if (wx() === 'snow') fog = 0.4; else if (wx() === 'blizzard') fog = 0.95;
  fogNow = lerp(fogNow, fog, Math.min(1, dt * 0.6));
  if (mode !== 'title') {
    rainA = lerp(rainA, rainNow(), Math.min(1, dt * 0.5));
    if (cfg.weather === 'wet') S.wet = 1;
    else if (rainA > 0.2 && !freezing) S.wet = Math.min(1, S.wet + dt * rainA / 25);      // puddles fill in half a minute
    else S.wet = Math.max(0, S.wet - dt / (camp?.sleeping ? 12 : 300));      // and take five minutes to dry
  }
  ATM.uRain.value = freezing ? rainA * 0.4 : rainA; ATM.uWet.value = S.wet || 0;
  ATM.uPool.value = lastBio === 'snow' ? 0 : Math.max(S.wet || 0, boggy(m)); wade = waterAt(P.x, P.z);
  uOpen.value = ['bald', 'alpine', 'ledge'].includes(lastBio) ? 0.95 : 0.5;
  const storm = Math.max(rainA, snowA * 0.7, blizA * 0.95, cloudA * 0.42);                                  // how foul the sky is: dims and greys the light
  const { night, sunUp } = applyTime(S.hour, fogNow, lights, farLights, storm, sunNow);
  nightNow = night;
  ATM.uCloud.value = zoneAt(m)?.hunt ? 0.2 : 1;
  if (zoneAt(m)?.hunt) {                                        // thin, clean air: a deeper blue overhead
    const k = (1 - night) * (1 - fogNow) * (1 - rainA);
    ATM.uZenith.value.r *= 1 - 0.8 * k; ATM.uZenith.value.g *= 1 - 0.55 * k; ATM.uHorizon.value.r *= 1 - 0.3 * k; ATM.uHorizon.value.g *= 1 - 0.12 * k;
  }
  ATM.uTime.value = t;
  { const humid = clamp((wx() === 'clear' ? 0.12 : 0.3) + 0.35 * WXN.sky + 0.6 * storm + 0.15 * (1 - (seasonNow.bare || 0)), 0, 1); ATM.uHaze.value = 1 / lerp(lerp(52000, 15000, humid), 70000, zoneAt(m)?.hunt ? 0.6 * (1 - storm) : 0); }      // how far you can see: blue summer haze, crisp days in fall and winter, clean air up in the Whites and on Katahdin
  ATM.uMist.value = 0.00006 + fogNow * fogNow * 0.02 + rainA * 0.0022 + snowA * 0.0018 + blizA * blizA * 0.02;
  ATM.uMistY.value = ele;
  headlamp.intensity = night * (mode === 'camp' ? 0 : field.light());

  // wind, leaf-gap light, cloud shadows, valley cloud seas
  const open = ['bald', 'alpine', 'ledge'].includes(lastBio);
  const gustA = 0.5 + 0.5 * Math.sin(t * 0.17) * Math.sin(t * 0.071 + 2);
  const windA = FORCE.wind ?? clamp(0.2 + 0.2 * noise2(t * 0.025, 4.1) + 0.5 * rainA + 0.25 * snowA + 0.6 * blizA + 0.3 * WXN.wind + (open ? 0.3 : 0) - fogNow * 0.12 * (1 - blizA), 0.08, 1);
  ATM.uWind.value = windA;
  const wa = 0.9 + 0.55 * Math.sin(S.day * 0.7 + 1.3) + 0.25 * Math.sin(t * 0.02);
  ATM.uWindDir.value.set(Math.cos(wa), Math.sin(wa)); ATM.uGust.value += dt * (0.8 + windA * 1.3); ATM.uWindAt.value.addScaledVector(ATM.uWindDir.value, dt);
  const sunK = clamp(sunUp * 2.5, 0, 1) * (1 - night) * (1 - storm) * (1 - fogNow * 0.8);
  ATM.uDapple.value = open || lastBio === 'snow' ? 0 : sunK * 0.85;
  ATM.uGlow.value = sunK * (open ? 0.12 : 0.42); if (!open) lights.hemi.intensity *= 1 + 0.3 * (1 - night);
  ATM.uCloudSh.value = sunK * (zoneAt(m)?.hunt ? 0.25 : 1) * (wx() === 'clear' ? 0.8 : 1);
  ridgeT -= dt;
  if (ridgeT <= 0) { ridgeT = 0.7; let mn = 1e9; for (const [ax, az] of [[260, 0], [-260, 0], [0, 260], [0, -260], [190, 190], [-190, -190]]) mn = Math.min(mn, groundH(P.x + ax, P.z + az)); ridgeDrop = ele - mn; }
  const morn = clamp(1 - Math.abs(S.hour - (sunNow.rise + 1.4)) / 2.6, 0, 1), chance = smooth(0.35, 0.6, noise2(S.day * 1.9, 8.3));
  const invK = FORCE.inv ?? (wx() === 'rain' || wx() === 'fog' || rainA > 0.2 || snowA > 0.2 ? 0 : morn * chance * clamp((ridgeDrop - 70) / 110, 0, 1));
  invNow = lerp(invNow, invK, Math.min(1, dt * 0.4));
  ATM.uInv.value = invNow; ATM.uInvY.value = ele - clamp(ridgeDrop * 0.35, 40, 110);
  if (ATM.uFlash.value > 0.01) { lights.hemi.intensity += ATM.uFlash.value * 2.2; farLights.hemi.intensity += ATM.uFlash.value * 2.2; }

  // camera
  const want = fall ? fall.yaw : roam ? roam.yaw : dirAt(S.s);
  let diff = Math.atan2(Math.sin(want - heading), Math.cos(want - heading));
  heading += diff * Math.min(1, dt * (roam ? 7 : 1.4 + curSpeed * 0.25));
  gradeS = lerp(gradeS, clamp(roam ? roam.slope || 0 : D.gradeAt(S.s) * dir() * D.VEX, -0.55, 0.55), Math.min(1, dt * 2));
  const wob = clamp(S.buzz / 6, 0, 1) * (mode === 'hike' ? 1 : 0.4), sway = Math.sin(t * 0.83) * 0.06 * wob + Math.sin(t * 2.1) * 0.02 * wob;   // a few drinks in, the world tilts
  const bob = walking ? Math.min(1, curSpeed) : 0;
  camera.position.set(P.x + Math.cos(heading) * Math.sin(phase) * 0.035 * bob, 0, P.z - Math.sin(heading) * Math.sin(phase) * 0.035 * bob);
  camera.position.y = lerp(groundH(P.x, P.z) + 1.68, swimSurf() + 0.24 + Math.sin(t * 1.6) * 0.02, swimK) + jumpY + Math.abs(Math.sin(phase)) * 0.055 * bob;
  if (self && birdNow()) camera.position.y = (flight.air ? flight.F.y : groundH(P.x, P.z)) + self.h * (flight.flying ? 0.35 : 0.95);
  camera.rotation.set((flight.flying ? flight.F.pitch * 0.8 : 0) + Math.atan(gradeS) * (gradeS < 0 ? 0.5 : 0.22) - 0.03 + pitchOff, heading + yawOff + sway, Math.sin(phase) * 0.004 * bob + sway * 0.8 + (flight.flying ? -flight.F.roll * 0.4 : 0), 'YXZ');
  if (atCamp()) { /* campCam, below, once everybody stands where they should */ }
  else if (mode === 'camp' && active) {
    const v = active.views[camp.type === 'eat' ? 'eat' : 'sleep'];
    camera.position.copy(v.eye); camera.lookAt(v.at);
    camera.rotation.y += yawOff; camera.rotation.x += pitchOff;
  } else if ((mode === 'arrive' && active) || (mode === 'event' && trail.focus())) {
    const v = mode === 'arrive' ? active.views.arrive.at : trail.focus(), ty = Math.atan2(-(v.x - camera.position.x), -(v.z - camera.position.z));
    const d = Math.atan2(Math.sin(ty - heading - yawOff), Math.cos(ty - heading - yawOff));
    if (!drag) yawOff += d * Math.min(1, dt * 1.5);
  }
  // ease the view forward again while walking
  // in the air the view swings straight in behind you, soon after you let go of it
  if (drag) lookT = t; if (flight.flying && !drag) { const k = smooth(0.85, 1.5, t - lookT) * (flight.F.hover ? 0.3 : 1); yawOff *= 1 - Math.min(1, dt * 4.2 * k); pitchOff *= 1 - Math.min(1, dt * 3.2 * k); }
  if (walking && !flight.flying && !drag && Math.abs(yawOff) < 0.5) { yawOff *= 1 - Math.min(1, dt * 0.8); pitchOff *= 1 - Math.min(1, dt * 0.8); }
  if (townScene && mode === 'hike') townScene = null;
  if (townWalk) {                                      // walking the road between the trail and a business
    const w = townWalk; w.d = Math.min(w.len, w.d + dt * (w.v || 3.4));
    const at = (dd) => { let i = 1; while (i < w.c.length - 1 && w.c[i] < dd) i++; const a = w.p[i - 1], b = w.p[i], k = Math.min(1, Math.max(0, (dd - w.c[i - 1]) / Math.max(0.001, w.c[i] - w.c[i - 1]))); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: a.y + (b.y - a.y) * k }; };
    const p0 = at(w.d), p1 = at(Math.min(w.len, w.d + 5)), want = Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.3 ? Math.atan2(p1.x - p0.x, p1.z - p0.z) : (w.yaw ?? 0);
    w.yaw = w.yaw === undefined ? want : w.yaw + Math.atan2(Math.sin(want - w.yaw), Math.cos(want - w.yaw)) * Math.min(1, dt * 2.2);   // turn gently round the bends, never snap
    w.cur = { x: p0.x, z: p0.z, y: w.ground ? groundH(p0.x, p0.z) : p0.y, yaw: w.yaw };   // bathroom walks cross open ground: follow it, never a straight line through the hill
    if (w.d >= w.len) { townWalk = null; w.cb(); }
  }
  // you, and the camera behind you
  const third = (cfg.view === 'third' || !!watchNow() || !!dance?.mv) && (mode !== 'camp' || (atCamp() && !!(active.wild || (!camp?.sleeping && camp?.type !== 'sleep')))) && !!player;          // at camp you see yourself, until you lie down
  if (player) {
    let gy = groundH(P.x, P.z); const moving = (walking && mode === 'hike') || !!townWalk;
    { const Hh = player.height || 1.75, was = swimOn; swimOn = !townWalk && !bathSpot && !townScene && !fall && !rescue && !beastNow() && (mode === 'hike' || mode === 'event') && wade.depth > Hh * (swimOn ? 0.66 : 0.75);      // over your chest: your feet leave the bottom
      if (swimOn && !was) { jumpY = jumpV = 0; jumped = false; waves?.splash(P.x, P.z, 0.22); wetSound(0.3, 0); if (!swimSaid) { swimSaid = 1; toast('🏊 Swimming', 'your pack floats. Stop to tread water', 4); } }
      swimK += ((swimOn ? 1 : 0) - swimK) * Math.min(1, dt * 3); if (swimK < 0.004) swimK = 0; if (swimK === 0 && !bathSpot) { player.group.updateMatrixWorld(true); swimHip = player.bones.hips.getWorldPosition(lampP).y - player.group.position.y; }
      if (swimK > 0) { const sy = swimSurf(), fl = player.gait.fl || 0; gy = lerp(gy, Math.max(gy, lerp(sy - 0.8 * Hh, sy - 0.1 - swimHip, fl)), smooth(0, 1, swimK)); } }
    const cooks = mode === 'arrive' && !!active?.wild && !!$('arrive').querySelector('[data-act^="k:"]');          // cooking at your own camp
    const TS = townWalk ? townWalk.cur : bathSpot || townScene?.stand || (mode === 'camp' && active ? camp?.seat || active.seat || campSeat() : cooks ? active.seat : null);
    // at camp the pack comes off; once you settle in you sit on the log, with a mug while you eat
    const rest = !!bathSpot?.sit && !townWalk, home = atCamp() || rest, tuck = tucked(), sits = rest || (home && !tuck && (mode === 'camp' || cooks) && !!TS), hold = rest ? bathSpot.hold : 'mug', ukeOn = rest && hold === 'uke', mugOn = sits && !ukeOn && (rest ? !!hold : cooks || camp?.type === 'eat'); { const off = home || (!!bathSpot?.off && !townWalk) || !!dance?.mv; if (off || player.stowed) player.stow(off); } if (sits !== (player.sat || false)) { player.sat = sits; player.gait.sit = sits ? 1 : 0; if (sits) playerYaw = null; }
    const lean = !TS && !roam && !fall ? Math.sin(t * 0.7) * 0.45 * wob : 0;          // weaving across the trail
    player.group.position.set(TS ? TS.x : P.x + Math.cos(heading) * lean, TS ? TS.y : fall ? fall.y : gy + jumpY, TS ? TS.z : P.z - Math.sin(heading) * lean);
    const face = mode === 'event' && trail.focus();
    const wantYaw = TS ? TS.yaw : face ? Math.atan2(face.x - P.x, face.z - P.z) : heading + Math.PI;
    playerYaw = playerYaw === null ? wantYaw : playerYaw + Math.atan2(Math.sin(wantYaw - playerYaw), Math.cos(wantYaw - playerYaw)) * Math.min(1, dt * 4);
    player.group.rotation.y = playerYaw + (TS ? 0 : sway * 3);
    player.group.rotation.x = fall ? fall.roll : 0;
    player.group.visible = third && !(tuck && (self || active.kind === 'bivy')) && !(rescue && rescue.aboard) && !(bathSpot?.hide && !townWalk) && !watchNow();
    { const bk = beastNow() || spiritNow(), F = flight.F; if (self && self.kind !== bk) { self.dispose(); self = null; } if (bk && !self && (beastNow() || readyBeast(bk))) { self = new Critter(bk); scene.add(self.group); }
      if (self && !beastNow()) {          // your spirit animal: the same hiker in another body
        const G = player.group, bed = mode === 'camp' && !cooks, v = townWalk ? townWalk.v || 3.4 : moving ? Math.min(curSpeed, 11) : 0, has = (n) => self.k.poses.includes(n); self.group.visible = G.visible; G.visible = false;
        spiritBody(self, dt, { x: G.position.x, z: G.position.z, yaw: G.rotation.y, speed: v, ground: drawnH, fall: fall ? { y: fall.y, roll: fall.roll } : null, hold: jumpY > 0.02 ? drawnH(G.position.x, G.position.z) + jumpY : null, pose: mugOn && has('eat') ? 'eat' : bed && has('lie') ? 'lie' : (sits || home) && has('sit') ? 'sit' : 'stand', camD: camera.position.distanceTo(G.position), look: clamp(yawOff, -1.2, 1.2) * (v ? 0.4 : 1) });
      } else if (self) { player.group.visible = false; self.group.visible = third && mode !== 'title'; self.pose = hikers.pose(); if (moving) hikers.stand(); const by = roam ? roam.yaw + Math.PI : playerYaw; self.fly = flight.air ? { y: F.y, air: F.air } : null; if (flight.flying) self.pose = 'stand'; self.put(P.x, P.z, by, drawnH); self.update(dt, moving ? Math.min(curSpeed, 11) : 0, cfg.camDist, clamp(yawOff, -1.2, 1.2) * (moving ? 0.4 : 1)); } }
    // the headlamp: on your forehead when you can see yourself, on the camera in first person
    if (third && player.lampAim) {
      if (headlamp.parent !== scene) scene.add(headlamp, headlamp.target);
      player.group.updateMatrixWorld(true); player.lampAim.getWorldPosition(lampP); player.lampAim.getWorldDirection(lampD);
      headlamp.position.copy(lampP); headlamp.target.position.copy(lampP).addScaledVector(lampD, 4);
    } else if (headlamp.parent !== camera) { camera.add(headlamp, headlamp.target); headlamp.position.set(0.1, 0.12, 0); headlamp.target.position.set(0, -0.35, -4); }
    if (player.lampOn) player.lampOn.visible = headlamp.intensity > 1.5;      // worn when it is dark enough to need it, in the pack by day
    if (player.lampMat) player.lampMat.emissiveIntensity = headlamp.intensity > 0.5 ? 6 : 0;
    // the head follows where you look, up to a limit (about 75° sideways, 35° up or down)
    // only while the view is within the head's reach and was moved recently: orbit round to see your face, or leave the view alone, and the head comes back to centre
    const reach = clamp((1.9 - Math.abs(yawOff)) / 0.6, 0, 1), fresh = drag || t - lastInput < 6 ? 1 : 0, gwK = mode === 'hike' ? reach * fresh : 0;
    const gwY = trailerOn ? 0 : clamp(yawOff, -1.3, 1.3) * gwK, gwP = trailerOn ? 0 : clamp(pitchOff, -0.6, 0.6) * gwK, gk = Math.min(1, dt * 7);
    gazeY += (gwY - gazeY) * gk; gazeP += (gwP - gazeP) * gk;
    bathSpot?.work?.aim(dt);
    if (third) player.update(dt, { swim: swimOn ? 1 : 0, dance: dance?.mv || '', beat: dance?.beat || 0, cheer: cheerT > 0.4 ? 0.75 : 0, gaze: [gazeY, gazeP], speed: fall ? 0 : townWalk ? townWalk.v || 3.4 : bathSpot?.v ? bathSpot.v : moving ? Math.min(curSpeed, 6) : 0, run: running && moving, grade: roam ? (roam.slope || 0) / D.VEX : D.gradeAt(S.s) * dir(), load: clamp((U.weight(S) - 15) / 30, 0, 1), talk: mode === 'event' && !townWalk && !bath && !bathSpot, sit: sits ? 1 : 0, play: ukeOn ? 1 : 0, ...(mugOn ? { coffee: hold === 'mug' ? sipOf(t) : biteOf(t) } : {}), squat: !townWalk && bathSpot?.squat || 0, dig: !!bathSpot?.dig, bed: tuck && (active.kind === 'hammock' ? 2 : 1), reach: bathSpot?.work?.reach, reachL: bathSpot?.work?.reachL });
    bathSpot?.work?.show(player, third);
    if (tuck && !self) { active.tuck(player.group, player.height || 1.75); abed = true; } else if (abed) { abed = false; player.group.rotation.set(0, playerYaw || 0, 0); }
    if (ukeOn || player.uke?.visible) holdUke(player, ukeOn && third);
    if (mugOn || player.mug?.visible) holdMug(player, mugOn && third, t, hold || 'mug');
    if (third) {
      const yaw = heading + yawOff + sway, pitch = clamp((trailerOn ? -0.16 : CAM_PITCH) + pitchOff * 0.9 + (flight.flying ? flight.F.pitch * (flight.F.pitch < 0 ? 0.42 : 0.58) : 0), -1.3, 0.7), cp = Math.cos(pitch);
      const ty = flight.air ? flight.F.y + self?.h * (flight.perched ? 1 : 0.5) : lerp(groundH(P.x, P.z) + jumpY * 0.55 + (self ? self.h : player.height * 0.86), swimSurf() + 0.5, self ? 0 : swimK);
      camY = flight.air && self ? ty : camY === null || Math.abs(camY - ty) > 3 ? ty : lerp(camY, ty, Math.min(1, dt * 5));
      // when someone is talking to you, look past your shoulder at them
      const wa = watchNow() && hikers?.seen(); let tx = wa ? wa.x : P.x, tz = wa ? wa.z : P.z, dist = (mode === 'arrive' ? Math.max(6.5, cfg.camDist) : mode === 'hike' ? Math.min(8, cfg.camDist) : cfg.camDist) * (self ? self.k.far * (flight.flying ? 1.35 + 0.3 * flight.F.rush : 1) : 1);
      const foc = mode === 'event' ? trail.focus() : null;
      if (foc) {
        const rx = Math.cos(heading), rz = -Math.sin(heading), side = Math.sign((foc.x - P.x) * rx + (foc.z - P.z) * rz) || 1;
        shoulder = lerp(shoulder, -side * 0.75, Math.min(1, dt * 2));
      } else shoulder = lerp(shoulder, 0, Math.min(1, dt * 2));
      tx += Math.cos(yaw) * shoulder; tz -= Math.sin(yaw) * shoulder;
      camera.position.set(tx + Math.sin(yaw) * cp * dist, camY - Math.sin(pitch) * dist, tz + Math.cos(yaw) * cp * dist);
      const fw = waterAt(camera.position.x, camera.position.z), floor = Math.max(groundH(camera.position.x, camera.position.z) + 0.4, fw.depth > 0.3 ? fw.y + 0.3 : -1e9);
      if (camera.position.y < floor) { camera.position.y = floor; camera.lookAt(tx, camY, tz); }
      else camera.rotation.set(pitch, yaw, flight.flying ? flight.F.yv * 0.085 : 0, 'YXZ');
    }
  }
  const cc = atCamp(); if (cc) campCam();
  SEE.uSee.value = cc ? 3.4 : bath ? 1 : mode !== 'hike' && mode !== 'fall' ? -1 : third && player ? 1 : 0;   // -1 = off (inside a shelter you look around the whole interior)
  const seeAt = townWalk && bath ? townWalk.cur : bathSpot || P;
  SEE.uSeeP.value.set(seeAt.x, flight.air ? flight.F.y + (self?.h || 0.4) * 0.6 : groundH(seeAt.x, seeAt.z) + (self?.beast.bird ? self.h * 0.6 : 1.1), seeAt.z);
  if (cc) { const o = campOrbit().c; SEE.uSeeP.value.set(o.x, o.y + 0.5, o.z); }
  if (townWalk?.cur) {                                  // follow the walker along the road; drag to look around
    const c = townWalk.cur, f = cfg.view === 'first', ya = c.yaw + yawOff, sy = Math.sin(ya), cy = Math.cos(ya);
    if (f) { camera.position.set(c.x, c.y + 1.65, c.z); camera.lookAt(c.x + sy * 12, c.y + 1.5 + pitchOff * 8, c.z + cy * 12); }
    else {
      const dd = cfg.camDist > 1.4 ? Math.max(3, cfg.camDist * 1.2) : 4.6, ex = c.x - sy * dd, ez = c.z - cy * dd;
      camera.position.set(ex, Math.max(groundH(ex, ez) + 0.7, c.y + 2.1 - pitchOff * 4 + Math.abs(yawOff) * 0.3), ez); camera.lookAt(c.x, c.y + 1.3 + Math.max(0, pitchOff) * 2.5, c.z);
    }
  } else if (bathSpot) {                                   // off behind a tree or at the privy: a polite view from behind and to the side
    const b = bathSpot, ya = b.yaw + 0.7 + yawOff, dd = b.hide ? 4.2 : 3.4, ex = b.x - Math.sin(ya) * dd, ez = b.z - Math.cos(ya) * dd;
    camera.position.set(ex, Math.max(groundH(ex, ez) + 0.8, b.y + 1.9 - pitchOff * 3), ez); camera.lookAt(b.x, b.y + (b.squat ? 0.7 : 1.1) + Math.max(0, pitchOff) * 2.5, b.z);
  } else if (townScene && mode !== 'hike') {                 // standing outside a shop: the depot/storefront camera
    const V = townScene.view, f = cfg.view === 'first';
    // drag to look around: orbit the shopfront in third person, turn your head in first
    const a0 = f ? V.at1 : V.at3, e0 = f ? V.eye1 : V.eye3, zm = f ? 1 : tcam.zoom, ox = (e0.x - a0.x) * zm, oz = (e0.z - a0.z) * zm, cs = Math.cos(yawOff), sn = -Math.sin(yawOff);           // the same way round as on the trail
    // pan slides the whole view over the ground; zoom scales the orbit distance (third person)
    const gx = a0.x + tcam.px, gz = a0.z + tcam.pz, dy = (tcam.px || tcam.pz) ? groundH(gx, gz) - groundH(a0.x, a0.z) : 0;
    const a = { x: gx, y: a0.y + dy, z: gz }, e = { x: e0.x + tcam.px, y: a0.y + dy + (e0.y - a0.y) * zm, z: e0.z + tcam.pz };
    tcam.at = new THREE.Vector3(a.x, a.y, a.z);
    if (f) { const lx = -ox, lz = -oz; camera.position.set(e.x, Math.max(e.y, groundH(e.x, e.z) + 0.6), e.z); camera.lookAt(e.x + lx * cs - lz * sn, camera.position.y + (a.y - e.y) + pitchOff * 6, e.z + lx * sn + lz * cs); }
    else { const cx = a.x + ox * cs - oz * sn, cz = a.z + ox * sn + oz * cs; camera.position.set(cx, Math.max(groundH(cx, cz) + 0.6, e.y - pitchOff * 5 * zm), cz); camera.lookAt(a.x, a.y + Math.max(0, pitchOff) * 4 * zm, a.z); }
  }
  // cinematic shots: only in third person while walking and after the camera has been left alone for a while
  const cineWant = !!cfg.cine && third && mode === 'hike' && walking && !!player && t - lastInput > 14 && !drag && !roam && !fall;
  if (cineK === 0 && cineWant) { cinePos.copy(camera.position); cineLook.set(P.x, groundH(P.x, P.z) + player.height * 0.6, P.z); cineShot = -1; cineT = 99; cineFov = camera.fov; }
  cineK += ((cineWant ? 1 : 0) - cineK) * Math.min(1, dt * (cineWant ? 0.55 : 3.5));
  if (cineK < 0.003 && !cineWant) cineK = 0;
  document.body.classList.toggle('cine', cineK > 0.55);
  const baseFov = innerWidth < innerHeight ? 76 : 62;
  let wantFov = baseFov + (flyFov += ((flight.flying ? (clamp((flight.F.v - flyOf(beastNow()).v) * 0.3, 0, 8) + flight.F.rush * 11 + flight.F.boom * 6) * (innerWidth < innerHeight ? 0.75 : 1) : 0) - flyFov) * Math.min(1, dt * 3));
  if (cineK > 0 && player) {
    cineT += dt;
    if (cineT > cineDur) { let n; do n = Math.floor(Math.random() * SHOTS.length); while (n === cineShot); cineShot = n; cineT = 0; cineDur = 8 + Math.random() * 4; cineSide = Math.random() < 0.5 ? -1 : 1; }
    const gy = groundH(P.x, P.z), fx2 = -Math.sin(heading), fz2 = -Math.cos(heading);
    const [sf, fn] = SHOTS[cineShot], u = clamp(cineT / cineDur, 0, 1), eu = u * u * (3 - 2 * u) * 0.6 + u * 0.4;
    const [sa, sl, sh] = fn(eu);
    D.pathPos(clamp(S.s + dir() * sa, 0, D.TOTAL_M), cineP);
    cineTgt.set(cineP.x + Math.cos(heading) * sl * cineSide, 0, cineP.z - Math.sin(heading) * sl * cineSide);
    cineTgt.y = groundH(cineTgt.x, cineTgt.z) + sh;
    const lag = 1 - Math.exp(-dt * 3.2);
    cinePos.lerp(cineTgt, lag); cinePos.y = Math.max(cinePos.y, groundH(cinePos.x, cinePos.z) + 0.5);
    cineLookT.set(P.x + fx2 * 0.5, gy + player.height * 0.6, P.z + fz2 * 0.5); cineLook.lerp(cineLookT, 1 - Math.exp(-dt * 4));
    cineM.lookAt(cinePos, cineLook, UPV); cineQ.setFromRotationMatrix(cineM);
    const k = cineK * cineK * (3 - 2 * cineK);
    userPos.copy(camera.position); userQ.copy(camera.quaternion);
    camera.position.lerpVectors(userPos, cinePos, k); camera.quaternion.slerpQuaternions(userQ, cineQ, k);
    cineFov = lerp(cineFov, sf, 1 - Math.exp(-dt * 1.5)); wantFov = lerp(baseFov, cineFov, k);
    cineFocus = camera.position.distanceTo(cineLook);
  }
  if (trailerOn && trailerFov) wantFov = trailerFov;
  if (Math.abs(camera.fov - wantFov) > 0.03) { camera.fov = farCam.fov = wantFov; camera.updateProjectionMatrix(); farCam.updateProjectionMatrix(); }

  ensureDog();
  if (dog) {
    const hx = -Math.sin(heading), hz = -Math.cos(heading);
    let anchor = null;
    if (active && (mode === 'arrive' || mode === 'camp')) { const w = active.fire.getWorldPosition(new THREE.Vector3()); anchor = { x: w.x + 1.3, z: w.z + 0.6 }; }
    dog.tick(dt, { x: P.x, z: P.z, hx, hz, moving: walking && mode === 'hike', speed: curSpeed }, anchor, mode !== 'title' && !S.dogOut && !beastNow() && !watchNow());
  }
  if (active?.social && (active.social.count || 0) > 1 && mode === 'arrive' && S.hour >= 16 && toastT <= 0) {      // hikers at the shelter talk among themselves
    ambT -= dt; if (ambT <= 0) { if (!ambTalk.length) ambTalk = fireTalk(); const [w, l] = ambTalk.shift(); toast(`“${l}”`, w, 5); ambT = ambTalk.length ? 5.5 : 16 + Math.random() * 12; }
  }
  if (passers && mode !== 'title' && mode !== 'camp') passers.tick(dt, { s: S.s, d: dir(), pace: paceNow(), busy: mode !== 'hike' }, (behind, star) => { if (isSpoon(star)) { if (!beastNow() && !watchNow() && !farOut) toast('🥄 A barefoot man with a pocket full of wood shavings', 'tap him to say hello', 8); return; } if (star) { dixieSeen(S); if (!beastNow() && !watchNow() && !farOut) toast('📹 Is that Dixie from Homemade Wanderlust?', 'tap her to say hello', 7); return; } if ((toastT <= 0 || talking()) && !watchNow() && !farOut) { const j = beastNow() || behind || toastT > 0 ? null : jestLine(S, U.weight(S)); if (j) toast(j[0], j[1], Math.min(7, 3 + j[0].length / 28)); const l = j ? '' : beastNow() ? beastSeen() : passerSays(behind); if (l) toast(l, behind ? 'a hiker passes you' : 'a hiker passes', Math.min(7, 3 + l.length / 28)); } });
  trail.moments.people(dt, started && !watchNow() && (mode === 'hike' || mode === 'event') && !roam && !fall && !townWalk && !townScene, mode === 'hike' && walking ? curSpeed : 0, !!active && Math.abs(active.s - S.s) < 45);
  if (window.__shot && (active || window.__shot.site)) { const sv = window.__shot, Gb = sv.site ? [...sites.values()].find((o) => o.site.kind === sv.site)?.G : active.G; if (Gb) { const e = Gb.localToWorld(new THREE.Vector3(sv.eye[0], 0, sv.eye[2])), a = Gb.localToWorld(new THREE.Vector3(sv.at[0], 0, sv.at[2])); if (sv.site) { e.y = groundH(e.x, e.z) + sv.eye[1]; a.y = groundH(a.x, a.z) + sv.at[1]; } else { e.y = Gb.localToWorld(new THREE.Vector3(0, sv.eye[1], 0)).y; a.y = Gb.localToWorld(new THREE.Vector3(0, sv.at[1], 0)).y; } camera.position.copy(e); camera.lookAt(a); } }   // test-only camera
  miceTick(dt); breathe(dt, curSpeed > 0.2); jests?.tick(dt, curSpeed > 0.2); realism?.tick(dt, started && mode === 'hike' && !bath && !townWalk && !trailerOn && !clean && !beastNow() && !watchNow() && !flight.air && !fall && !rescue && !S.visit && !S.fest);
  if (fall) fallTick(dt);
  if (rescue) rescueTick(dt);
  filmTick(dt); blurNow(cfg.view === 'third');
  if (noRush) noRushTick(dt);
  if (trailerOn && trailerCam) { camera.position.set(...trailerCam.eye); camera.lookAt(...trailerCam.at); }
  if (TEST && window.__cam) { camera.position.set(...window.__cam.eye); camera.lookAt(...window.__cam.at); }   // test-only free camera (world coordinates)
  if (flight.flying && (flight.F.rush > 0.01 || flight.F.boom > 0.01)) { const a = (flight.F.rush * 0.010 + flight.F.boom * 0.07) * Math.min(1, (self?.h || 0.5) * 1.6), q = Math.sin; camera.position.x += a * (q(t * 47) + 0.6 * q(t * 83 + 1)); camera.position.y += a * (q(t * 53 + 2) + 0.6 * q(t * 91)); camera.position.z += a * (q(t * 59 + 4) + 0.6 * q(t * 71 + 3)); }      // a little buffeting
  camera.updateMatrixWorld(); speedLook(dt, third);
  farCam.position.copy(camera.position); farCam.quaternion.copy(camera.quaternion); farCam.updateMatrixWorld();

  if (active) { active.tick(t, night); active.social?.tick(dt, t, night, S.hour, Math.abs(active.s - S.s) < 45); }
  dance?.tick(dt); spirit?.tick(dt); hikers?.tick(dt, night, mode === 'title' || mode === 'finish' || !!TRAILER); if (cheerT > 0) cheerT -= dt;
  lookOut(dt); sightTick(dt); trail.tick(t, dt);
  for (const o of sites.values()) o.tick(t, night);
  // shadows follow the hiker
  const sun = lights.sun;
  shadowT -= dt;
  if (shadowT <= 0) {
    shadowT = 0.12;
    const fx = -Math.sin(heading + yawOff), fz = -Math.cos(heading + yawOff);
    sun.target.position.set(camera.position.x + fx * 16, camera.position.y - 1.5, camera.position.z + fz * 16);
    {                                                      // snap the shadow box to whole shadow-map texels (in the light's own axes): otherwise every update slides the map by a fraction of a texel and shadows, the hiker's included, shimmer and flicker while walking
      const L = lights.dir, q = QUALITY[cfg.quality], tex = 2 * (q.shadowExt || 32) / q.shadow, T = sun.target.position, rl = Math.hypot(L.z, L.x) || 1;
      const rx = L.z / rl, rz = -L.x / rl, ux = L.y * rz, uy = L.z * rx - L.x * rz, uz = -L.y * rx;       // right = up x L, up2 = L x right
      const a1 = T.x * rx + T.z * rz, a2 = T.x * ux + T.y * uy + T.z * uz, d1 = Math.round(a1 / tex) * tex - a1, d2 = Math.round(a2 / tex) * tex - a2;
      T.x += rx * d1 + ux * d2; T.y += uy * d2; T.z += rz * d1 + uz * d2;
    }
    sun.position.copy(sun.target.position).addScaledVector(lights.dir, 70);
    sun.target.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true;
  }
  farLights.sun.position.copy(farLights.dir);

  // motes
  for (let i = 0; i < moteN; i++) {
    const k = i * 3;
    motePos[k] += Math.sin(t * 0.7 + i) * dt * 0.25; motePos[k + 1] += Math.cos(t * 0.9 + i * 1.3) * dt * 0.18; motePos[k + 2] += Math.cos(t * 0.5 + i) * dt * 0.25;
    for (let a = 0; a < 3; a++) { const c = a === 0 ? camera.position.x : a === 1 ? camera.position.y : camera.position.z, r = a === 1 ? 3 : 12; let d = motePos[k + a] - c; if (d > r) motePos[k + a] -= r * 2; else if (d < -r) motePos[k + a] += r * 2; }
  }
  moteGeo.attributes.position.needsUpdate = true;
  motes.visible = !(flight.flying && flight.F.alt > 22) && rainA < 0.15 && snowA < 0.1 && seasonNow.snow < 0.3 && (nightNow < 0.35 || tempNow > 45);      // fireflies stay down on cold nights
  fallRain(dt, freezing ? 0 : rainA);
  fallSnow(t, Math.max(freezing ? rainA : 0, snowA), blizA);
  { const wo = blizA * 0.85 + snowA * 0.06; if (Math.abs(wo - whiteoutK) > 0.01) { whiteoutK = wo; $('whiteout').style.opacity = wo.toFixed(2); } }
  moteMat.color.set(night > 0.5 ? 0xc8ff60 : 0xfff0c0);
  moteMat.size = night > 0.5 ? 0.12 : 0.035;
  moteMat.opacity = night > 0.5 ? 0.55 + 0.4 * Math.sin(t * 2.2) : 0.45 * (1 - fogNow);

  // small living details
  const moving = walking && mode === 'hike', yawF = heading;
  headD.set(-Math.sin(yawF), 0, -Math.cos(yawF));
  if (third && self) headV.set(P.x, (flight.air ? flight.F.y : groundH(P.x, P.z)) + self.h, P.z); else if (third && player) headV.set(P.x, groundH(P.x, P.z) + player.height * 0.92, P.z); else headV.copy(camera.position);
  sweatNow = lerp(sweatNow, moving ? clamp(0.2 + Math.max(0, D.gradeAt(S.s) * dir()) * 3.5 + (running ? 0.4 : 0), 0, 1) * clamp((tempNow - 40) / 30, 0.3, 1) : 0, Math.min(1, dt * 0.04));
  if ((dressT -= dt) <= 0) { dressT = 0.4; if (player) dress(player, S.wet || 0, sweatNow); }
  tickWater(dt); fx.update(dt, t, { swim: swimOn, rainA, storms: WXN.thunder > 0.4, night, wet: S.wet || 0, tempF: tempNow, fog: fogNow, season: seasonNow, walking: moving, speed: curSpeed, headPos: headV, headDir: headD, third, S, heading: yawF, sunUp, open: open || flight.flying && flight.F.alt > 22, bio: lastBio });
  bridges?.tick(); creeks.tick(dt, t, tempNow < 29 && seasonNow.snow > 0.3); if (started && mode !== 'title') lakes?.tick(S.s, water?.at); if (water && P) water.tick(P.x, P.z, S.s / D.MI);
  wildlife.update(dt, t, { heading: yawF, night, rainA, open, season: seasonNow, bio: lastBio, walking: moving, hour: S.hour });
  { const dn = trail.date(), hi = /spruce|alpine|snow|ledge/.test(lastBio) ? 1 : 0; smallWild.update(dt, P, { mi: mile(), month: dn.getUTCMonth() + dn.getUTCDate() / 31, hour: S.hour, night, rain: Math.max(rainA, snowA, blizA), temp: tempNow, open, high: hi }, started && mode === 'hike' && !roam && !trailerOn && !inTown() && !S.fest && !fall); }
  raptors.update(dt, P, { mi: mile(), month: trail.date().getUTCMonth() + trail.date().getUTCDate() / 31, hour: S.hour, night, rain: Math.max(rainA, snowA, blizA), open: open ? 1 : 0, high: /spruce|alpine|snow|ledge/.test(lastBio) ? 1 : 0 }, started && (mode === 'hike' || mode === 'arrive') && !trailerOn && !inTown() && !fall && cfg.quality !== 'low');
  const cr = creeks.nearest(camera.position.x, camera.position.z);

  // screen effects: glow, soft focus, lens drops, regional grade
  const PU = post.mat.uniforms;
  PU.bloomAmt.value = (cfg.quality === 'low' ? 0 : 0.3 + 0.3 * (1 - smooth(0.05, 0.3, sunUp)) * (1 - night) + night * 0.25 + (S.wet || 0) * 0.08) * (QUALITY[cfg.quality].ultra ? 1.18 : 1);
  PU.flash.value = ATM.uFlash.value;
  gradeAt(m, gradeNow); PU.tint.value.set(gradeNow[0], gradeNow[1], gradeNow[2]); PU.sat.value = gradeNow[3]; PU.contrast.value = gradeNow[4];
  PU.clock.value = t;
  // the eye adapts: brighter under the trees, less so out on a bald or in snow, and slowly when you walk from one to the other
  { const inWoods = open || lastBio === 'snow' ? 0 : 1, ex = lerp(1.35, 2.05, inWoods) * lerp(1, 0.86, ATM.uSnow.value * (1 - night)) * lerp(1, 1.18, night), k = TEST || expoNow < 0 ? 1 : Math.min(1, dt * 0.6);
    expoNow = expoNow < 0 ? ex : lerp(expoNow, ex, k); PU.expo.value = expoNow; ATM.uForest.value = lerp(ATM.uForest.value, inWoods * (1 - 0.8 * seasonNow.bare), k); }
  const overlook = !third && open && !walking;
  const dofT = cineK > 0.05 ? 1 : QUALITY[cfg.quality].msaa < 4 ? 0 : third ? 0.3 : overlook ? 1 : 0.12;     // (phones on Medium keep everything sharp and save the work)
  PU.dof.value = lerp(PU.dof.value, cfg.quality === 'low' ? 0 : dofT, Math.min(1, dt * 2));
  const focusT = third && player ? Math.max(1.5, camera.position.distanceTo(headV)) : overlook ? 300 : 9;
  if (cc) PU.dof.value = 0;
  PU.focus.value = lerp(PU.focus.value, cineK > 0.05 ? Math.max(1.5, cineFocus) : focusT, Math.min(1, dt * 3));
  const lensT = (!third ? clamp((rainA - 0.25) * 1.4, 0, 1) : 0) + (cr.cas ? clamp((cr.level - 0.5) * 1.6, 0, 1) * (third ? 0.5 : 1) : 0);
  lensNow += (Math.min(1, lensT) - lensNow) * Math.min(1, dt * (lensT > lensNow ? 1.2 : 0.12)); PU.lens.value = lensNow;

  audio.tick(dt, { night, open: ['bald', 'alpine', 'ledge', 'snow'].includes(lastBio) ? 1 : 0, fire: !!active?.lit, t, rain: freezing ? 0 : rainA, gustA, windA, water: cr.level, fall: cr.cas ? 1 : 0, env: { month: (() => { const d = trail.date(); return d.getUTCMonth() + d.getUTCDate() / 31; })(), hour: S.hour, rise: sunNow.rise, set: sunNow.set, mi: mile(), bio: lastBio || '', temp: tempNow, bare: seasonNow.bare || 0, snow: snowA, winter: seasonNow.snow > 0.3 } });
  post.volOn = !!QUALITY[cfg.quality].ultra;
  if (post.volOn) {                                               // Ultra: volumetric fog. Thin by day, thick and golden when the sun is low, thick in mist, calmer in the open and at night.
    const V = post.volMat.uniforms, golden = 1 - smooth(0.04, 0.4, sunUp), woods = lastBio === 'sprucefir' || lastBio === 'rhodo' || lastBio === 'hardwood' || lastBio === 'laurel';
    V.dens.value = 0.7 * (0.0026 + 0.005 * golden * (1 - night) + fogNow * 0.012 + rainA * 0.003 + snowA * 0.002 + blizA * 0.008) * (1 - night * 0.55) * (open ? 0.6 : 1) * (woods ? 1.15 : 1);
    V.baseY.value = groundH(P.x, P.z) - 1; V.hScale.value = 34 + fogNow * 40 + golden * 20; V.clock.value = 1; V.wind.value.copy(ATM.uWindAt.value);
    V.sunDir.value.copy(lights.dir);
    const lc = lights.sun.color, hc = ATM.uHorizon.value, ak = 0.17 * (1 - night * 0.85) * (1 - rainA * 0.3);
    V.sunCol.value.set(lc.r, lc.g, lc.b).multiplyScalar(lights.sun.intensity * 0.24 * (1 - fogNow * 0.5));
    V.ambCol.value.set(hc.r, hc.g, hc.b).multiplyScalar(ak);
  }
  if (!noRender) { ease.tick(dt); post.render(scene, camera, farScene, farCam, night); }

  saidTick(dt); if ((toastT -= dt) <= 0) $('toast').style.opacity = 0;
  if ((hudT -= dt) <= 0) { hudT = 0.25; hud(); }
  if ((saveT -= dt) <= 0 && started) { saveT = 3; save(); ensurePlayer(); }
}

// build the surroundings before showing them
function warm() {
  D.pathPos(S.s, P);
  ensureShelter(); ensureSites(); trail.tick(t, 0);
  for (let i = 0; i < 3; i++) world.update(P.x, P.z, S.s, 200);
  world.compose(P.x, P.z);
  shadowT = 0;
}

const lp = async (pct, msg) => { $('loadBar').style.width = pct + '%'; $('loadMsg').textContent = msg; await new Promise((r) => setTimeout(r, 16)); };   // paint the bar between the heavy steps
async function boot() {
  if (!TEST && !TRAILER && !PREVIEW) { countVisit(); ownerChip(); startStats(() => { const h = homeHike(); if (started) marks(h); return { mile: started ? h.s / D.MI : 0, mode: started ? h.mode : '', q: cfg.quality }; }, () => { const h = homeHike(), on = started || h.hiked > 1; return { name: S.name || '', cid: S.cid || '', ...(on ? { day: h === S ? trail.day() : h.day || 0, at: h.s / D.MI } : {}), hiked: Math.round((h.hiked || 0) / D.MI * 10) / 10 }; });
    startBoard({ ensureCid: () => { if (!S.cid) { S.cid = (crypto.randomUUID ? crypto.randomUUID() : 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36)); save(); } return S.cid; }, snapshot: boardSnapshot }); }
  await lp(4, 'Reading the trail…');
  await D.loadData(B); if (await link.early()) readHike();
  await lp(12, 'Unrolling the real mountains…'); landS = S.s; await Promise.race([LAND.want(S.s, D.latAt(S.s), D.lonAt(S.s)), new Promise((r) => setTimeout(r, 15000))]);
  await lp(22, 'Meeting your fellow hikers…');
  await loadPeople(B.people);
  // face and body sliders: a small separate file, and the hike still starts without it
  try { const r = await fetch(file('data/faces.bin')); if (r.ok) await loadFaces(await r.arrayBuffer()); } catch (e) { console.warn('face sliders unavailable', e); }
  try { const r = await fetch(file('data/life.bin')); if (r.ok) await loadLife(await r.arrayBuffer()); } catch (e) { console.warn('no blinking', e); }
  await lp(32, 'Lacing up your boots…'); if (!TRAILER) wearHiker(S, HERE); S.look = modernise(S.look || defaultLook()); await Promise.race([prepareClothes(S.look), new Promise((r) => setTimeout(r, 12000))]);
  await lp(40, 'Painting bark, rock and moss…');
  const photo = await loadPhoto();
  let amb = null;                                                       // real bark, rock, leaves and snow (ambientCG); Low keeps the painted set
  try { amb = await loadAmbient(cfg.quality, (f) => { $('loadBar').style.width = (40 + f * 18) + '%'; $('loadMsg').textContent = 'Loading real bark, rock and leaves…'; }); } catch { amb = null; }
  BEAST.beastQuality(cfg.quality);
  const [gen] = await Promise.all([loadGenerated(cfg.quality, (f) => { $('loadBar').style.width = (46 + f * 13) + '%'; $('loadMsg').textContent = 'Gathering leaves, ferns and stones…'; }), loadScans(), loadTown(cfg.quality).catch(() => {})]);
  const T = makeTextures(photo, amb, gen);
  await lp(60, 'Growing the forest…');
  world = new World(scene, farScene, T, renderer, cfg.quality);
  post.before = (cam) => { world.cull(cam, TEST && !/[?&]real/.test(location.search)); const sh = renderer.shadowMap.needsUpdate; if (sh) world.cullShadow(lights.sun.target.position.x, lights.sun.target.position.z); world.shadowPass(sh); };
  world.dot = T.dot;
  moteMat.map = T.dot; moteMat.needsUpdate = true;
  flakeMat.map = T.dot; flakeMat.size = 0.075;
  trail = createTrail({
    hangSpoon() { if (player?.pack) hangSpoon(player.pack); },
    get real() { return realism; }, D, scene, world, toast, setWalking, save, washRow: (e) => breaks.row(e), washDue: (e) => breaks.due(e), field, wave: () => { cheerT = 1.8; if (spiritNow()) spiritCall(); }, selfie: (sign) => selfieShot(sign), walkingNow: () => walking, wash: () => breaks.wash(), passTime(h) { const x = S.hour + h; if (x >= 24) S.day++; S.hour = x % 24; },
    get S() { return S; }, pairCode: () => (hikers?.pair.key().startsWith('on:') ? hikers.pair.share()?.[0] || '' : ''), where: () => { const q = townScene?.stand || P; return { x: q.x, y: groundH(q.x, q.z) + 1.55, z: q.z }; }, townScene(t) {
      townScene = t; yawOff = pitchOff = 0; tcam.zoom = 1; tcam.px = tcam.pz = 0; document.body.classList.toggle('town', !!t);
      let b = $('peekBtn'); if (!b) { b = document.createElement('button'); b.id = 'peekBtn'; document.body.appendChild(b); const ev = $('event'), place = () => { const peek = ev.classList.contains('peek') || !ev.offsetHeight; b.style.bottom = peek ? '' : `calc(${ev.offsetHeight}px + max(8px, env(safe-area-inset-bottom)) + 8px)`; }; b.onclick = () => { const p = ev.classList.toggle('peek'); b.textContent = p ? '🗨️ Menu' : '👀 Look around'; place(); }; b._place = place; if (window.ResizeObserver) new ResizeObserver(place).observe(ev); }
      $('event').classList.remove('peek'); b.textContent = '👀 Look around'; if (b._place) b._place();
    },
    busy(msg) { const L = $('loading'); if (msg) { L.style.display = ''; L.classList.remove('out'); $('loadBar').style.width = '60%'; $('loadMsg').textContent = msg; } else { L.classList.add('out'); setTimeout(() => { L.style.display = 'none'; }, 650); } },
    jumpTo(mi) { mode = 'hike'; jump(mi * D.MI); hud(); }, walkingFree: () => started && mode === 'hike' && !townWalk, walker: () => townWalk?.cur || null,
    keepHiker, shareName: () => { if (sharing) shareName(S); }, townWalk(path, cb, o = {}) { if (!path) { townWalk = null; return; } const c = [0]; for (let i = 1; i < path.length; i++) c.push(c[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)); townScene = null; yawOff = pitchOff = 0; townWalk = { p: path, c, len: c[c.length - 1], d: 0, cb, ...o, cur: { ...path[0], yaw: Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z) } }; }, setMode(m) { mode = m; }, pace: () => cfg.pace, creator: (after, tab) => creator(after, tab), yellowTo, eat: (k, n) => eat(k, n), hurt: (kind) => { collapse(kind); audio.thud?.(); }, rattle: (soon) => (soon ? audio.snd?.ready('arattle') : audio.snd?.animal('arattle', 1, 1, 0, 0, 0) || audio.rattle()), drawnH, noRush: (scn) => setNoRush(scn), noRushTalk(v) { if (noRush) noRush.talk = v; }, get roaming() { return !!roam; }, ensurePlayer: () => ensurePlayer(), rain: () => rainA, air: () => airNow(), fog: () => fogNow, night: () => nightNow,
    capture() {                                        // draw a frame and shrink it for the journal
      post.render(scene, camera, farScene, farCam, nightNow);
      const src = renderer.domElement, c = document.createElement('canvas'), w = 360;
      c.width = w; c.height = Math.round(w * src.height / src.width); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.7);
    }
  });
  await lp(78, 'Filling the shelters…');
  realism = makeRealism({ S: () => S, P: () => P, D, scene, camera, dir, toast, save, note: (x) => trail.note(x), drawnH: (x, z) => world.drawnH(x, z), has: (k) => Gear.has(S, k), lb: () => U.weight(S), share: () => U.share(S), legs: () => legsOf(S), roam: () => !!roam, night: () => nightNow, lamp: () => field.light(), beam: () => S.lampM ?? 2, pass: (h) => addHours(h), date: () => trail.date(), phone: () => Gear.has(S, 'phone') && S.batt > 2, pet: () => !!S.dog && !S.dogOut, friends: () => (window.__btl?.pals?.others?.() || []).map((c) => String(c.n || '').replace(/[<>&"]/g, '')).filter(Boolean),
    sky: () => ({ rain: rainA, snow: snowA, temp: tempNow, wind: WXN.wind || 0 }), quiet: () => started && mode === 'hike' && !bath && !townWalk && !townScene && !fall && !rescue && !clean && !trailerOn && !beastNow() && !flight.air && !watchNow() && !S.visit && !S.fest, gainAhead: (m) => D.eleAt(clamp(S.s + dir() * m, 0, D.TOTAL_M)) - D.eleAt(S.s), slip: () => audio.blip?.('thud'),
    towns: () => trail.points.filter((e) => e.kind === 'town' && (e.s - S.s) * dir() > 0).sort((a, b) => (a.s - b.s) * dir()).map((e) => ({ to: e.m, name: e.name.replace(/<[^>]*>/g, ''), mi: Math.abs(e.s - S.s) / D.MI })),
    choose: (title, html, L) => new Promise((ok) => { if (bath || mode !== 'hike') return ok(null); bathStart(); bathPanel(title, html, L.map((x, i) => ['cg:' + i, x])); bath.game = (k) => { bathEnd(); ok(+k.slice(3)); }; }),
    thumb(out, s, road) { if (!out) { bathSpot = null; return; }
      // on the shoulder, the road at your right hand; without a road in sight, right where you are
      let q = here3(), yaw = heading + Math.PI * 1.45; if (road?.length > 1) { const a = road[0], b = road[1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, k = ((P.x - a.x) * nx + (P.z - a.z) * nz < 0 ? -1 : 1) * 4.6; q = { x: a.x + nx * k, z: a.z + nz * k }; yaw = Math.atan2(a.x - q.x, a.z - q.z) + Math.PI / 2; }
      q.y = groundH(q.x, q.z); const h = (player?.height || 1.75) / 1.75, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx, reach = new THREE.Vector3(), eye = new THREE.Vector3(), work = { reach, aim() { const u = Math.sin(t * 1.7) * 0.03; reach.set(q.x + fx * 0.2 + rx * 0.66 * h, q.y + (1.3 + u) * h, q.z + fz * 0.2 + rz * 0.66 * h); }, show() {}, dispose() {} };          // the road is on the right hand
      const film = { t: 0, stop: false, done: () => false, step(dt, cam) { const n = innerWidth < innerHeight ? 1 : 0.8; eye.set(q.x + fx * 3.7 * n + rx * 1.5, 0, q.z + fz * 3.7 * n + rz * 1.5); eye.y = Math.max(q.y + 1.55, groundH(eye.x, eye.z) + 0.8); cam.position.copy(eye); cam.lookAt(q.x + rx * 0.35, q.y + (n === 1 ? 0.55 : 0.8), q.z + rz * 0.35); } };
      bathSpot = { ...q, yaw, off: true, work, film }; } });
  jests = makeJests({ view: () => heading + yawOff, scene, D, world, groundH, drawnH: (x, z) => world.drawnH(x, z), S: () => S, P: () => P, dir, toast, note: (x) => trail.note(x), U, hunger: () => U.hunger(S), night: () => nightNow, roam: () => !!roam,
    free: () => started && mode === 'hike' && !bath && !townWalk && !trailerOn && !clean && !beastNow() && !watchNow() && !flight.air && !fall && !rescue && !S.visit && !S.fest,
    clear: (s) => !SHELTERS.some((h) => Math.abs(h.m * D.MI - s) < 260) && !trail.points.some((q) => q.kind === 'town' && Math.abs(q.s - s) < 420),
    bed: (o) => bedOf({ bed: { ...o, col: { tent: ['#c8742a', '#5f7a35', '#2f7f8f', '#8a7558', '#2f5a3c'][o.n % 5], trim: '#3a3f45', ham: ['#2f7f8f', '#b5322e', '#5f7a35'][o.n % 3], tarpC: ['#5f7a35', '#8a7558', '#3a3f45'][o.n % 3], bag: '#2f5f9f' } } }),
    meet(line, gift, take) { bathStart(); bath.was = false; bathPanel('⛺ A hidden camp', `<p>${line}</p>`, [['cg:gift', gift], ['cg:bye', '👋 Leave them in peace']]); bath.game = (k) => { if (k === 'cg:gift') { take(); addHours(0.15); save(); } bathEnd(bath.after); }; } });
  fx = makeFx({ scene, camera, groundH, audio, dotTex: T.dot });
  lakes = makeLakes({ scene, D, groundH }); water = makeWater({ scene, D, groundH });
  waves = makeWaves({ scene, waterAt, trunks: (x, z, r) => { const o = [], q = world.trunkNear(x, z, r); if (q) o.push({ x: q.x, z: q.z, r: q.r }); return o; }, level: cfg.quality });
  fontanaLake = makeFontanaLake({ scene, world });
  bridges = makeBridges({ scene, D, groundH, world, getS: () => S.s, getDir: () => dir() });
  creeks = makeCreeks({ dry: (e) => trail.dry(e), scene, D, groundH, world, getS: () => S.s, getDir: () => dir(), points: [...trail.points.filter((e) => e.kind === 'water' && e.src === 'stream' && !e.big), ...trail.points.brooks.filter((e) => !e.big)], falls: D.META.vistas.filter(([, n]) => /falls|cascade/i.test(n || '')), dotTex: T.dot });
  await lp(90, 'Waking the wildlife…'); BEAST.warmBeasts(S.dog?.kind, DOGS[S.dog?.kind]); try { dexter(); } catch (e) { console.warn(e); }
  wildlife = makeWildlife({ scene, camera, groundH });
  smallWild = makeSmallWild({ scene, camera, world, creeks, drawnH, audio, path: (a) => { const s = S.s + a * dir(); if (s < 5 || s > D.TOTAL_M - 5) return null; const q = D.pathPos(s, {}), b = D.pathPos(s + 2 * dir(), {}), l = Math.hypot(b.x - q.x, b.z - q.z) || 1; return { x: q.x, z: q.z, fx: (b.x - q.x) / l, fz: (b.z - q.z) / l }; }, plop: (x, z, d) => audio.animal('aplop', 1, 0.6 * Math.min(1, 6 / (4 + d)), 0, 0),
    saw(k, fact) { spirit?.saw(k); const n = (S.seen ||= {}); if (n[k] || beastNow() || watchNow()) return true; if (toastT > 0 || mode !== 'hike') return false; n[k] = 1; toast(`${KINDS[k].e} ${KINDS[k].n}`, fact, 5); return true; } });
  raptors = makeRaptors({ scene, camera, world, groundH, audio, path: smallWild.path, saw: smallWild.saw });
  initDev({
    total: D.META.total, mile, dir, toast, close: closeAll, go: devGo, restore: devRestore, snapshot: () => JSON.stringify(S),
    places: () => [
      ...SHELTERS.map((h) => [h.m, h.n, '⛺']),
      ...D.META.landmarks.map(([m, n]) => [m, n, '⛰️']),
      ...D.META.vistas.filter(([, n]) => n).map(([m, n]) => [m, n, '👁️']),
      ...D.META.states.map(([m, n]) => [m, `Enter ${n}`, '🚩']),
      ...trail.points.filter((p) => p.kind === 'town').map((p) => [p.m, p.name, '🏘️']),
      ...trail.points.filter((p) => p.kind === 'piece').map((p) => [p.m, p.name, '🪨'])
    ]
  });
  town.env = { renderer, scene, camera, lights, audio, quality: () => cfg.quality, fest: () => trail.fest.info(), hour: () => S.hour, setHour: (h) => { S.hour = h; }, onParadeEnd: () => { if (mode === 'hike' || mode === 'event') toast('🎉 The parade rolls into the park', 'music, food trucks and a talent show until dark', 6); } };
  D.setFrame(S.s); buildPathIndex(S.s); world.setVistas(S.s);
  if (TRAILER) { S = Object.assign(fresh(), { mode: 'peaceful', name: 'Hypno', look: JSON.parse(JSON.stringify(presetById('hypno').look)) }); Gear.preset(S, 'hypno'); cfg.cine = 0; cfg.view = 'third'; cfg.weather = 'clear'; }
  ensurePlayer(); passers = makePassers({ D, scene, groundH, guest: () => (beastNow() || watchNow() || TRAILER ? null : spoonNext(S, mile()) || dixieNext(S, tempNow)) });
  spirit = makeSpirit({ box: $('boardBox'), S: () => S, scene, audio, toast, note: (x) => trail.note(x), closeAll, show: () => show('boardBox'), panel: () => !$('boardBox').classList.contains('hidden') && !!$('boardBox').querySelector('.spT'), track, url: GAME_URL, trail: 'Appalachian Trail', short: HERE, owner: isOwner, sharing: !TEST && !TRAILER && !PREVIEW, name: () => S.name, call: spiritCall, shot: (w, h) => (spiritNow() && (self ||= readyBeast(spiritNow()) ? newSelf(spiritNow()) : null) ? spiritShot(w, h) : portrait()),
    changed() { if (started) save(); }, at() { const on = !!self && !beastNow(), g = on ? self.group : player?.group; return { x: g ? g.position.x : P.x, y: g ? g.position.y : 0, z: g ? g.position.z : P.z, h: on ? self.h : (player?.height || 1.75), shown: on && g.visible }; },
    env: () => (!started || mode === 'title' || TRAILER || S.visit || S.fest ? null : { hour: S.hour, rise: sunNow.rise, set: sunNow.set, night: nightNow, rain: rainA, fog: fogNow, temp: tempNow, lb: U.weight(S), run: running, grade: roam ? 0 : D.gradeAt(S.s) * dir(), stand: mode === 'hike' && !walking && !townWalk && !bath && !fall && !rescue, wild: !!active?.wild, town: !!townScene, day: trail.day() }) });
  hikers = makeHikers({ dancing: () => dance?.sign || 0, spirit: spiritNow, bornBird, donorCheck: () => donor.check(true), audio: { ready: (n) => { audio.start(); audio.snd?.ready(n); }, animal: audio.animal }, act: (n) => self?.act(n), flight: () => flight, flyDo, airborne: (pose) => { if (!birdNow()) return {}; const F = flight.F; return { air: 1, v: flight.air ? Math.min(40, Math.max(0, F.alt) / 10) : 0, st: !flight.air ? pose : flight.perched ? 7 : F.air.soar ? 6 : 5 }; }, stop: () => setWalking(false), place: () => { const q = D.pathPos(S.s, {}), a = D.pathPos(Math.max(0, S.s - 2), {}), b = D.pathPos(Math.min(D.TOTAL_M, S.s + 2), {}), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / l, fz = (b.z - a.z) / l, yw = (self?.group.rotation.y ?? 0) - Math.atan2(fx, fz); return { o: roam ? (P.x - q.x) * -fz + (P.z - q.z) * fx : dir() * 0.9, y: Math.atan2(Math.sin(yw), Math.cos(yw)) }; }, S: () => S, scene, groundH, drawnH, camera, toast, save, closeAll, show, jump: (s) => { settle(); jump(s); hud(); }, mode: () => mode, pos: () => P, dir, clock: () => clockText(S.hour), canGo: () => !camp && !S.fest && (!roam || birdNow()) && (mode === 'hike' || mode === 'arrive'),
    ready: () => started && mode !== 'title' && !TRAILER && !!S.name, nearShelter: (m) => { let b = null; for (const h of SHELTERS) if (Math.abs(h.m - m) < 3 && (!b || Math.abs(h.m - m) < Math.abs(b.m - m))) b = h; return b?.n; }, wave: () => { cheerT = 1.8; if (spiritNow()) spiritCall(); }, self: () => (player?.group.visible ? player.group.position : null) }); $('hud').classList.toggle('mini', !!cfg.mini); setView(cfg.view === 'first' ? 'first' : 'third');
  $('quality').value = cfg.autoQ ? 'auto' : cfg.quality; $('cineSel').value = String(cfg.cine ? 1 : 0); $('weather').value = cfg.weather; $('dayLen').value = cfg.dayLen; $('hpd').value = cfg.hpd;
  $('hsSel').innerHTML = HSPEEDS.map(([v, n]) => `<option value="${v}">${n}</option>`).join(''); $('hsSel').value = cfg.hs;
  paceLabel(); advance.st = D.stateAt(mile()); heading = dirAt(S.s);
  await lp(92, 'Warming up the sun…');
  applyQuality(); warm();
  await lp(100, 'Ready');
  ease.start(); $('loading').classList.add('out'); setTimeout(() => { $('loading').style.display = 'none'; }, 650);
  if (S.hiked > 1) { $('go').textContent = `Continue at mile ${mile().toFixed(1)} (${S.sec ? 'section hike' : S.mode === 'peaceful' ? 'peaceful walk' : 'real hike'})`; $('go').classList.remove('hidden'); $('goPeace').querySelector('b').textContent = '🌿 New Peaceful Walk'; $('goReal').querySelector('b').textContent = '🥾 New Real Hike'; $('goSec').querySelector('b').textContent = '🧩 New Section Hike'; }
  show('title'); if (!TEST && !TRAILER) backupNote(); link.ready();
  tour = makeTutorial({ bird: birdNow, fly: { get on() { return flight.flying; }, get perched() { return flight.perched; }, get F() { return flight.F; }, turn: () => steerIn() + stick.turn, lift: () => (stick.lift ? liftNow() : 0) + (upK || keys.KeyW || keys.ArrowUp ? 1 : 0) - (dnK || keys.KeyS || keys.ArrowDown ? 1 : 0) }, mode: () => mode, walking: () => walking, yaw: () => yawOff, stop: () => setWalking(false), peaceful: () => S.mode === 'peaceful', awake: () => { lastInput = t; }, mini: (v) => { const was = !!cfg.mini; cfg.mini = v; $('hud').classList.toggle('mini', v); drawProfile.dirty = true; return was; } });
  $('howBtn').onclick = () => { closeAll(); if (mode !== 'hike') return toast('Finish what you are doing first', 'then open the menu again', 4); tour.start(); };
  sect = makeSect();
  const begin = (isNew) => {
    if (!started) { if (S.hiked > 1) track('resume', { mile: Math.round(homeHike().s / D.MI), mode: homeHike().mode }); else track('start', { mode: S.mode, type: S.type || 'hiker', route: S.route, preset: S.preset || '', dog: S.dog?.kind || 'none', pack: Gear.has(S, 'backpack') ? S.gear.backpack.v : 'none', tent: Gear.has(S, 'shelter') ? S.gear.shelter.v : 'none', ...(secOf(S) ? { sec: secOf(S).n, mile: Math.round(mile()) } : {}), ...lookSummary(S.look) }); }
    goFull(); started = true; mode = 'hike'; show('title', false); show('hud'); advance.st = D.stateAt(mile()); heading = dirAt(S.s); warm(); drawProfile.dirty = true; hudT = 0; save();
    toast(S.hiked > 1 ? 'Back on the trail' : S.sec ? S.sec.n : S.route === 'sobo' ? 'Mount Katahdin, Maine' : S.route === 'flip' ? 'Harpers Ferry, West Virginia' : 'Springer Mountain, Georgia', 'Tap Walk. Drag to look around, pinch or scroll to zoom.', 6);
    if (isNew === true && !TEST && !TRAILER) tour.offer();
  };
  const tapi = {
    D, S: () => S, cfg, trail,
    jump: (mi) => jump(mi * D.MI), walk: (v) => setWalking(v), look: (y, p) => { yawOff = y; pitchOff = p; }, dist: (d) => { cfg.camDist = d; }, fov: (f) => { trailerFov = f; },
    hour: (h) => { S.hour = ((h % 24) + 24) % 24; }, on: (b) => { trailerOn = b; if (b) cfg.cine = 0; },
    weather: (w) => { cfg.weather = w; fogNow = w === 'fog' ? 0.85 : 0; rainA = w === 'rain' ? 1 : 0; snowA = snowNow(); blizA = w === 'blizzard' ? 1 : 0; S.wet = w === 'rain' ? 1 : 0; },
    fire: (on) => { if (active) active.lit = on; }, freecam: (eye, at) => { trailerCam = eye ? { eye, at } : null; },
    fullscreen: () => { if (!document.fullscreenElement) toggleFull(); }, audioStart: () => audio.start()
  };
  if (window.__pane) window.__pane.eye = { ...tapi, shot: shotNow };      // one of the owner's four views
  if (TRAILER || TEST) trailer = makeTrailer(tapi);
  const kickoff = () => { audio.start(); };     // (full screen is asked for when the hike starts: asking on the title tap resized the page and ate the tap)
  const goFull = () => { if (!TEST && matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) toggleFull(); };
  if (TRAILER) { window.__trl = trailer; trailer.init(); begin(); }     // after goFull/kickoff exist (begin uses them)
  const askName = (then) => (TEST && !/[?&]names\b/.test(location.search) ? then() : named(S, then, save));      // no hiker without a trail name (trailname.js)
  $('go').onclick = () => { kickoff(); if (!TEST && !S.name && S.hiked < 1) trail.setup(() => { rebase(); begin(true); }, { lockMode: null }); else askName(() => begin()); };
  const fresh0 = (m, askSec) => {
    kickoff();
    if (S.hiked > 1) { const kept = { gear: S.gear, custom: S.custom, waterCap: S.waterCap, gearFx: S.gearFx, look: S.look, lookT: S.lookT, ownHiker: S.ownHiker, secs: S.secs }; forgetHome(); S = Object.assign(fresh(), kept); }
    S.mode = m; $('go').classList.add('hidden');       // one tap: the plan sheet opens; the saved hike is only replaced when you press Start there
    if (TEST) { begin(); return; }
    trail.setup(() => { rebase(); begin(true); }, { lockMode: m, mode: m, askSec });
  };
  $('goFest').onclick = () => { kickoff(); const title = !(S.hiked > 1); askName(() => { if (title) S.mode = 'peaceful'; begin(); trail.fest.visit(2, 12.7, title); }); };
  $('goPeace').onclick = () => fresh0('peaceful'); $('goReal').onclick = () => fresh0('challenge'); $('goSec').onclick = () => fresh0('challenge', true);
  if (TEST) {
    window.__game = { get sect() { return sect; }, B: BUILD, A: BEAST, scene, D, cars, get hikers() { return hikers; },
      get shelter() { return active; }, get sites() { return sites; },
      world, probe: { camp: () => active, makeCamp, bed: { bedOf, bedEditor }, spot: (k, r) => (k === 'hammock' ? hammockSpot(world, P.x, P.z, r) : tentSpot(world, P.x, P.z, r, k)), trees: (x, z, r) => world.standing(x, z, r), water: waterAt, swim: () => [swimOn, swimK, wade.depth, waves?.info], nearest: (x, z, r) => { const t = nearest(x, z, r); return t && { x: t.x, z: t.z, s: t.s }; }, path: (s) => D.pathPos(s, {}), ground: groundH, drawn: drawnH },
      landIn: () => fetchLand(true), LAND, force: FORCE, atm: ATM, fx, creeks, get lakes() { return lakes; }, wildlife, cine: { get k() { return cineK; }, input() { lastInput = t; }, idle() { lastInput = -99; } },
      get S() { return S; }, cfg, renderer, camera, trail, setup() { trail.setup(() => { rebase(); warm(); mode = 'hike'; show('title', false); show('hud'); }); }, mode: () => mode, start() { $('go').onclick(); },
      at(mi, o = {}) {
        jump(mi * D.MI); S.hour = o.hour ?? 10; cfg.weather = o.weather ?? 'clear'; yawOff = o.yaw ?? 0; pitchOff = o.pitch ?? 0; fogNow = o.weather === 'fog' ? 0.85 : o.weather === 'blizzard' ? 0.95 : 0; rainA = o.weather === 'rain' ? 1 : 0; snowA = snowNow(); blizA = o.weather === 'blizzard' ? 1 : 0; snowCover = o.weather === 'snow' || o.weather === 'blizzard' ? 0.9 : snowCover; S.wet = o.weather === 'rain' || o.weather === 'wet' ? 1 : 0; mode = 'hike';
        for (let i = 0; i < 4; i++) { t += 0.2; step(0.05); }
        toastT = 0; $('toast').style.opacity = 0; shadowT = 0; step(0.0001); hud();
        return { bio: lastBio, ele: D.eleAt(S.s), calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
      },
      run(sec, dt = 0.05) { noRender = true; for (let i = 0; i < sec / dt; i++) { t += dt; step(dt); } noRender = false; shadowT = 0; step(0.0001); hud(); return { mode, mile: mile(), walking }; },
      frame1(dt) { t += dt; step(dt); },   // one real frame (renders, keeps the normal shadow-update cadence)
      stepOnly(dt) { noRender = true; t += dt; step(dt); noRender = false; },
      get trailer() { return trailer; }, get town() { return town.live; },
      tscene(i) { trailer.setup(i); trailer.pose(i, 0); for (let k = 0; k < 6; k++) { t += 0.2; step(0.05); } shadowT = 0; step(0.0001); },
      tframe(i, ts, sim = 0.1) { trailer.pose(i, ts); noRender = true; t += sim; step(sim); noRender = false; shadowT = 0; step(0.0001); },
      get dog() { return dog; }, DOGS, get audio() { return audio; }, passerSays, toast, boardSnapshot, get self() { return self; }, Critter, get smallWild() { return smallWild; }, get tour() { return tour; }, pads, finish, finishCard, walk(v) { setWalking(v); }, turn: turnAround, setRun: setRunning, view: setView, get player() { return player; }, get passers() { return passers; }, creator, ensurePlayer,
      get flight() { return flight; }, stick, get spirit() { return spirit; }, get env() { return S; }, flyDo, takeOff, fly(u, d) { upK = u; dnK = d; }, get raptors() { return raptors; }, get farOut() { return farOut; }, steer(v) { steerL = v > 0; steerR = v < 0; }, get roam() { return roam; }, setRoam(x, z, yaw) { roam = null; mode = 'hike'; P.x = x; P.z = z; startRoam(yaw); }, get fall() { return fall; }, startFall, get rescue() { return rescue; }, get noRush() { return noRush; }, collapse, field, Food, selfieShot, kitchen, arrivePanel, wear: (k) => { rainA = k; },  healthTick, arrive, setNoRush, noRushTick, drinkTick, yellowTo, bathroom, eat, get bath() { return bath; }, privyNear, needsTick
    };
    window.__booted = true;
    window.__ready = true;
    return;
  }
  window.__vans = (code, st) => trail.vans(code, st);
  window.__booted = true;
  requestAnimationFrame((n) => { last = n; frame(n); });
}
boot().catch((e) => window.onerror(e.message));
