import * as THREE from 'three';
import * as D from './data.js';
import { ATM, makeSky, makeLights, applyTime } from './sky.js';
import { World, buildPathIndex, groundH, nearest, pads, QUALITY, uOpen } from './world.js';
import { biomeAt, rockiness, BIOME_NAME } from './biome.js';
import { makeTextures, loadPhoto } from './textures.js';
import { buildShelter } from './shelter.js';
import { SITES, buildSite } from './landmarks.js';
import { Post } from './post.js';
import { makeAudio } from './audio.js';
import { statsHTML, estimates, fmtHours } from './stats.js';
import { clamp, lerp, smooth, noise2 } from './util.js';
import B from '../data/blobs.js';

const $ = (id) => document.getElementById(id);
const TEST = /[?&#]test/.test(location.href);
const show = (id, on = true) => $(id).classList.toggle('hidden', !on);
const PACES = [[1, '1× real walk'], [2, '2× brisk'], [4, '4× fast'], [10, '10× time-lapse'], [25, '25× blur']];
const SHELTERS = D.META.shelters;

/* ---------- saved hike ---------- */
const fresh = () => ({ s: 0, hiked: 0, walkSec: 0, hikerSec: 0, restSec: 0, up: 0, down: 0, nights: 0, meals: 0, visited: [], done: {}, energy: 100, hour: 7.6, day: 1, wet: 0 });
let S = fresh(), started = false;
const cfg = { pace: 2, quality: matchMedia('(pointer: coarse)').matches ? 'med' : 'high', weather: 'auto', dayLen: 24, hpd: 8 };
try {
  const v = JSON.parse(localStorage.getItem('at-hike-v1'));
  if (v) { S = Object.assign(fresh(), v.S); Object.assign(cfg, v.cfg); }
} catch {}
const save = () => { if (TEST) return; try { localStorage.setItem('at-hike-v1', JSON.stringify({ S, cfg })); } catch {} };

/* ---------- renderer and scenes ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.autoClear = false;
const scene = new THREE.Scene(), farScene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, 1, 0.12, 3200), farCam = new THREE.PerspectiveCamera(68, 1, 120, 90000);
const lights = makeLights(scene), farLights = makeLights(farScene);
farLights.sun.castShadow = false;
farScene.add(makeSky());
const headlamp = new THREE.SpotLight(0xfff0d0, 0, 34, 0.55, 0.55, 1.2);
headlamp.position.set(0.1, 0.12, 0); camera.add(headlamp, headlamp.target); headlamp.target.position.set(0, -0.35, -4);
scene.add(camera);
const post = new Post(renderer);
const audio = makeAudio();
let world;

// drifting motes by day, fireflies by night
const MOTES = 220, moteGeo = new THREE.BufferGeometry(), motePos = new Float32Array(MOTES * 3);
for (let i = 0; i < MOTES * 3; i++) motePos[i] = Math.random() * 24 - 12;
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const moteMat = new THREE.PointsMaterial({ size: 0.035, color: 0xfff4c8, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
const motes = new THREE.Points(moteGeo, moteMat); motes.frustumCulled = false; scene.add(motes);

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
// showers come and go with the trail clock
const rainNow = () => cfg.weather === 'rain' ? 1 : cfg.weather === 'auto' ? clamp((noise2((S.day * 24 + S.hour + 2) / 4.5, 17.3) - 0.62) * 8, 0, 1) : 0;
// boggy ground that holds water whatever the weather: Vermont mud, Maine flats, NJ and Mahoosuc boardwalks
const boggy = (m) => (m > 1353 && m < 1356) || (m > 1600 && m < 1750 && noise2(m * 2.3, 41) > 0.62) || (m > 1933.75 && m < 1933.98) || (m > 2000 && noise2(m * 1.7, 9) > 0.6) ? 0.75 : 0;
let rainA = 0;

function resize() {
  const q = QUALITY[cfg.quality], pr = Math.min(window.devicePixelRatio || 1, q.pr), w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  post.setSize(Math.round(w * pr), Math.round(h * pr), q.msaa, cfg.quality !== 'low');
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
  world.setQuality(cfg.quality);
  resize();
}

/* ---------- player ---------- */
let walking = false, yawOff = 0, pitchOff = 0, heading = 0, gradeS = 0, phase = 0, curSpeed = 0, mode = 'title';
let active = null, pending = null, camp = null, toastT = 0, lastBio = '', hudT = 0, saveT = 0, shadowT = 0;
const P = new THREE.Vector3(), A = {}, Bp = {};
const tobler = (g) => 6 * Math.exp(-3.5 * Math.abs(g + 0.05)) / 3.6;     // m/s
const mile = () => S.s / D.MI;
const nextShelter = () => SHELTERS.find((sh) => sh.m * D.MI > S.s + 3 && !S.done[sh.m]);

function dirAt(s) {
  D.pathPos(Math.max(0, s - 2.5), A); D.pathPos(Math.min(D.TOTAL_M, s + 8), Bp);
  return Math.atan2(-(Bp.x - A.x), -(Bp.z - A.z));
}
function rebase() {
  if (active) { active.dispose(); active = null; }
  for (const o of sites.values()) o.dispose();
  sites.clear();
  pads.length = 0;
  D.setFrame(S.s); world.reset(); buildPathIndex(S.s); world.setVistas(S.s);
  heading = dirAt(S.s);
}
const sites = new Map();
function ensureSites() {
  for (const site of SITES) {
    const d = site.m * D.MI - S.s, want = d < 300 && d > -130;
    let o = sites.get(site);
    if (o && !want) { o.dispose(); sites.delete(site); o = null; }
    if (!o && want) { sites.set(site, buildSite(scene, world, site)); world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z); }
    if (d <= 45 && d > 0 && !S.seen?.[site.m] && !D.META.landmarks.some(([m]) => Math.abs(m - site.m) < 1)) { (S.seen ||= {})[site.m] = 1; toast(site.name, `mile ${site.m.toFixed(1)}`, 7); }
  }
}
function ensureShelter() {
  // build the next (or the current) shelter once it is within 350 m
  const sh = SHELTERS.find((h) => h.m * D.MI > S.s - 90);
  const near = sh && sh.m * D.MI - S.s < 350;
  if (active && (!near || active.data !== sh)) { active.dispose(); active = null; }
  if (near && !active) { active = buildShelter(scene, world, sh); world.update(P.x, P.z, S.s, 1); world.update(P.x, P.z, S.s, 25); world.compose(P.x, P.z); }
}

function toast(title, sub = '', secs = 5) { $('toast').innerHTML = title + (sub ? `<small>${sub}</small>` : ''); $('toast').style.opacity = 1; toastT = secs; }

function setWalking(v) {
  walking = v && mode === 'hike';
  $('walk').textContent = walking ? '⏸ Stop' : '▶ Walk';
  $('walk').classList.toggle('stop', walking);
}

function advance(dt) {
  const g = clamp(D.gradeAt(S.s), -0.45, 0.45);
  const tired = 1 - Math.max(0, 30 - S.energy) / 100;
  const base = tobler(g) * tired;
  curSpeed = base * cfg.pace;
  const before = S.s, y0 = D.eleAt(S.s);
  S.s = Math.min(D.TOTAL_M, S.s + curSpeed * dt);
  const moved = S.s - before, dy = D.eleAt(S.s) - y0;
  S.hiked += moved; S.walkSec += dt; S.hikerSec += base > 0 ? moved / base : 0;
  if (dy > 0) S.up += dy; else S.down -= dy;
  S.energy = Math.max(0, S.energy - (base > 0 ? moved / base / 3600 : 0) * 7 - Math.max(0, dy) * 0.022);
  phase += dt * Math.min(2.5, 1.25 + curSpeed * 0.28) * Math.PI;
  if (Math.floor((phase - 0.01) / Math.PI) !== Math.floor((phase - dt * 8) / Math.PI) && Math.floor(phase / Math.PI) !== advance.k) {
    advance.k = Math.floor(phase / Math.PI); audio.step(rockiness(mile(), lastBio) > 0.5, ATM.uPool.value);
  }
  for (const [m, name] of D.META.landmarks) if (before < m * D.MI && S.s >= m * D.MI) toast(name, `mile ${m.toFixed(1)} · ${Math.round(D.eleAt(m * D.MI) * 3.28084).toLocaleString()} ft`, 7);
  for (const [m, name] of D.META.vistas) if (before < m * D.MI && S.s >= m * D.MI && name) toast(name.replace(/ Vista$/, ''), 'official A.T. viewpoint — look around', 5);
  const st = D.stateAt(mile()); if (advance.st && advance.st !== st) toast('Entering ' + st, `mile ${mile().toFixed(1)}`, 6); advance.st = st;
  if (active && !S.done[active.data.m] && S.s >= active.s - 2) arrive();
  if (S.s >= D.TOTAL_M) finish();
}

/* ---------- shelters ---------- */
function arrive() {
  const sh = active.data;
  S.s = active.s - 2;
  setWalking(false); mode = 'arrive'; $('bottom').style.visibility = 'hidden';
  if (!S.visited.includes(sh.m)) S.visited.push(sh.m);
  const nx = SHELTERS.find((h) => h.m > sh.m + 0.05);
  const e = estimates(S, mile(), cfg.hpd);
  $('arrive').innerHTML = `<h2>${sh.n}</h2><p>Mile ${sh.m.toFixed(1)} · ${sh.e.toLocaleString()} ft · ${D.stateAt(sh.m)}${sh.off ? ' · off the A.T. on a side trail' : ''}</p>
    <p>${nx ? `Next: <b>${nx.n}</b>, ${(nx.m - sh.m).toFixed(1)} miles on${e ? ` (about ${fmtHours((nx.m - sh.m) / e.mph)} of hiking)` : ''}.` : 'The last shelter before Katahdin.'}</p>
    <p>Energy ${Math.round(S.energy)}% · ${clockText(S.hour)}</p>
    <div class="choices"><button data-act="sleep">🏕️ Stay the night</button><button data-act="eat">🥪 Eat and continue</button><button data-act="pass">🥾 Pass it by</button></div>`;
  show('arrive');
}
$('arrive').addEventListener('click', (ev) => {
  const act = ev.target.dataset.act; if (!act || !active) return;
  S.done[active.data.m] = 1; show('arrive', false); $('bottom').style.visibility = '';
  if (act === 'pass') { mode = 'hike'; setWalking(true); return; }
  $('fade').style.opacity = 1;
  setTimeout(() => {
    mode = 'camp'; camp = { type: act, t: 0, from: S.hour };
    yawOff = pitchOff = 0; active.lit = act === 'sleep';
    if (act === 'sleep') { camp.hours = ((7.3 - S.hour + 24) % 24) || 24; if (camp.hours < 6) camp.hours += 24; }
    else { camp.hours = 0.4; S.meals++; }
    show('hud', false); show('camp');
    $('camp').innerHTML = act === 'sleep' ? `<h2>A night at ${active.data.n}</h2><p id="campText">Boots off. The fire crackles.</p><div class="choices"><button id="campGo">Sleep until morning</button></div>`
      : `<h2>Lunch at ${active.data.n}</h2><p id="campText">Peanut butter, tortillas and cold spring water.</p><div class="choices"><button id="campGo">Shoulder the pack</button></div>`;
    $('fade').style.opacity = 0;
  }, 900);
  save();
});
$('camp').addEventListener('click', (ev) => {
  if (ev.target.id !== 'campGo' || !camp || camp.leaving) return;
  if (camp.type === 'sleep' && !camp.sleeping) { camp.sleeping = true; camp.t = 0; ev.target.disabled = true; $('campText').textContent = 'Sleeping… the stars wheel over the ridge.'; return; }
  if (camp.type === 'eat') S.energy = Math.min(100, S.energy + 55);
  leaveCamp();
});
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
  setWalking(false); mode = 'finish';
  $('statsBox').innerHTML = `<h2>Katahdin. You made it.</h2><p>2,197.9 miles from Springer Mountain.</p>` + statsHTML(S, mile(), cfg.hpd, SHELTERS.length) + '<div class="choices"><button data-close>Take in the view</button></div>';
  show('statsBox');
}

/* ---------- interface ---------- */
const clockText = (h) => { const m = Math.floor(h * 60), H = Math.floor(m / 60) % 24; return `${H % 12 || 12}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };
function closeAll() { for (const id of ['menu', 'guide', 'statsBox']) show(id, false); if (mode === 'finish') mode = 'hike'; }
document.addEventListener('click', (e) => { if (e.target.hasAttribute?.('data-close')) closeAll(); });
$('walk').onclick = () => { audio.start(); setWalking(!walking); };
const paceLabel = () => { $('pace').textContent = '⏩ ' + (PACES.find((p) => p[0] === cfg.pace) || PACES[1])[1]; };
$('pace').onclick = () => { const i = PACES.findIndex((p) => p[0] === cfg.pace); cfg.pace = PACES[(i + 1) % PACES.length][0]; paceLabel(); save(); };
const openStats = () => { $('statsBox').innerHTML = '<h2>Trail stats</h2>' + statsHTML(S, mile(), cfg.hpd, SHELTERS.length) + '<div class="choices"><button data-close>Close</button></div>'; show('statsBox'); };
$('statsBtn').onclick = () => { closeAll(); openStats(); };
$('menuBtn').onclick = () => { closeAll(); $('time').value = S.hour; $('clockLabel').textContent = clockText(S.hour); show('menu'); };
$('quality').onchange = (e) => { cfg.quality = e.target.value; applyQuality(); save(); };
$('weather').onchange = (e) => { cfg.weather = e.target.value; save(); };
$('dayLen').onchange = (e) => { cfg.dayLen = +e.target.value; save(); };
$('hpd').onchange = (e) => { cfg.hpd = +e.target.value; save(); };
$('time').oninput = (e) => { S.hour = +e.target.value; $('clockLabel').textContent = clockText(S.hour); };
$('snack').onclick = () => { S.energy = Math.min(100, S.energy + 20); S.meals++; closeAll(); toast('Trail mix', `energy ${Math.round(S.energy)}%`, 3); };
$('sound').onclick = () => { audio.start(); $('sound').textContent = audio.toggle() ? '🔊 Sound: on' : '🔇 Sound: off'; };
function toggleFull() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
}
$('full').onclick = toggleFull;
let restartArm = 0;
$('restart').onclick = () => {
  if (performance.now() - restartArm > 4000) { restartArm = performance.now(); $('restart').textContent = 'Tap again to erase this hike'; return; }
  S = fresh(); $('restart').textContent = '↺ Start over at Springer'; closeAll(); camp = null; rebase(); warm(); save();
};
$('guideBtn').onclick = () => {
  closeAll(); show('guide');
  $('guideList').innerHTML = SHELTERS.map((h, i) => `<button data-i="${i}"><span>${S.visited.includes(h.m) ? '✓ ' : ''}${h.n} <small>${D.stateAt(h.m)}</small></span><b>mi ${h.m.toFixed(1)}</b></button>`).join('');
  const i = Math.max(0, SHELTERS.findIndex((h) => h.m * D.MI > S.s));
  $('guideList').children[i]?.scrollIntoView({ block: 'center' });
};
$('guideList').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const h = SHELTERS[+b.dataset.i];
  delete S.done[h.m];
  jump(Math.max(0, h.m * D.MI - 45)); closeAll(); toast(h.n, `mile ${h.m.toFixed(1)} · walk on to arrive`, 5);
};
function jump(s) { setWalking(false); S.s = s; yawOff = pitchOff = 0; advance.st = D.stateAt(mile()); rebase(); warm(); drawProfile.dirty = true; }

// look around by dragging
let drag = null;
$('view').addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; $('view').setPointerCapture(e.pointerId); audio.start(); });
$('view').addEventListener('pointermove', (e) => {
  if (!drag) return;
  yawOff -= (e.clientX - drag[0]) * 0.0048; pitchOff = clamp(pitchOff - (e.clientY - drag[1]) * 0.0035, -0.9, 0.9);
  drag = [e.clientX, e.clientY];
});
$('view').addEventListener('pointerup', () => drag = null);
$('view').addEventListener('pointercancel', () => drag = null);
$('view').addEventListener('dblclick', () => { yawOff = pitchOff = 0; });
const keys = {};
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if ((e.code === 'KeyW' || e.code === 'Space' || e.code === 'ArrowUp') && !e.repeat) { e.preventDefault(); audio.start(); setWalking(!walking); }
  if (e.code === 'KeyF') toggleFull();
  if (e.code === 'Escape') closeAll();
});
addEventListener('keyup', (e) => keys[e.code] = false);

/* ---------- elevation profile ---------- */
function drawProfile() {
  const c = $('profile'), w = c.clientWidth, h = c.clientHeight, pr = Math.min(2, devicePixelRatio || 1);
  if (!w) return;
  if (c.width !== Math.round(w * pr)) { c.width = w * pr; c.height = h * pr; }
  const g = c.getContext('2d'); g.setTransform(pr, 0, 0, pr, 0, 0); g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(12,22,15,.55)'; g.beginPath(); g.roundRect(0, 0, w, h, 10); g.fill();
  const a = S.s - 1 * D.MI, b = S.s + 6 * D.MI, N = 140, ys = [];
  for (let i = 0; i <= N; i++) { const s = a + (b - a) * i / N; ys.push(D.eleAt(clamp(s, 0, D.TOTAL_M))); }
  let lo = Math.min(...ys), hi = Math.max(...ys); const pad = Math.max(0, 180 - (hi - lo)) / 2; lo -= pad; hi += pad;
  const X = (s) => (s - a) / (b - a) * w, Y = (e) => h - 6 - (e - lo) / (hi - lo) * (h - 22);
  g.beginPath(); g.moveTo(0, h);
  ys.forEach((e, i) => g.lineTo(i / N * w, Y(e))); g.lineTo(w, h); g.closePath();
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(190,200,110,.8)'); gr.addColorStop(1, 'rgba(70,100,50,.35)'); g.fillStyle = gr; g.fill();
  g.font = '10px system-ui'; g.fillStyle = '#f3efe2';
  for (const sh of SHELTERS) {
    const s = sh.m * D.MI; if (s < a || s > b) continue;
    const x = X(s), y = Y(D.eleAt(s));
    g.fillStyle = '#ffd36a'; g.beginPath(); g.moveTo(x - 4, y - 3); g.lineTo(x, y - 10); g.lineTo(x + 4, y - 3); g.fill();
  }
  g.fillStyle = '#ff6a4a'; g.beginPath(); g.arc(X(S.s), Y(D.eleAt(S.s)), 4, 0, 7); g.fill();
  g.fillStyle = 'rgba(243,239,226,.85)'; g.textAlign = 'left'; g.fillText(`${Math.round(hi * 3.28084).toLocaleString()} ft`, 6, 12);
  g.textAlign = 'right'; g.fillText('next 6 miles →', w - 6, 12);
}

function hud() {
  const m = mile(), ft = Math.round(D.eleAt(S.s) * 3.28084), g = D.gradeAt(S.s) * 100;
  $('mile').innerHTML = `${m.toFixed(2)} <small>mi</small>`;
  const e = estimates(S, m, cfg.hpd);
  $('right').innerHTML = `${ft.toLocaleString()} ft · ${g >= 0.5 ? '↗' : g <= -0.5 ? '↘' : '→'} ${Math.abs(g).toFixed(0)}%<br>Day ${S.day} · ${clockText(S.hour)} · ⚡${Math.round(S.energy)}%<br>${BIOME_NAME[lastBio] || ''} · ${D.stateAt(m)}`;
  $('fill').style.width = (m / D.META.total * 100).toFixed(3) + '%';
  $('pct').textContent = (m / D.META.total * 100).toFixed(2) + '%';
  const nx = SHELTERS.find((h) => h.m > m + 0.002);
  $('next').innerHTML = (nx ? `⛺ ${nx.n} in <b>${(nx.m - m).toFixed(1)} mi</b>` : '🏔️ Katahdin ahead') + (e ? ` · thru-hike ≈ <b>${Math.round(e.days)} days</b> at ${e.mph.toFixed(1)} mph` : '');
  drawProfile();
}

/* ---------- frame ---------- */
let noRender = false;
let t = 0, last = performance.now(), fogNow = 0;
function frame(now) {
  if (!TEST) requestAnimationFrame(frame);
  const dt = Math.min(0.06, Math.max(0, (now - last) / 1000)); last = now; t += dt;
  step(dt);
}
function step(dt) {
  const paused = !$('menu').classList.contains('hidden') || !$('guide').classList.contains('hidden') || !$('statsBox').classList.contains('hidden');
  if (mode === 'hike') {
    if (walking && !paused) advance(dt);
    else { curSpeed = 0; if (!paused && started) S.restSec += dt; }
    if (!paused && cfg.dayLen) { const h = S.hour + dt * 24 / (cfg.dayLen * 60); if (h >= 24) S.day++; S.hour = h % 24; }
  } else if (mode === 'camp') {
    camp.t += dt;
    if (camp.sleeping) {
      const k = Math.min(1, camp.t / 11), before = S.hour;
      S.hour = (camp.from + camp.hours * smooth(0, 1, k)) % 24;
      if (S.hour < before) S.day++;
      active.lit = k < 0.6;
      if (k >= 1) { camp.sleeping = false; camp.type = 'done'; S.nights++; S.energy = 100; $('campText').textContent = 'Morning. Mist in the hollows and birds in the canopy.'; const b = $('campGo'); b.disabled = false; b.textContent = 'Hit the trail'; save(); }
    }
  }
  if (keys.ArrowLeft) yawOff += dt * 1.8;
  if (keys.ArrowRight) yawOff -= dt * 1.8;

  // where are we
  D.pathPos(S.s, P);
  if (Math.hypot(P.x, P.z) > 3500) { rebase(); D.pathPos(S.s, P); warm(); }
  ensureShelter(); ensureSites();
  const ele = P.y, lat = D.latAt(S.s), m = mile();
  lastBio = biomeAt(m, D.eleAt(S.s), lat);
  world.update(P.x, P.z, S.s, 2);

  // weather and light
  const morning = Math.exp(-((S.hour - 6.8) ** 2) / 3);
  let fog = cfg.weather === 'clear' || cfg.weather === 'wet' ? 0 : cfg.weather === 'rain' ? 0.3 : cfg.weather === 'fog' ? 0.85 : clamp((noise2(m * 0.22, S.day * 3.7) - 0.55) * 3.2, 0, 1) * (lastBio === 'sprucefir' ? 1 : 0.7);
  if (cfg.weather === 'auto') fog = Math.max(fog, morning * 0.45);
  fogNow = lerp(fogNow, fog, Math.min(1, dt * 0.6));
  if (mode !== 'title') {
    rainA = lerp(rainA, rainNow(), Math.min(1, dt * 0.5));
    if (cfg.weather === 'wet') S.wet = 1;
    else if (rainA > 0.2) S.wet = Math.min(1, S.wet + dt * rainA / 25);      // puddles fill in half a minute
    else if (!paused) S.wet = Math.max(0, S.wet - dt / (camp?.sleeping ? 12 : 300));      // and take five minutes to dry
  }
  ATM.uRain.value = rainA; ATM.uWet.value = S.wet || 0;
  ATM.uPool.value = lastBio === 'snow' ? 0 : Math.max(S.wet || 0, boggy(m));
  uOpen.value = ['bald', 'alpine', 'ledge'].includes(lastBio) ? 0.95 : 0.5;
  const { night } = applyTime(S.hour, fogNow, lights, farLights, rainA);
  ATM.uTime.value = t;
  ATM.uMist.value = 0.00006 + fogNow * fogNow * 0.02 + rainA * 0.0022;
  ATM.uMistY.value = ele;
  headlamp.intensity = night * (mode === 'camp' ? 0 : 34);

  // camera
  const want = dirAt(S.s);
  let diff = Math.atan2(Math.sin(want - heading), Math.cos(want - heading));
  heading += diff * Math.min(1, dt * (1.4 + curSpeed * 0.25));
  gradeS = lerp(gradeS, clamp(D.gradeAt(S.s) * D.VEX, -0.55, 0.55), Math.min(1, dt * 2));
  const bob = walking ? Math.min(1, curSpeed) : 0;
  camera.position.set(P.x + Math.cos(heading) * Math.sin(phase) * 0.035 * bob, 0, P.z - Math.sin(heading) * Math.sin(phase) * 0.035 * bob);
  camera.position.y = groundH(P.x, P.z) + 1.68 + Math.abs(Math.sin(phase)) * 0.055 * bob;
  camera.rotation.set(Math.atan(gradeS) * (gradeS < 0 ? 0.5 : 0.22) - 0.03 + pitchOff, heading + yawOff, Math.sin(phase) * 0.004 * bob, 'YXZ');
  if (mode === 'camp' && active) {
    const v = active.views[camp.type === 'eat' ? 'eat' : 'sleep'];
    camera.position.copy(v.eye); camera.lookAt(v.at);
    camera.rotation.y += yawOff; camera.rotation.x += pitchOff;
  } else if (mode === 'arrive' && active) {
    const v = active.views.arrive.at, ty = Math.atan2(-(v.x - camera.position.x), -(v.z - camera.position.z));
    const d = Math.atan2(Math.sin(ty - heading - yawOff), Math.cos(ty - heading - yawOff));
    if (!drag) yawOff += d * Math.min(1, dt * 1.5);
  }
  // ease the view forward again while walking
  if (walking && !drag && Math.abs(yawOff) < 0.5) { yawOff *= 1 - Math.min(1, dt * 0.8); pitchOff *= 1 - Math.min(1, dt * 0.8); }
  camera.updateMatrixWorld();
  farCam.position.copy(camera.position); farCam.quaternion.copy(camera.quaternion); farCam.updateMatrixWorld();

  if (active) active.tick(t, night);
  for (const o of sites.values()) o.tick(t, night);
  // shadows follow the hiker
  const sun = lights.sun;
  shadowT -= dt;
  if (shadowT <= 0) {
    shadowT = 0.12;
    const fx = -Math.sin(heading + yawOff), fz = -Math.cos(heading + yawOff);
    sun.target.position.set(camera.position.x + fx * 16, camera.position.y - 1.5, camera.position.z + fz * 16);
    sun.position.copy(sun.target.position).addScaledVector(lights.dir, 70);
    sun.target.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true;
  }
  farLights.sun.position.copy(farLights.dir);

  // motes
  for (let i = 0; i < MOTES; i++) {
    const k = i * 3;
    motePos[k] += Math.sin(t * 0.7 + i) * dt * 0.25; motePos[k + 1] += Math.cos(t * 0.9 + i * 1.3) * dt * 0.18; motePos[k + 2] += Math.cos(t * 0.5 + i) * dt * 0.25;
    for (let a = 0; a < 3; a++) { const c = a === 0 ? camera.position.x : a === 1 ? camera.position.y : camera.position.z, r = a === 1 ? 3 : 12; let d = motePos[k + a] - c; if (d > r) motePos[k + a] -= r * 2; else if (d < -r) motePos[k + a] += r * 2; }
  }
  moteGeo.attributes.position.needsUpdate = true;
  motes.visible = rainA < 0.15;
  fallRain(dt, rainA);
  moteMat.color.set(night > 0.5 ? 0xc8ff60 : 0xfff0c0);
  moteMat.size = night > 0.5 ? 0.12 : 0.035;
  moteMat.opacity = night > 0.5 ? 0.55 + 0.4 * Math.sin(t * 2.2) : 0.45 * (1 - fogNow);

  audio.tick(dt, { night, open: ['bald', 'alpine', 'ledge', 'snow'].includes(lastBio) ? 1 : 0, fire: !!active?.lit, t, rain: rainA });
  if (!noRender) post.render(scene, camera, farScene, farCam, night);

  if ((toastT -= dt) <= 0) $('toast').style.opacity = 0;
  if ((hudT -= dt) <= 0) { hudT = 0.25; hud(); }
  if ((saveT -= dt) <= 0 && started) { saveT = 3; save(); }
}

// build the surroundings before showing them
function warm() {
  D.pathPos(S.s, P);
  ensureShelter(); ensureSites();
  for (let i = 0; i < 3; i++) world.update(P.x, P.z, S.s, 200);
  world.compose(P.x, P.z);
  shadowT = 0;
}

async function boot() {
  await D.loadData(B);
  const T = makeTextures(await loadPhoto());
  world = new World(scene, farScene, T);
  world.dot = T.dot;
  moteMat.map = T.dot; moteMat.needsUpdate = true;
  D.setFrame(S.s); buildPathIndex(S.s); world.setVistas(S.s);
  $('quality').value = cfg.quality; $('weather').value = cfg.weather; $('dayLen').value = cfg.dayLen; $('hpd').value = cfg.hpd;
  paceLabel(); advance.st = D.stateAt(mile()); heading = dirAt(S.s);
  applyQuality(); warm();
  $('loading').style.display = 'none';
  if (S.hiked > 1) $('go').textContent = `Continue at mile ${mile().toFixed(1)}`;
  show('title');
  $('go').onclick = () => { started = true; mode = 'hike'; show('title', false); show('hud'); audio.start(); if (matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) toggleFull(); toast(S.hiked > 1 ? 'Back on the trail' : 'Springer Mountain, Georgia', 'Tap Walk. Drag to look around.', 6); hudT = 0; };
  if (TEST) {
    window.__game = {
      get S() { return S; }, cfg, renderer, camera, world, start() { $('go').onclick(); },
      at(mi, o = {}) {
        jump(mi * D.MI); S.hour = o.hour ?? 10; cfg.weather = o.weather ?? 'clear'; yawOff = o.yaw ?? 0; pitchOff = o.pitch ?? 0; fogNow = o.weather === 'fog' ? 0.85 : 0; rainA = o.weather === 'rain' ? 1 : 0; S.wet = o.weather === 'rain' || o.weather === 'wet' ? 1 : 0; mode = 'hike';
        for (let i = 0; i < 4; i++) { t += 0.2; step(0.05); }
        toastT = 0; $('toast').style.opacity = 0; shadowT = 0; step(0.0001); hud();
        return { bio: lastBio, ele: D.eleAt(S.s), calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
      },
      run(sec, dt = 0.05) { noRender = true; for (let i = 0; i < sec / dt; i++) { t += dt; step(dt); } noRender = false; shadowT = 0; step(0.0001); hud(); return { mode, mile: mile(), walking }; },
      walk(v) { setWalking(v); }
    };
    window.__booted = true;
    window.__ready = true;
    return;
  }
  window.__booted = true;
  requestAnimationFrame((n) => { last = n; frame(n); });
}
boot().catch((e) => window.onerror(e.message));
