// The hiker creator: a lit turntable and a panel of choices. Changes show on the model as you make them.
import * as THREE from 'three';
import { Person } from './person.js';
import { hasFaces } from './body.js';
import { ATM } from '../sky.js';
import * as K from './looks.js';
import { HIKER_PRESETS } from '../presets.js';
import { TATTOO_SPOTS, TATTOOS, inkIcon } from './wear.js';
import { ITEMS, GROWN, prepare, ready } from './wardrobe.js';
import { file } from '../util.js';
import { SK, SKC, cleanSkin } from './fineskin.js';
import { POSE, PHYS } from './pose.js';
import { SCULPT_GROUPS, sculptReady, fetchSculpt } from './sculpt.js';
import { dressPack, buildPack, packSize } from './pack.js';
import { sharedHiker, sameLook } from '../myhiker.js';
import { SPIRITS, LAST, readSpirit, doneOf } from '../spirits.js';
import { spiritCss, pickHtml, spiritBody } from '../spirit.js';
import { Critter, readyBeast } from '../menagerie.js';
import THUMBS from './thumbs.json';

const CSS = `
#creator{position:fixed;inset:0;z-index:12;display:grid;grid-template-columns:minmax(0,1fr) min(430px,44vw);grid-template-rows:minmax(0,1fr);overflow:hidden;background:radial-gradient(120% 90% at 30% 35%,#3c4a3a 0%,#1b241c 55%,#0f1510 100%);color:#f3efe2}
#creator .stage{position:relative;min-height:0;min-width:0;overflow:hidden}
#creator canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
#creator .cams{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
#creator .cams button{padding:7px 12px;font-size:13px}#creator .cams button.on{background:rgba(108,132,52,.9)}
#creator .busy{position:absolute;left:14px;top:12px;font:italic 14px Georgia,serif;opacity:0;transition:opacity .2s;text-shadow:0 1px 4px #000}
#creator .busy.on{opacity:.85}
#creator .tag{position:absolute;right:14px;top:12px;text-align:right;font-size:12.5px;opacity:.8;text-shadow:0 1px 4px #000}
#creator .tag b{font:600 18px Georgia,serif;display:block;opacity:1}
#creator .side{display:flex;flex-direction:column;min-height:0;min-width:0;overflow:hidden;background:rgba(12,20,14,.88);border-left:1px solid rgba(240,232,200,.16)}
#creator .head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px 6px}
#creator h2{margin:0;font:600 22px Georgia,serif}
#creator .io{display:flex;gap:6px;padding:0 14px 4px}#creator .io button{font-size:12px;padding:5px 10px}
#creator .btl{display:flex;gap:6px;padding:2px 14px 6px;align-items:stretch}#creator .btl textarea{flex:1;min-width:0;resize:none;font:12.5px/1.35 system-ui;border-radius:10px;padding:7px 9px;background:rgba(240,232,200,.08);color:inherit;border:1px solid rgba(240,232,200,.25)}#creator .btl button{flex:none;font-size:12.5px;padding:6px 12px}
#creator .presets{display:flex;gap:6px;gap:6px;overflow-x:auto;padding:4px 14px 8px;scrollbar-width:thin}
#creator .presets button{flex:none;font-size:12.5px;padding:6px 11px}
#creator .tabs{display:flex;gap:2px;padding:0 10px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid rgba(240,232,200,.15)}
#creator .tabs button{flex:1 0 auto;border:none;border-radius:10px 10px 0 0;background:none;padding:9px 7px;font-size:13px;opacity:.7}
#creator .tabs button.on{background:rgba(240,232,200,.1);opacity:1;box-shadow:inset 0 -2px 0 #d9b24a}
#creator .body{flex:1;overflow-y:auto;padding:6px 16px 16px;min-height:0}
#creator .row{display:block;border:none;padding:9px 0 3px}
#creator .lab{display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;opacity:.92}
#creator .lab i{font-style:normal;opacity:.7}
#creator .seg{display:flex;flex-wrap:wrap;gap:5px}
#creator .seg button{padding:6px 11px;font-size:13px;border-radius:16px}
#creator .seg button.on{background:rgba(108,132,52,.92);border-color:#c8dc8a}
#creator input[type=range]{width:100%;max-width:none;accent-color:#a9c45a;background:none;border:none;padding:0;height:26px;pointer-events:none}
#creator .rng{touch-action:pan-y;padding:4px 0;cursor:pointer}
#creator .sw{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
#creator .sw button{width:28px;height:28px;padding:0;border-radius:50%;border:2px solid rgba(255,255,255,.25)}
#creator .sw button.on{border-color:#fff;box-shadow:0 0 0 2px #d9b24a}
#creator .sw input[type=color]{width:30px;height:30px;padding:0;border:none;background:none;border-radius:50%}
#creator .pics{display:grid;grid-auto-flow:column;grid-template-rows:repeat(2,auto);justify-content:start;gap:6px;overflow-x:auto;overscroll-behavior-x:contain;padding:2px 2px 8px;margin:0 -16px;padding-inline:16px;scrollbar-width:thin;scroll-snap-type:x proximity;scroll-padding-inline:16px}
#creator .pics.one{grid-template-rows:auto}
#creator .pics button{width:78px;padding:3px 3px 4px;border-radius:12px;border:1.5px solid rgba(240,232,200,.14);background:rgba(240,232,200,.06);font-size:10.5px;line-height:1.15;display:flex;flex-direction:column;align-items:center;gap:2px;scroll-snap-align:start}
#creator .pics button b{display:block;width:70px;height:70px;border-radius:9px;background-repeat:no-repeat;font:400 26px/70px system-ui;text-align:center;opacity:1}
#creator .pics button span{display:block;width:100%;height:24px;overflow:hidden;text-align:center;opacity:.86}
#creator .pics button.on{background:rgba(108,132,52,.55);border-color:#d9b24a;box-shadow:0 0 0 1.5px #d9b24a}
#creator .pics.packs button{width:96px}#creator .pics.packs button canvas{position:static;width:84px;height:84px;cursor:pointer}
#creator .chips{display:flex;gap:5px;margin:0 0 7px;overflow-x:auto;scrollbar-width:none}#creator .chips button{flex:none;padding:5px 12px;font-size:12px;border-radius:14px}#creator .chips button.on{background:rgba(217,178,74,.9);color:#1d2417}
#creator .ready{display:none;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:2px 14px 12px}
#creator .side.pick .body{display:none}#creator .side.pick .ready{display:block}
#creator .ready .pics{grid-auto-flow:row;grid-template-rows:none;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));justify-content:stretch;max-height:none;overflow:visible;margin:0;padding:2px 0 8px}#creator .ready .pics button{width:auto}
#creator .ready .io,#creator .ready .btl{padding-inline:0}#creator .ready .io{align-items:center;flex-wrap:wrap;margin-top:6px}#creator .ready .hpdog{min-height:36px;font-size:13px;margin:0}#creator .ready .hpdog input{width:22px;height:22px;margin:0;accent-color:#a9c45a}#creator .ready .more{margin-top:8px}#creator .ready .more>summary{padding-inline:0}
#creator .head,#creator .tabs,#creator .all4,#creator .foot,#creator .bring{flex:none}
body:has(#creator) #devTag{display:none}
#creator .cred{font-size:12px;line-height:1.5;padding:0 14px 8px}#creator .cred a{color:#d6e6a0}
@media (pointer:fine){#creator .body .pics{grid-auto-flow:row;grid-template-rows:none;grid-template-columns:repeat(auto-fill,78px);justify-content:space-between;max-height:356px;overflow:hidden auto;overscroll-behavior:contain}#creator .body .pics.one{grid-template-rows:none;max-height:none}}
#creator .ink{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}
#creator .ink button{padding:4px;border-radius:10px;font-size:11px;display:flex;flex-direction:column;align-items:center;gap:2px}
#creator .ink button.on{background:rgba(108,132,52,.92)}
#creator .ink canvas{position:static;width:40px;height:40px;cursor:pointer;background:#e8dcc8;border-radius:6px}
#creator .sec{margin:14px 0 0;padding-top:8px;border-top:1px solid rgba(240,232,200,.15);font:600 15px Georgia,serif;color:#e6cf85}
#creator .note{font-size:12.5px;opacity:.78;margin:8px 0}
#creator .foot{display:flex;gap:8px;padding:10px 14px max(12px,env(safe-area-inset-bottom));border-top:1px solid rgba(240,232,200,.15)}
#creator .foot button{flex:1}
#creator .all4{display:flex;align-items:center;gap:10px;min-height:40px;padding:4px 14px 0;font-size:13.5px;cursor:pointer;border-top:1px solid rgba(240,232,200,.15)}#creator .all4 input{width:22px;height:22px;margin:0;accent-color:#a9c45a}#creator .all4~.foot{border-top:none}#creator .bring{margin:4px 14px 0;padding:9px 12px;font-size:13px}#creator .bring[hidden]{display:none}
#creator .more>summary{cursor:pointer;list-style:none;padding:3px 14px 6px;font-size:12.5px;opacity:.8}#creator .more>summary::-webkit-details-marker{display:none}#creator .more>summary::before{content:'▸ '}#creator .more[open]>summary::before{content:'▾ '}
@media (max-aspect-ratio:1/1){#creator{grid-template-columns:minmax(0,1fr);grid-template-rows:34% minmax(0,1fr)}#creator .head{padding:6px 14px 2px}#creator h2{font-size:19px}#creator .head button{padding:5px 10px;font-size:12.5px}#creator .tabs button{padding:6px 7px;font-size:12.5px}#creator .body{padding:2px 14px 10px}#creator .row{padding:4px 0 0}#creator .body .pics{margin:0 -14px;padding-inline:14px;scroll-padding-inline:14px}#creator .lab{margin-bottom:2px}#creator .rng{padding:0}#creator input[type=range]{height:22px}#creator .seg button{padding:5px 10px;font-size:12.5px}#creator .foot{padding:6px 12px max(8px,env(safe-area-inset-bottom))}#creator .foot button{padding:8px 12px}#creator .cams{flex-wrap:nowrap;gap:4px;bottom:5px}#creator .cams button{padding:4px 8px;font-size:11.5px;white-space:nowrap}#creator .tag{top:6px;font-size:11px}#creator .tag b{font-size:15px}#creator .side{border-left:none;border-top:1px solid rgba(240,232,200,.16)}#creator .cams{left:6px;right:6px;transform:none;bottom:8px}#creator .cams button{flex:1 1 auto;min-width:0;padding:6px 3px;font-size:12.5px}}
@media (max-height:520px){#creator h2{font-size:17px}#creator .head{padding:6px 12px 2px}#creator .head button{padding:5px 10px;font-size:12.5px}
  #creator .presets{padding:2px 12px 5px}#creator .presets button{padding:4px 9px;font-size:12px}#creator .tabs button{padding:6px 7px;font-size:12.5px}
  #creator .body{padding:2px 14px 10px}#creator .row{padding:6px 0 2px}#creator .foot{padding:6px 12px max(6px,env(safe-area-inset-bottom))}#creator .foot button{padding:7px 12px}
  #creator .cams{bottom:6px;gap:4px}#creator .cams button{padding:5px 9px;font-size:12px}#creator .tag{top:6px;font-size:11px}#creator .tag b{font-size:15px}}
`;

const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const feet = (m) => { const inch = Math.round(m / 0.0254); return `${Math.floor(inch / 12)}′ ${inch % 12}″ · ${Math.round(m * 100)} cm`; };

export function openCreator({ look, pack, gear, Gear, onDone, tab: tab0, here, own, spirit = readSpirit() }) {
  spiritCss(); let spK = spirit.k || '', spirits = spirit, pet = null;
  if (!document.getElementById('creatorCss')) { const st = document.createElement('style'); st.id = 'creatorCss'; st.textContent = CSS; document.head.appendChild(st); }
  let L = K.modernise(clone(look)); L.pack ||= {}; L.tattoos ||= []; L.fx ||= {};
  let needCm = !L.cm;                                                // older saves: take the height they had and keep it from now on
  let noPoles = gear?.gear?.poles ? !gear.gear.poles.on : !pack.poles;                                                // poles in hand or not: also ticks them in the gear list
  const root = document.createElement('div'); root.id = 'creator';
  root.innerHTML = `<div class="stage"><canvas></canvas><div class="busy">Tailoring…</div><div class="tag"></div>
      <div class="cams"><button data-cam="body" class="on">Body</button><button data-cam="face">Face</button><button data-cam="top">Top</button><button data-cam="legs">Legs</button><button data-cam="back">Pack</button><button data-anim="walk">▶ Walk</button><button data-anim="run">🏃</button></div></div>
    <div class="side"><div class="head"><h2>Your hiker</h2><button data-act="random" title="Surprise me">🎲 Random</button></div>
      <div class="tabs">${['Hikers', 'Spirit', 'Body', 'Face', 'Shape', 'Skin', 'Hair', 'Clothes', 'Extras', 'Pose', 'Pack', 'Tattoos', 'Studio'].map((t, i) => `<button data-tab="${t}" class="${t === (tab0 || 'Body') ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="body"></div>
      <div class="ready"><p class="note">Tap a hiker to wear them, then change anything you like in the other tabs.</p>
        <div class="pics hp" title="Ready-made hikers"></div>
        <label class="io hpdog"><input type="checkbox" class="takedog"> <span>Also take their trail companion</span></label>
        <div class="pics rm"></div>
        <div class="sec">Save, share or bring a hiker</div>
        <div class="io"><button data-act="export" title="Save this hiker as a file you can share">⬇ Export</button><button data-act="import" title="Load a hiker file">⬆ Import</button><button data-act="paste" title="Load a hiker you copied, or a character code from Born To Live">📋 Paste</button><input type="file" accept=".json,application/json,text/plain" hidden></div>
        <div class="btl"><textarea rows="2" placeholder="Paste a Born To Live character code here" aria-label="Born To Live character code"></textarea><button data-act="btl">Bring them hiking</button></div>
        <details class="more credits"><summary>Who made the hair and clothes</summary><div class="cred">…</div></details></div>
      <label class="all4"><input type="checkbox" class="same"${own ? '' : ' checked'}> <span>Same hiker on all four trails</span></label><button class="bring" data-act="bring" hidden></button>
      <div class="foot"><button data-act="cancel">Cancel</button><button data-act="done" class="primary">Hit the trail</button></div></div>`;
  document.body.appendChild(root);
  const $ = (q) => root.querySelector(q), body = $('.body');
  const mine = sharedHiker(); if (mine && !sameLook(mine.look, L)) { const b = $('.bring'); b.hidden = false; b.textContent = mine.from === here ? '🧭 Use the hiker from my other trails' : `🧭 Use my hiker from the ${mine.trail}`; }      // this trail has someone else: one tap swaps

  /* ---------- the stage ---------- */
  const canvas = $('canvas'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x3a3020, 1.15));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.8); key.position.set(2.2, 3.6, 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2.4, bottom: -0.3, near: 0.5, far: 12 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb8d4ff, 1.6); rim.position.set(-3, 2.5, -3); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe2c4, 0.5); fill.position.set(-2.5, 1, 2.5); scene.add(fill);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.3, 64), new THREE.MeshStandardMaterial({ color: 0x6b6a52, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.28, 1.34, 64), new THREE.MeshBasicMaterial({ color: 0xd9b24a, transparent: true, opacity: 0.35 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; scene.add(ring);
  let person = null, spin = 0.35, view = 'body', anim = null, zoom = 1, raf = 0, building = 0, last = performance.now();
  const pan = { x: 0, y: 0 };                                          // how far two fingers have pushed the view (metres); a view button puts it back
  const camGoal = { y: 1, d: 4, ty: 0.9 }, camNow = { y: 1, d: 4, ty: 0.9 };
  function frameCam() {
    const h = person?.height || 1.75;
    if (view === 'face') Object.assign(camGoal, { ty: h - 0.12, y: h - 0.08, d: 0.95 * zoom });
    else if (view === 'top') Object.assign(camGoal, { ty: h * 0.74, y: h * 0.78, d: (h * 1.12 + 0.3) * zoom });
    else if (view === 'legs') Object.assign(camGoal, { ty: h * 0.29, y: h * 0.42, d: (h * 1.35 + 0.3) * zoom });
    else Object.assign(camGoal, { ty: h * 0.52, y: h * 0.62, d: (h * 2.35 + 0.4) * zoom });
  }
  function resize() { const r = canvas.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix(); }
  const saved = {};
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const k of ['ty', 'y', 'd']) camNow[k] += (camGoal[k] - camNow[k]) * Math.min(1, dt * 6);
    const want = view === 'back' ? Math.PI + 0.5 : spin;
    if (person) {
      person.group.rotation.y += (want - person.group.rotation.y) * Math.min(1, dt * 6);
      person.update(dt, { speed: anim === 'walk' ? 1.35 : anim === 'run' ? 3 : 0, run: anim === 'run', load: tab === 'Pose' ? 0 : 0.3 });
    }
    // the spirit animal stands beside the hiker while you choose
    { const k = tab === 'Spirit' ? spK : ''; if (pet && pet.kind !== k) { pet.dispose(); pet = null; } if (k && !pet && readyBeast(k)) { pet = new Critter(k); pet.kind = k; scene.add(pet.group); pet.t0 = 0; } if (pet) { pet.t0 += dt; spiritBody(pet, dt, { x: 0.78, z: 0.35, yaw: -0.35, speed: 0, ground: () => 0, pose: pet.beast.bird ? 'stand' : pet.t0 % 9 > 6 ? 'sit' : 'stand', camD: 3 }); pet.group.scale.setScalar(Math.min(1, pet.t0 * 3)); pan.sx = 0.34; } else pan.sx = 0; }
    pan.at = (pan.at || 0) + ((pan.sx || 0) - (pan.at || 0)) * Math.min(1, dt * 5);
    cam.position.set(pan.x, Math.max(0.05, camNow.y + pan.y), camNow.d); cam.lookAt(pan.x, camNow.ty + pan.y, 0); if (pan.at > 0.01) cam.position.x += pan.at;
    // the game's air would fog a close-up: clear it while drawing the stage
    for (const k of ['uMist', 'uHaze', 'uWet', 'uNight']) { saved[k] = ATM[k].value; ATM[k].value = k === 'uHaze' ? 1e-6 : 0; }
    renderer.render(scene, cam);
    for (const k in saved) ATM[k].value = saved[k];
  }
  // rebuilding takes a moment: do it after the controls settle, cheaply while a slider is moving
  let timer = 0, quick = false; const COARSE = matchMedia('(pointer: coarse)').matches, busyEl = root.querySelector('.busy');
  function rebuild(fast) {
    clearTimeout(timer); quick = !!fast;
    $('.busy').classList.add('on');
    timer = setTimeout(() => {
      const t = ++building;
      if (!ready(L)) { busyEl.textContent = 'Fetching clothes…'; prepare(L).then(() => { if (t === building) { busyEl.textContent = 'Tailoring…'; rebuild(fast); } }); return; }      // small downloads, the first time each thing is worn
      requestAnimationFrame(() => setTimeout(() => {
        if (t !== building) return;
        const look = clone(L); if (tab === 'Hair' && look.hat) look.hat.kind = 'none';                              // the hat comes off while you choose hair
        const p = new Person(look, { pack: { ...pack, poles: tab === 'Pose' || noPoles ? null : pack.poles || gear?.gear?.poles?.v || 'alu', color: L.pack.color || undefined, accent: L.pack.accent || undefined }, res: quick ? 256 : 512, skinRes: quick && !look.sk ? 512 : 1024, div: 1, skinDiv: COARSE && !quick ? 1 : quick ? 2 : 1, once: true });
        if (person) { p.group.rotation.y = person.group.rotation.y; person.dispose(); }
        person = p; scene.add(p.group); frameCam();
        if (needCm) { needCm = false; L.cm = Math.round(p.height * 100); draw(); }
        tag();
        $('.busy').classList.remove('on');
        if (quick) rebuild(false);
      }, 0));
    }, fast ? 30 : 160);
  }
  function tag() { $('.tag').innerHTML = `<b>${esc(L.sex === 'f' ? 'Woman' : 'Man')}, ${Math.round(L.age)}</b>${person ? feet(person.height) : ''}`; }
  // drag to turn, wheel or pinch to come closer, two fingers (or the right button, or Shift) to move the view: the hiker stays under the fingers
  function moveView(dx, dy) {
    const u = 2 * Math.tan(cam.fov * Math.PI / 360) * camNow.d / Math.max(1, canvas.clientHeight), h = person?.height || 1.75;
    pan.x = Math.max(-0.9, Math.min(0.9, pan.x - dx * u)); pan.y = Math.max(0.03 - camGoal.ty, Math.min(h + 0.15 - camGoal.ty, pan.y + dy * u));
  }
  // a finger that leaves without a pointerup (cancelled, captured elsewhere) must not leave a stale touch behind
  let drag = null, pinch = 0, mid = null, push = false; const pts = new Map();
  const release = (e) => { pts.delete(e.pointerId); drag = pts.size === 1 ? [...pts.values()][0][0] : null; pinch = 0; mid = null; };
  canvas.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, [e.clientX, e.clientY]); drag = e.clientX; pinch = 0; mid = null; push = e.button === 2 || e.button === 1 || e.shiftKey;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (view === 'back' && !push) { view = 'body'; spin = person?.group.rotation.y ?? spin; setCamBtn(); }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const was = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (push && pts.size === 1) return moveView(e.clientX - was[0], e.clientY - was[1]);
    if (pts.size >= 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) { zoom = Math.max(0.45, Math.min(1.5, zoom * pinch / d)); frameCam(); }
      const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (mid) moveView(c[0] - mid[0], c[1] - mid[1]); mid = c;
      pinch = d; return;
    }
    if (drag === null) { drag = e.clientX; return; }
    spin += (e.clientX - drag) * 0.012; drag = e.clientX;
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, release);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { zoom = Math.max(0.45, Math.min(1.5, zoom * Math.exp(e.deltaY * 0.001))); frameCam(); e.preventDefault(); }, { passive: false });
  const setCamBtn = () => root.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('on', b.dataset.cam === view));
  root.querySelector('.cams').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cam) { view = b.dataset.cam; zoom = 1; pan.x = pan.y = 0; setCamBtn(); frameCam(); }
    if (b.dataset.anim) { anim = anim === b.dataset.anim ? null : b.dataset.anim; root.querySelectorAll('[data-anim]').forEach((x) => x.classList.toggle('on', x.dataset.anim === anim)); }
  });

  /* ---------- controls ---------- */
  const get = (path) => path.split('.').reduce((o, k) => o?.[k], L);
  const set = (path, v) => { const ks = path.split('.'); let o = L; for (const k of ks.slice(0, -1)) o = o[k] ||= {}; o[ks.at(-1)] = v; };
  const seg = (label, path, opts, after) => `<div class="row"><div class="lab">${label}</div><div class="seg" data-seg="${path}"${after ? ` data-after="${after}"` : ''}>${Object.entries(opts).map(([v, t]) => `<button data-v="${esc(v)}" class="${String(get(path) ?? (path.endsWith('pattern') ? 'none' : '')) === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`;
  // a menu of pictures: swipe sideways on a phone, a grid with a mouse
  const at = Object.fromEntries(THUMBS.ids.map((id, i) => [id, i])), W0 = 70, sheet = file('assets/people/thumbs.webp'), rowsN = Math.ceil(THUMBS.ids.length / THUMBS.cols);
  const tile = (id) => (at[id] === undefined ? '<b>∅</b>' : `<b style="background-image:url(${sheet});background-size:${THUMBS.cols * W0}px ${rowsN * W0}px;background-position:-${at[id] % THUMBS.cols * W0}px -${Math.floor(at[id] / THUMBS.cols) * W0}px"></b>`);
  const pics = (label, path, pre, opts, o = {}) => { const v0 = String(get(path) ?? o.none ?? ''), kid = L.age < 18, list = Object.entries(opts).filter(([k]) => !(kid && GROWN[pre + k]) && (!o.only || o.only(k) || k === v0));
    return `<div class="row"><div class="lab">${label}<i>${esc(opts[v0] || '')}</i></div>${o.chips || ''}<div class="pics${list.length < 6 ? ' one' : ''}" data-seg="${path}" data-strip="${path}">${list.map(([k, t]) => `<button data-v="${esc(k)}" class="${k === v0 ? 'on' : ''}" title="${esc(t)}">${tile(pre + k)}<span>${esc(t)}</span></button>`).join('')}</div></div>`; };
  const slider = (label, path, min, max, step, fmt, d) => { const v = get(path) ?? d ?? (min < 0 ? 0 : min); return `<div class="row"><div class="lab">${label}<i data-out="${path}">${fmt(v)}</i></div><div class="rng"><input type="range" data-range="${path}" min="${min}" max="${max}" step="${step}" value="${v}"></div></div>`; };
  const swatch = (label, path, colors, none) => `<div class="row"><div class="lab">${label}</div><div class="sw" data-sw="${path}">${none ? `<button data-v="" title="${none === true ? 'None' : none}" style="${none === true ? 'background:repeating-linear-gradient(45deg,#555 0 4px,#333 4px 8px)' : 'width:auto;padding:0 10px;border-radius:14px;font-size:11.5px;background:rgba(240,232,200,.12)'}" class="${get(path) ? '' : 'on'}">${none === true ? '' : none}</button>` : ''}${colors.map((c) => `<button data-v="${c}" title="${c}" style="background:${c}" class="${get(path) === c ? 'on' : ''}"></button>`).join('')}<input type="color" data-color="${path}" value="${/^#[0-9a-f]{6}$/i.test(get(path) || '') ? get(path) : '#888888'}" title="Any colour"></div></div>`;
  const shape = (v) => (Math.abs(v) < 0.005 ? '0' : (v > 0 ? '+' : '−') + Math.round(Math.abs(v) * 100));
  const sliders = (list) => list.map(([k, label]) => slider(label, 'fx.' + k, -1, 1, 0.01, shape)).join('');
  const head = (t) => `<div class="sec">${t}</div>`;
  const colorNone = (label, path, colors, none = true) => swatch(label, path, colors, none);
  const fmt = { age: (v) => `${Math.round(v)} years`, pct: (v) => ['very slim', 'slim', 'average', 'sturdy', 'heavy', 'very heavy'][Math.min(5, Math.floor(v * 6))],
    rel: (v) => Math.abs(v) < 0.05 ? 'average' : (v > 0 ? 'bigger ' : 'smaller ') + Math.round(Math.abs(v) * 100) + '%', mus: (v) => ['soft', 'average', 'fit', 'athletic'][Math.min(3, Math.floor(v * 4))], h: (v) => feet(v / 100), len: (v) => `${Math.round(v * 100)}%`, grey: (v) => v < 0.05 ? 'none' : `${Math.round(v * 100)}%`, f: (v) => v < 0.05 ? 'none' : v < 0.5 ? 'a few' : 'lots' };
  let tab = tab0 || 'Body', spot = 'forearmL', hairCut = 'All', part = 'face', side = 'both', skinPart = 'Skin', topCut = 'All', botCut = 'All';
  const PARTS = { build: 'Build', face: 'Face', eyes: 'Eyes', nose: 'Nose', mouth: 'Mouth', ears: 'Ears', body: 'Body' };
  const CLOTH = K.CLOTH, BOTTOM_COLORS = ['#55583f', '#4f5540', '#3a3c3e', '#2f3133', '#8a7d5a', '#b9a27c', '#2b3a52', '#35506f', '#6b4a30', ...CLOTH.slice(0, 6), ...K.VIVID];
  const CUTS = { All: () => true, Short: (k) => /^(bald|buzz|crop|swept|sidefringe|combed|quiff|messy|spikes|ridges|shortafro|mohawk)$/.test(k), Medium: (k) => /bob$|^(lob|curlylob|grunge|puffs|cornrows|rocker|dreads)$/.test(k), Long: (k) => /^(straight|sideparted|layers|flowing|wispy|longbangs|longcurls|bigcurls|frontlocks|wild|halfup)$/.test(k), 'Tied up': (k) => /^(tail|sidetail|lowbun|halfup|sidebraid|twobraids|loosebraid|braidbun|longbraid|puffs)$/.test(k), Curly: (k) => /curl|afro|puffs|dreads|cornrows|wavy|flowing/.test(k) };
  // clothes by kind
  const kindOf = (id) => { const it = ITEMS[id]; return it?.cat || (id.startsWith('t-') ? (/^(shell|fleece|hoody)$/.test(it?.like) ? 'Warm' : /^(tank|crop)$/.test(it?.like) ? 'Tanks' : 'Shirts') : /^(shorts|baggy|runshorts)$/.test(it?.like) || id === 'p-kilt' ? 'Shorts' : 'Long'); };
  const TOPCUTS = ['All', 'Shirts', 'Tanks', 'Warm', 'Outfits', 'Swim', 'Underwear'], BOTCUTS = ['All', 'Long', 'Shorts', 'Swim', 'Underwear'], cuts = (list, cur, name) => `<div class="chips">${list.filter((k) => L.age >= 18 || !/Swim|Under|Outfits/.test(k)).map((k) => `<button data-${name}="${k}" class="${k === cur ? 'on' : ''}">${k}</button>`).join('')}</div>`;
  const signed = (v) => shape(v), skS = (label, k) => slider(label, 'sk.' + k, SK[k][0], SK[k][1], 0.01, SK[k][0] < 0 ? signed : fmt.len, SK[k][2]), skC = (label, k, colors) => { L.sk[k] ??= undefined; const h = swatch(label, 'sk.' + k, colors); return L.sk[k] ? h : h.replace('value="#888888"', `value="${SKC[k]}"`); }, skN = (label, k, names) => seg(label, 'sk.' + k, Object.fromEntries(names.map((n, i) => [i, n])), 'num').replace(L.sk[k] ? '\0' : 'data-v="0" class=""', 'data-v="0" class="on"');
  const PAINTS = ['#a51d26', '#c2473d', '#d98a86', '#e6b0a2', '#7c2b4f', '#5a2f7a', '#2c4a8f', '#2f8a86', '#3d7a3a', '#d9a63a', '#efe7da', '#171314', '#6b4632'], IRIS = ['#3a1f10', '#6b3f1c', '#a06a2c', '#8a8a3a', '#4f7a45', '#3f7f8a', '#4a7fb5', '#8fb3cf', '#9a9da0', '#d9a520', '#c0392b', '#8e5bb5', '#f2f2f2'], IRIS2 = ['#1c0f08', '#3f2412', '#5f4a20', '#33502f', '#1f4f5c', '#1f3f73', '#5d7f9f', '#5b6066', '#8a5a10', '#7a1414', '#4d2673', '#cfd6dc'];
  // how strong a dye is, how shiny the cloth, how roomy the cut, and the size of a print
  const wearMore = (slot, it) => { const o = L[slot] || {}, b = (it?.born || it?.fine || /^b-/.test(o.pattern || '')) && !(o.two && o.two !== 'none') && !(o.pattern && o.pattern !== 'none' && !/^b-/.test(o.pattern)); return (b && o.color ? slider('Dye strength', slot + '.amt', 0, 1, 0.01, fmt.len, 1) : '') + (b ? slider('Shiny / matte', slot + '.gloss', -0.6, 0.4, 0.01, signed, 0) : '') + (slot === 'top' || slot === 'bottom' ? (/^b-/.test(o.pattern || '') && o.pattern !== 'b-plain' ? slider('Print size', slot + '.ps', 0.4, 2.2, 0.01, fmt.len, 1) : '') + slider('Looser cut', slot + '.loose', 0, 1.2, 0.01, fmt.len, 0) : ''); };
  const stage = { rot: 0.65, up: 0.9, key: 1, rim: 1, amb: 1, keyC: '#fff0dc', rimC: '#b8d4ff', bg: null, lens: 30 };
  function light() { const r = 4.6, c = Math.cos(stage.up) * r; key.position.set(Math.sin(stage.rot) * c, Math.sin(stage.up) * r, Math.cos(stage.rot) * c); key.intensity = 2.8 * stage.key; key.color.set(stage.keyC); rim.intensity = 1.6 * stage.rim; rim.color.set(stage.rimC); scene.children.find((o) => o.isHemisphereLight).intensity = 1.15 * stage.amb; root.style.background = stage.bg || ''; const f = cam.fov; cam.fov = stage.lens; if (f !== cam.fov) { cam.updateProjectionMatrix(); frameCam(); } }
  const made = (id) => (ITEMS[id]?.photo ? 'As made' : false), item = (pre, o) => ITEMS[pre + o?.kind], two = (id) => id && ((L.top.two && L.top.two !== 'none') || (L.top.pattern && L.top.pattern !== 'none'));
  function draw() {
    const m = L.sex === 'm', keep = {}, y = body.scrollTop, same = body.dataset.tab === tab; body.querySelectorAll('[data-strip]').forEach((e) => { keep[e.dataset.strip] = [e.scrollLeft, e.scrollTop]; }); body.dataset.tab = tab; $('.side').classList.toggle('pick', tab === 'Hikers');
    if (tab === 'Spirit') { const q = SPIRITS[spK]; body.innerHTML = `<div class="sec" style="margin-top:4px">✨ Your spirit animal</div><p class="note">Choose the animal that walks with you. It asks for twelve trials, and they take many miles. When all are done, you can walk the trail as that animal, and other hikers see it.</p>${pickHtml(spirits, spK)}${q ? `<p class="note" style="color:${q.c};opacity:1"><b>${q.e} ${q.n}: ${q.v}.</b> ${q.say}</p><p class="note"><b>The trials:</b> ${q.t.slice(0, LAST).map((t) => `${t[2]} ${t[4]}`).join(' · ')}. And one more at the end.</p>` : ''}${spirits.k && spK !== spirits.k ? `<p class="note">Your ${SPIRITS[spirits.k].n} keeps its ${doneOf(spirits, spirits.k)} finished trials if you come back to it.</p>` : ''}`; }
    if (tab === 'Body') body.innerHTML = seg('Sex', 'sex', { m: 'Male', f: 'Female' }, 'sex') + slider('Age', 'age', 10, 85, 1, fmt.age) + slider('Height', 'cm', 120, 210, 1, fmt.h)
      + slider('Body size', 'size', 0, 1, 0.01, fmt.pct) + slider('Muscle', 'muscle', 0, 1, 0.01, fmt.mus)
      + slider('Biceps', 'bicep', -1, 1, 0.01, fmt.rel) + slider('Legs', 'legs', -1, 1, 0.01, fmt.rel)
      + (!m && L.age >= 18 ? slider('Chest', 'chest', -1, 1, 0.01, fmt.rel) : '') + (!m && L.age >= 18 ? slider('Buttocks', 'butt', -1, 1, 0.01, fmt.rel) : '') + swatch('Skin tone', 'skin', K.SKIN_TONES) + slider('Freckles', 'freckles', 0, 1, 0.01, fmt.f)
      + (hasFaces() ? head('Proportions') + sliders(K.BODY_SLIDERS.filter((x) => !x[2] || L.age >= 18)) + `<div class="row"><button data-act="resetbody">↺ Reset proportions</button></div>` : '')
      + `<p class="note">Chest and buttocks sliders are for adult women. Ages under 16 get a child's build. Each setting stays as you leave it: changing one never changes another.</p>`;
    if (tab === 'Face') body.innerHTML = seg('Face type', 'face', Object.fromEntries([...Array(8)].map((_, i) => [String(i), `${i + 1}`])), 'num') + swatch('Eye colour', 'eyes', Object.values(K.EYES))
      + (m && L.age >= 16 ? pics('Facial hair', 'beard.style', 'b-', K.BEARDS, { none: 'none' }) + (L.beard?.style && L.beard.style !== 'none' ? slider(L.beard.style === 'stubble' ? 'Stubble' : 'Beard length', 'beard.len', 0, 1, 0.01, fmt.len) + (L.beard.style === 'stubble' ? '' : slider('Grey streak', 'beard.streak', 0, 1, 0.01, fmt.grey) + colorNone('Beard colour', 'beard.color', Object.values(K.HAIR), 'Same as hair')) : '') : '')
      + pics('Eyebrows', 'brows', 'e-', K.BROWS) + colorNone('Brow colour', 'browColor', Object.values(K.HAIR), 'Same as hair') + pics('Eyelashes', 'lashes', 'l-', { 1: 'Natural', 2: 'Fine', 3: 'Full', 4: 'Long', none: 'None' }, { none: '1' })
      + (hasFaces() ? `<div class="row"><button data-act="resetface">↺ Reset face shape</button></div>` + Object.entries(K.FACE_SLIDERS).map(([t, list]) => head(t) + sliders(list)).join('') : '')
      + head('Skin and make-up') + colorNone('Lip colour', 'lips', K.LIPS) + colorNone('Eyeshadow', 'shadow', K.SHADOWS) + slider('Eyeliner', 'liner', 0, 1, 0.01, fmt.len) + (L.age >= 16 ? slider('Blush', 'blush', 0, 1, 0.01, fmt.len) : '')
      + colorNone('Face paint', 'paint', ['#e8e6df', '#d23b3b', '#2a62b8', '#e8b820', '#3f8f4a', '#1d1d1f']) + slider('Moles', 'moles', 0, 1, 0.01, fmt.f) + seg('Scar', 'scar', K.SCARS);
    if (tab === 'Shape') {                                            // the finer sliders from Born To Live
      const kid = L.age < 18, P = kid ? Object.fromEntries(Object.entries(PARTS).filter(([k]) => k !== 'body' && k !== 'build')) : PARTS; if (!P[part]) part = 'face';
      if (!sculptReady()) fetchSculpt().then((ok) => { if (tab === 'Shape') { if (ok) draw(); else body.innerHTML = '<p class="note">The finer sliders need a connection the first time. The Body and Face tabs work without one.</p>'; } });
      const groups = SCULPT_GROUPS.filter((g) => g[0] === part), two = groups.some((g) => g[2].some((s) => s[2]));
      body.innerHTML = `<div class="chips" style="margin-top:8px">${Object.entries(P).map(([k, t]) => `<button data-part="${k}" class="${k === part ? 'on' : ''}">${t}</button>`).join('')}</div>` + (two ? `<div class="chips">${Object.entries({ both: 'Both sides', left: 'Left only', right: 'Right only' }).map(([k, t]) => `<button data-side="${k}" class="${k === side ? 'on' : ''}">${t}</button>`).join('')}</div>` : '')
        + (part === 'build' ? (L.body ? slider('Fem / masc', 'body.sex', m ? 0.5 : 0, m ? 1 : 0.49, 0.01, fmt.len) + slider('Muscle', 'body.m', 0, 1, 0.01, fmt.len) + slider('Weight', 'body.w', 0, 2.2, 0.01, fmt.len) + slider('Proportions', 'body.prop', 0, 1, 0.01, fmt.len) + (m ? '' : slider('Bust size', 'body.cup', 0, 1.5, 0.01, fmt.len) + slider('Lift', 'body.firm', 0, 1, 0.01, fmt.len)) + head('Ancestry blend') + slider('African', 'body.mix.0', 0, 1, 0.01, fmt.len) + slider('Asian', 'body.mix.1', 0, 1, 0.01, fmt.len) + slider('European', 'body.mix.2', 0, 1, 0.01, fmt.len) + '<div class="row"><button data-act="nobody">↺ Back to the simple build</button></div>'
          : '<p class="note">The exact build has its own sliders for weight, proportions, bust and ancestry, as in Born To Live. It replaces the face type and size on the first tabs.</p><div class="row"><button data-act="exact" class="primary">Use the exact build</button></div>') : '') + (part === 'face' ? slider('Expression lines', 'lines', 0, 1, 0.01, fmt.len) : '') + groups.map(([, t, list]) => head(t) + list.map(([k, label, s2, max, lo]) => { const path = 'sculpt.' + k + (s2 && side === 'right' ? '#r' : ''); const v = get(path) ?? get('sculpt.' + k) ?? 0; return `<div class="row"><div class="lab">${label}<i data-out="${path}">${shape(v)}</i></div><div class="rng"><input type="range" data-range="${path}" data-two="${s2}" min="${lo < 0 ? 0 : -1}" max="${max}" step="0.01" value="${v}"></div></div>`; }).join('')).join('')
        + (part === 'build' ? '' : `<div class="row"><button data-act="resetshape">↺ Reset ${P[part].toLowerCase()} shape</button></div><p class="note">These add to the Body and Face tabs. Your build stays as you made it when you change clothes or trails.</p>`);
    }
    if (tab === 'Skin') {                                             // the skin, eyes and make-up of Born To Live
      if (L.age < 18) body.innerHTML = '<p class="note">The finer skin is made for grown-ups. The Face tab has skin tone, freckles and more for younger hikers.</p>';
      else if (!L.sk) body.innerHTML = '<p class="note">The finer skin from Born To Live: pores, blood under the skin, living eyes, brows laid hair by hair, make-up, face paint and patterns. On Low graphics the plain skin is used.</p><div class="row"><button data-act="fine" class="primary">✨ Use the finer skin</button></div>';
      else {
        const f = skinPart, chips = `<div class="chips" style="margin-top:8px">${['Skin', 'Marks', 'Eyes', 'Brows', 'Make-up', 'Paint & ink'].map((k) => `<button data-skp="${k}" class="${k === f ? 'on' : ''}">${k}</button>`).join('')}</div>`;
        body.innerHTML = chips + (f === 'Skin' ? swatch('Skin tone', 'skin', [...K.SKIN_TONES, '#9fb08a', '#6f8c5a', '#8fb4c9', '#8d86b5', '#c9c2c0', '#b5544a']) + skS('Cool / warm', 'warmth') + skS('Flush', 'redness') + skS('Tan', 'tan') + skS('Depth', 'contrast') + head('Surface') + skS('Pores', 'pores') + skS('Wrinkles', 'wrinkles') + slider('Expression lines', 'lines', 0, 1, 0.01, fmt.len) + skS('Muscle definition', 'muscleDef') + skS('Oil and sweat', 'oil') + skS('Softness', 'skinRough') + skS('Translucency', 'sss') + skS('Peach fuzz', 'fuzz') + skS('Fem / masc skin', 'gender') + '<div class="row"><button data-act="plain">Use the plain skin instead</button></div>'
          : f === 'Marks' ? slider('Freckles', 'freckles', 0, 1, 0.01, fmt.f) + skS('Freckle size', 'freckleSize') + slider('Moles', 'moles', 0, 1, 0.01, fmt.f) + skS('Under-eye shadow', 'eyeDark') + skS('Eye scar', 'scar') + skS('Vitiligo', 'vitiligo') + skS('Veins', 'veins') + skS('Dirt', 'dirt') + head('Shaved hair') + skS('Scalp density', 'scalp') + (m ? skS('Stubble', 'stubble') + skS('Stubble coverage', 'stubbleCover') : '')
          : f === 'Eyes' ? swatch('Inner iris', 'eyes', IRIS) + skC('Outer iris', 'irisOut', IRIS2) + skC('Eye white', 'sclera', ['#efeae6', '#e9e2dc', '#e8d9b8', '#c9b8b0', '#6b1a1a', '#101010']) + skS('Iris size', 'irisSize') + skS('Pupil size', 'pupil') + skN('Pupil', 'pupilShape', ['Round', 'Cat', 'Goat', 'Star']) + skS('Limbal ring', 'limbal') + skS('Iris detail', 'fibre') + skS('Redness', 'eyeVein') + skS('Glow', 'eyeGlow') + skN('Two different eyes', 'hetero', ['Off', 'On']) + (L.sk.hetero ? skC('Other inner iris', 'iris2In', IRIS) + skC('Other outer iris', 'iris2Out', IRIS2) : '') + skS('Look left / right', 'gazeX') + skS('Look down / up', 'gazeY') + skS('Teeth whiteness', 'teethTone')
          : f === 'Brows' ? seg('Eyebrows, hair by hair', 'sk.brow', { 1: 'Thin arch', 3: 'Natural', 5: 'Straight', 6: 'Bold', 10: 'Angled', '': 'Drawn' }) + colorNone('Brow colour', 'browColor', Object.values(K.HAIR), 'Same as hair') + seg('Eyelashes', 'lashes', K.LASHES) + skC('Lash colour', 'lashC', ['#0d0b0b', ...Object.values(K.HAIR), ...K.VIVID.slice(0, 11)]) + (m ? seg('Moustache with the beard', 'sk.stache', { false: 'No', true: 'Yes' }, 'bool') : '')
          : f === 'Make-up' ? skC('Lip colour', 'lipC', PAINTS) + skS('Lip strength', 'lipOp') + skS('Lip gloss', 'lipGloss') + skC('Eyeshadow', 'shadowC', PAINTS) + skS('Shadow strength', 'shadowOp') + skC('Eyeliner', 'linerC', PAINTS) + skS('Liner strength', 'linerOp') + skC('Blush', 'blushC', PAINTS) + skS('Blush strength', 'blushOp')
          : skN('Face paint', 'paintType', ['None', 'Eye band', 'War stripes', 'Half face', 'Center line', 'Tear streaks', 'Skull', 'Full face']) + (L.sk.paintType ? skC('Paint', 'paintC', PAINTS) + skS('Strength', 'paintOp') + skS('Metallic', 'paintMetal') : '') + skN('Skin pattern', 'tatType', ['None', 'Norse knots', 'Tiger', 'Leopard', 'Vines', 'Circuit']) + (L.sk.tatType ? skC('Ink', 'tatC', [...PAINTS, '#1c2a30', '#3fd0c0']) + skS('Strength', 'tatOp') + skS('Glow', 'tatGlow') : '') + skS('Scales', 'scales') + '<p class="note">Small tattoos have a tab of their own.</p>');
      }
    }
    if (tab === 'Pose') body.innerHTML = head('Stance') + '<p class="note">How you stand still. Walking keeps the trail walk, with your head and back as set here. With poles in hand, the arms stay on the poles.</p>' + POSE.map(([k, l, a, b, d]) => slider(l, 'pose.' + k, a, b, 0.01, signed, d)).join('') + `<div class="row"><button data-act="resetpose">↺ Relaxed stance</button></div>` + head('Movement') + PHYS.map(([k, l, a, b, d]) => slider(l, 'phys.' + k, a, b, 0.01, fmt.len, d)).join('');
    if (tab === 'Studio') { const S1 = (l, k, a, b) => `<div class="row"><div class="lab">${l}<i data-out="stage.${k}">${k === 'lens' ? Math.round(stage[k]) + '°' : fmt.len(stage[k])}</i></div><div class="rng"><input type="range" data-range="stage.${k}" min="${a}" max="${b}" step="0.01" value="${stage[k]}"></div></div>`, S2 = (l, k, cs) => swatch(l, 'stage.' + k, cs).replace('value="#888888"', `value="${stage[k] || '#3c4a3a'}"`);
      body.innerHTML = '<p class="note">Light for looking at your hiker in here. On the trail, the sun does it.</p>' + S1('Light direction', 'rot', -3.14, 3.14) + S1('Light height', 'up', 0.05, 1.35) + S1('Key light', 'key', 0, 2.5) + S1('Rim light', 'rim', 0, 3) + S1('Ambient', 'amb', 0, 2) + S2('Key colour', 'keyC', ['#ffffff', '#fff0dc', '#ffd2a0', '#ffb0a0', '#b8d4ff', '#c9a8ff']) + S2('Rim colour', 'rimC', ['#ffffff', '#b8d4ff', '#ffc890', '#ff6f6f', '#5fc0ff', '#a56bff', '#4fe0b0']) + S2('Backdrop', 'bg', ['#e8e2da', '#b9aea5', '#8b817b', '#4d4645', '#1d1a1c', '#6f2f2f', '#3e5560', '#54613f', '#7a5a78']) + S1('Lens', 'lens', 12, 50); }
    if (tab === 'Hair') body.innerHTML = pics('Style', 'hair.style', 'h-', K.HAIR_STYLES, { only: CUTS[hairCut], chips: `<div class="chips">${Object.keys(CUTS).map((k) => `<button data-cut="${k}" class="${k === hairCut ? 'on' : ''}">${k}</button>`).join('')}</div>` }) + (L.hair.style === 'bald' ? '' : slider('Length', 'hair.len', 0, 1, 0.01, fmt.len) + (ITEMS['h-' + L.hair.style] ? slider('Volume', 'hair.vol', -1, 1, 0.01, fmt.rel) : ''))
      + (L.hat?.kind && L.hat.kind !== 'none' ? '<p class="note">The hat is off while you choose. It goes back on when you leave this tab.</p>' : '') + swatch('Colour', 'hair.color', [...Object.values(K.HAIR), ...K.VIVID.slice(0, 11)]) + slider('Greying', 'hair.grey', 0, 1, 0.01, fmt.grey)
      + (ITEMS['h-' + L.hair.style] ? slider('Width', 'hair.wide', -1, 1, 0.01, signed) + slider('Depth', 'hair.deep', -1, 1, 0.01, signed) + slider('Hairline', 'hair.up', -1, 1, 0.01, signed) + slider('Shine', 'hair.shine', 0, 1, 0.01, fmt.len, 0.5) + colorNone('Tips', 'hair.tip', [...Object.values(K.HAIR), ...K.VIVID.slice(0, 11)], 'Same') + (L.hair.tip ? slider('Tip position', 'hair.tipAt', 0, 1, 0.01, fmt.len, 0.55) : '') + slider('Fine streaks', 'hair.streakA', 0, 1, 0.01, fmt.len) + (L.hair.streakA ? swatch('Streak colour', 'hair.streakC', [...Object.values(K.HAIR), ...K.VIVID.slice(0, 11)]) : '') + seg('Second colour', 'hair.mix', K.MIX) + (L.hair.mix && L.hair.mix !== 'none' ? swatch('', 'hair.color2', [...Object.values(K.HAIR), ...K.VIVID.slice(0, 11)]) : '') : '');
    if (tab === 'Clothes') { const T = item('t-', L.top), B = item('p-', L.bottom), S = item('s-', L.shoes), sleeves = ['work', 'camp', 'long', 'hoodie', 'sweat', 'rib', 'fisher', 'cable', 'rain', 'field', 'norse'].includes(L.top.kind), legs = ['trek', 'utility', 'rugged', 'jeans', 'faded', 'wool', 'skinny', 'tights', 'harem'].includes(L.bottom.kind), pt = L.top.pattern && L.top.pattern !== 'none', pb = L.bottom.pattern && L.bottom.pattern !== 'none', tt = L.top.two && L.top.two !== 'none', tb = L.bottom.two && L.bottom.two !== 'none';
      body.innerHTML = seg('Fit', 'fit', K.FITS) + pics('Top', 'top.kind', 't-', L.sex === 'm' && L.age >= 18 ? K.TOPS : Object.fromEntries(Object.entries(K.TOPS).filter(([k]) => k !== 'none')), { chips: cuts(TOPCUTS, topCut, 'tcut'), only: (k) => topCut === 'All' || kindOf('t-' + k) === topCut }) + colorNone('Top colour', 'top.color', CLOTH, made('t-' + L.top.kind))
      + (L.top.color || !T?.photo ? seg('Pattern', 'top.pattern', K.PATTERNS) + seg('Second colour on', 'top.two', K.TWO) + (pt || tt || T?.zoned ? swatch('Second colour', 'top.accent', CLOTH) : '') : seg('Print', 'top.pattern', { none: 'As made', ...K.PRINTS }) + (/^b-/.test(L.top.pattern || '') ? swatch('Print colour', 'top.accent', CLOTH) : '') + '<p class="note">Dye it for more patterns or a second colour.</p>') + wearMore('top', T)
      + (sleeves ? seg('Sleeves', 'top.sleeves', K.SLEEVES) : '') + (!T?.thick && !T?.hem ? seg('Shirt', 'top.tuck', { false: 'Hanging out', true: 'Tucked in' }, 'bool') : '')
      + (T?.whole ? '<p class="note">This is a whole outfit, so there is nothing to choose below it.</p>' : pics('Bottoms', 'bottom.kind', 'p-', K.BOTTOMS, { chips: cuts(BOTCUTS, botCut, 'bcut'), only: (k) => botCut === 'All' || kindOf('p-' + k) === botCut }) + colorNone('Bottoms colour', 'bottom.color', BOTTOM_COLORS, made('p-' + L.bottom.kind)) + (L.bottom.kind === 'kilt' || L.bottom.color || !B?.photo ? seg('Pattern', 'bottom.pattern', K.PATTERNS) + (L.bottom.kind === 'kilt' ? '' : seg('Second colour on', 'bottom.two', K.TWO_LEG)) + (pb || tb ? swatch('Second colour', 'bottom.accent', CLOTH) : '') : seg('Print', 'bottom.pattern', { none: 'As made', ...K.PRINTS }) + (/^b-/.test(L.bottom.pattern || '') ? swatch('Print colour', 'bottom.accent', CLOTH) : '')) + wearMore('bottom', B) + (legs ? seg('Leg length', 'bottom.leg', K.LEGS) : ''))
      + pics('Footwear', 'shoes.kind', 's-', K.SHOES) + colorNone('Footwear colour', 'shoes.color', ['#6b4a30', '#4a3a2c', '#7a5a3a', '#3a3a38', ...CLOTH], made('s-' + L.shoes.kind)) + wearMore('shoes', S) + (L.shoes.kind === 'runners' ? swatch('Sole and trim', 'shoes.accent', ['#e0683a', '#c9a227', '#2f7f86', '#d9d9d2', '#2f3133']) : '')
      + seg('Socks', 'sockKind', K.SOCKS) + swatch('Sock colour', 'socks', ['#8a8478', '#5a5f66', '#9a9488', '#4f6577', '#2f3133', '#e8e6df'])
      + (!m && L.age >= 18 ? seg('Bra', 'braless', { false: 'Wearing one', true: 'None' }, 'bool') : ''); }
    if (tab === 'Extras') { const H = item('c-', L.hat), jewel = [L.earrings, L.pierce, L.neck].some((x) => x && x !== 'none');
      body.innerHTML = pics('Hat', 'hat.kind', 'c-', K.HATS, { none: 'none' }) + (L.hat?.kind && L.hat.kind !== 'none' && L.hat.kind !== 'outdoor76' ? colorNone('Hat colour', 'hat.color', ['#dcc08e', ...CLOTH], made('c-' + L.hat.kind)) + (H?.zoned && (L.hat.color || !H.photo) ? swatch('Hat band', 'hat.accent', CLOTH) : '') : '')
      + pics('Glasses', 'glasses.style', 'g-', K.GLASSES, { none: 'none' }) + (L.glasses?.style && L.glasses.style !== 'none' ? slider('Lens tint', 'glasses.tint', 0, 1.5, 0.01, fmt.len, ['classic', 'aviator', 'roundgold', 'sporty'].includes(L.glasses.style) ? 1.4 : 0) + (L.glasses.tint > 0.05 || ['classic', 'aviator', 'roundgold', 'sporty'].includes(L.glasses.style) ? swatch('Lens colour', 'glasses.lens', ['#2b2d30', ...K.LENS]) : '') + colorNone('Frame colour', 'glasses.frame', ['#15161a', '#6b4a30', '#9a9894', '#c9a227', '#8a2f2f', '#2a62b8', '#e8e6df'], 'As made') : '')
      + pics('Earrings', 'earrings', 'j-', K.EARRINGS, { none: 'none' }) + (L.age >= 16 ? pics('Piercing', 'pierce', 'j-', K.PIERCINGS, { none: 'none' }) : '') + pics('Necklace', 'neck', 'j-', K.NECKS, { none: 'none' }) + (jewel ? seg('Metal', 'metal', K.METALS) : '') + pics('Wrist', 'wrist', 'j-', K.WRISTS, { none: 'none' })
      + pics('Over the face', 'mask', 'j-', K.MASKS, { none: 'none' }) + (L.mask && L.mask !== 'none' ? colorNone('Bandana colour', 'maskColor', CLOTH, 'As made') : '') + seg('Neck bandana', 'bandana', { '': 'None', '#8a2f2f': 'Red', '#2a62b8': 'Blue', '#c9a227': 'Gold', '#3f5a45': 'Green' })
      + pics('On the hip', 'hip', 'j-', K.HIPS, { none: 'none' }) + (L.hip && L.hip !== 'none' ? swatch('Hip bandana colour', 'hipColor', ['#e3267f', '#c1272d', '#1f3f8a', '#17171a', '#efe9df', '#e0a52a', '#2f7d4f', '#6d3a91']) : '')
      + (L.age >= 18 ? seg('Nails', 'nails.kind', K.NAILS) + (L.nails?.kind && L.nails.kind !== 'none' ? swatch('Polish', 'nails.color', [...PAINTS, '#e8c4b4']) + slider('Nail shine', 'nails.shine', 0, 1, 0.01, fmt.len, 0.8) : '') : '')
      + seg('Gloves', 'gloves', { false: 'None', true: 'Fingerless' }, 'bool') + seg('Gaiters', 'gaiters', { false: 'None', true: 'Over the boots' }, 'bool'); }
    if (tab === 'Pack') {
      const t = Gear && gear ? Gear.totals(gear) : null, C = ['#2b3a52', '#2a62b8', '#2f7f86', '#3f5a45', '#6f6a45', '#c9a227', '#d0782e', '#8a3b2e', '#c1272d', '#e3267f', '#7a4560', '#6d3a91', '#d9d9d2', '#7d8287', '#2f3133', '#17181a'], sw = (l, k) => swatch(l, 'pack.' + k, C, 'Usual');
      body.innerHTML = (pack.kind === 'none' ? '<p class="note">You left your backpack at home. Tick Backpack in your gear list to wear one; what you pick here is kept for then.</p>' : '')
        + `<div class="row"><div class="lab">Backpack</div><div class="pics packs" data-seg="pack.model">${Object.entries(K.PACK_MODELS).map(([k, n]) => `<button data-v="${k}" class="${(L.pack.model || '') === k ? 'on' : ''}"><canvas width="140" height="140" data-pk="${k}"></canvas><span>${n}</span></button>`).join('')}</div></div>`
        + `<div class="row"><div class="lab">Trekking poles</div><div class="seg"><button data-act="poleson" class="${noPoles ? '' : 'on'}">In my hands</button><button data-act="polesoff" class="${noPoles ? 'on' : ''}">No poles</button></div></div>` + (noPoles ? '' : sw('Pole colour', 'pole'))
        + slider('Size', 'pack.size', 0.75, 1.25, 0.01, (v) => Math.round(v * 100) + '%', 1)
        + sw('Pack colour', 'color') + sw('Bottom and trim', 'accent')
        + seg('Fabric', 'pack.pat', K.PACK_PATS) + (L.pack.pat && L.pack.pat !== 'none' ? sw('Pattern colour', 'pat2') : '')
        + sw('Straps', 'strap') + sw('Mesh pockets', 'net') + sw('Rolled pad or tent', 'roll') + sw('Water bottles', 'bottle') 
        + `<div class="row"><button data-act="resetpack">↺ Back to the usual pack</button></div><p class="note">This changes how your pack looks. What it weighs${t ? ` (${t.lb.toFixed(1)} lb of gear now)` : ''} and what is in it stay with your gear list.</p>`;
      packPics();
    }
    if (tab === 'Tattoos') {
      const cur = L.tattoos.find((t) => t.at === spot);
      body.innerHTML = (L.age < 16 ? '<p class="note">Tattoos are for hikers 16 and over.</p>' : '')
        + `<div class="row"><div class="lab">Where</div><div class="seg" data-spot>${Object.entries(TATTOO_SPOTS).map(([k, v]) => `<button data-v="${k}" class="${k === spot ? 'on' : ''}">${v.label}${L.tattoos.some((t) => t.at === k) ? ' ●' : ''}</button>`).join('')}</div></div>
        <div class="row"><div class="lab">Design</div><div class="ink">${[['', 'None'], ...Object.entries(TATTOOS)].map(([k, v]) => `<button data-ink="${k}" class="${(cur?.design || '') === k ? 'on' : ''}"><canvas width="40" height="40" data-icon="${k}"></canvas>${v}</button>`).join('')}</div></div>
        ${cur ? `<div class="row"><div class="lab">Ink</div><div class="sw" data-inkc>${['#1f2a33', '#1d2a44', '#2f4a3a', '#7a2a2a', '#4a2a5a'].map((c) => `<button data-v="${c}" style="background:${c}" class="${(cur.ink || '#1f2a33') === c ? 'on' : ''}"></button>`).join('')}</div></div>` : ''}
        <p class="note">Short sleeves, shorts or a tank top show more of them.</p>`;
      body.querySelectorAll('canvas[data-icon]').forEach((c) => icon(c, c.dataset.icon));
    }
    // the menus stay where they were; a new tab starts at the chosen picture
    body.querySelectorAll('[data-strip]').forEach((e) => { const k = same && keep[e.dataset.strip]; if (k) [e.scrollLeft, e.scrollTop] = k; else { const on = e.querySelector('.on'); if (on) { e.scrollLeft = Math.max(0, on.offsetLeft - e.offsetLeft - 90); e.scrollTop = Math.max(0, on.offsetTop - e.offsetTop - 90); } } });
    body.scrollTop = same ? y : 0;
  }
  // little pictures of every pack in the colours chosen, taken by the creator's own camera so nothing new has to be compiled
  const PIC = 140, picCache = new Map(); let picRT = null, picRun = 0;
  function packPics() {
    const run = ++picRun, todo = [...body.querySelectorAll('[data-pk]')], { model: _m, size: _s, pole: _p, ...tone } = L.pack, base = pack.kind === 'none' ? { kind: 'frame', liters: 45, bottles: 2 } : pack;
    const next = () => {
      if (run !== picRun || !root.isConnected) return; const c = todo.shift(); if (!c) return; if (!c.isConnected) return next();
      const key = c.dataset.pk + JSON.stringify(tone); let im = picCache.get(key);
      if (!im) { im = packPic(dressPack(base, { ...tone, model: c.dataset.pk })); if (picCache.size > 60) picCache.clear(); picCache.set(key, im); }
      c.getContext('2d').putImageData(im, 0, 0); setTimeout(next, 0);
    };
    setTimeout(next, 30);
  }
  function packPic(spec) {
    const { w, h, d } = packSize(spec), g = buildPack(spec, { k: 1, w, h, d, tilt: 0, front: 0, bottom: 0 }, new THREE.Vector3()), hid = scene.children.filter((o) => !o.isLight && o.visible), bg = scene.background, au = renderer.shadowMap.autoUpdate;
    picRT ||= new THREE.WebGLRenderTarget(PIC, PIC, { samples: 4 });
    const eye = new THREE.PerspectiveCamera(26, 1, 0.05, 20), px = new Uint8Array(PIC * PIC * 4), out = new ImageData(PIC, PIC), pos = key.position.clone(); eye.position.set(1.0, h * 0.5 + 0.35, -1.75); eye.lookAt(0, h * 0.5 + 0.01, -d / 2);
    try {
      for (const o of hid) o.visible = false; scene.background = null; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.traverse((o) => { o.receiveShadow = false; }); scene.add(g); key.position.set(2, 3, -4); renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(picRT); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, eye); renderer.readRenderTargetPixels(picRT, 0, 0, PIC, PIC, px);
      for (let y = 0; y < PIC; y++) for (let x = 0; x < PIC; x++) { const a = ((PIC - 1 - y) * PIC + x) * 4, b = (y * PIC + x) * 4, al = px[a + 3]; for (let k = 0; k < 3; k++) out.data[b + k] = al ? 255 * Math.pow(Math.min(1, px[a + k] / al), 1 / 2.2) : 0; out.data[b + 3] = al; }
    } finally { renderer.setRenderTarget(null); scene.remove(g); for (const o of hid) o.visible = true; scene.background = bg; key.position.copy(pos); renderer.shadowMap.autoUpdate = au; g.traverse((o) => o.geometry?.dispose()); }
    return out;
  }
  function icon(c, design) {
    const g = c.getContext('2d'); g.clearRect(0, 0, 40, 40); if (!design) { g.strokeStyle = '#999'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, 10); g.lineTo(30, 30); g.stroke(); return; }
    g.drawImage(inkIcon(design), 4, 4, 32, 32);
  }
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.part) { part = b.dataset.part; draw(); body.scrollTop = 0; view = part === 'body' ? 'body' : 'face'; setCamBtn(); frameCam(); return; }
    if (b.dataset.side) { side = b.dataset.side; draw(); return; }
    if (b.dataset.cut) { hairCut = b.dataset.cut; draw(); return; } if (b.dataset.tcut) { topCut = b.dataset.tcut; draw(); return; } if (b.dataset.bcut) { botCut = b.dataset.bcut; draw(); return; }
    if (b.dataset.skp) { skinPart = b.dataset.skp; draw(); body.scrollTop = 0; return; }
    const sg = b.closest('[data-seg]'), sw = b.closest('[data-sw]');
    if (sg) {
      const path = sg.dataset.seg, a = sg.dataset.after; let v = b.dataset.v;
      if (a === 'bool') v = v === 'true'; if (a === 'num') v = +v; if (path === 'bandana' && !v) v = null;
      if (path === 'hat.kind' && !L.hat) L.hat = { color: '#2f3133' };
      if (path === 'glasses.style' && !L.glasses) L.glasses = { lens: '#2b2d30', frame: null };
      if (path === 'hat.kind' && v === 'cowboy' && (!L.hat.color || L.hat.color === '#2f3133')) L.hat.color = '#dcc08e';
      // something in its own colours starts in them; a plain one needs a colour
      const pre = { 'top.kind': 't-', 'bottom.kind': 'p-', 'shoes.kind': 's-', 'hat.kind': 'c-' }[path], part = pre && L[path.split('.')[0]];
      if (part) { const it = ITEMS[pre + v], was = ITEMS[pre + part.kind]; if (it?.photo && part.kind !== v) { if (part.color) part.dye = part.color; part.color = null; } else if (!it?.photo && !part.color) part.color = part.dye || was?.tone || '#6f7f3a'; }
      if (path === 'hair.mix' && v !== 'none' && !L.hair.color2) L.hair.color2 = '#c8a46a';
      if (path === 'top.two' && v !== 'none' && !L.top.accent) L.top.accent = '#d9d9d2'; if (path === 'bottom.two' && v !== 'none' && !L.bottom.accent) L.bottom.accent = '#d9d9d2';
      if (part) { delete part.amt; delete part.gloss; } if (path === 'sk.brow') v = v || undefined; if (path === 'nails.kind' && !L.nails) L.nails = { color: '#a51d26', shine: 0.8 };
      set(path, v); look2(path); const mate = path === 'top.kind' && { rashguard: 'boardshorts' }[v] || v; if (path === 'top.kind' && ITEMS['t-' + v]?.under && !ITEMS['t-' + v].whole && ITEMS['p-' + mate]) L.bottom = { ...L.bottom, kind: mate, color: null, pattern: 'none', two: 'none' };      // a two-piece comes as a pair
      if (path === 'sex') delete L.body;                             // an exact build belongs to the body it was made on
      if (path === 'hip' && !L.hipColor) L.hipColor = '#e3267f';
      if (path === 'sex' && v === 'f') L.beard = { style: 'none', len: 0.4 };
      draw(); rebuild(); return;
    }
    if (sw?.dataset.sw.startsWith('stage.')) { stage[sw.dataset.sw.slice(6)] = b.dataset.v; light(); draw(); return; }
    if (sw) { set(sw.dataset.sw, b.dataset.v || null); look2(sw.dataset.sw); draw(); rebuild(); return; }
    if (b.closest('[data-spot]')) { spot = b.dataset.v; draw(); return; }
    if (b.dataset.ink !== undefined) {
      L.tattoos = L.tattoos.filter((t) => t.at !== spot);
      if (b.dataset.ink) L.tattoos.push({ at: spot, design: b.dataset.ink, ink: '#1f2a33' });
      draw(); rebuild(); return;
    }
    if (b.closest('[data-inkc]')) { const t = L.tattoos.find((x) => x.at === spot); if (t) t.ink = b.dataset.v; draw(); rebuild(); }
  });
  // the camera goes to what is being changed
  function look2(path) {
    const v = /^nails/.test(path) ? 'body' : /^(sk\.|hair|beard|brow|lash|eyes|glasses|earrings|pierce|hat|mask|lips|shadow|paint|scar|face)/.test(path) ? 'face' : /^(top|neck|bandana)/.test(path) ? 'top' : /^(bottom|shoes|sock|gaiters|hip)/.test(path) ? 'legs' : null;
    if (v && view !== 'back' && view !== v) { view = v; zoom = 1; pan.x = pan.y = 0; setCamBtn(); frameCam(); }
  }
  // sliders move only on a sideways drag, so scrolling the panel up and down never changes them
  let sl = null;
  body.addEventListener('pointerdown', (e) => {
    const w = e.target.closest('.rng'); if (!w) return;
    sl = { w, input: w.querySelector('input'), x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
    if (e.pointerType === 'mouse') { sl.on = true; w.setPointerCapture(e.pointerId); slide(e.clientX); }
  });
  body.addEventListener('pointermove', (e) => {
    if (!sl || e.pointerId !== sl.id) return;
    const dx = e.clientX - sl.x, dy = e.clientY - sl.y;
    if (!sl.on) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { sl = null; return; }     // a scroll: leave the slider alone
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) { sl.on = true; try { sl.w.setPointerCapture(e.pointerId); } catch {} }
      else return;
    }
    slide(e.clientX);
  });
  const endSlide = (e) => { if (!sl || e.pointerId !== sl.id) return; if (sl.on) sl.input.dispatchEvent(new Event('change', { bubbles: true })); sl = null; };
  for (const ev of ['pointerup', 'pointercancel']) body.addEventListener(ev, endSlide);
  function slide(x) {
    const i = sl.input, r = i.getBoundingClientRect(), mn = +i.min, mx = +i.max, st = +i.step || 0.01;
    const v = Math.min(mx, Math.max(mn, mn + Math.round(((x - r.left) / r.width) * (mx - mn) / st) * st));
    if (+i.value !== v) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  body.addEventListener('input', (e) => {
    const r = e.target.dataset.range, c = e.target.dataset.color;
    if (r && r.startsWith('stage.')) { stage[r.slice(6)] = +e.target.value; const o = body.querySelector(`[data-out="${r}"]`); if (o) o.textContent = r === 'stage.lens' ? Math.round(+e.target.value) + '°' : fmt.len(+e.target.value); light(); return; }
    if (c && c.startsWith('stage.')) { stage[c.slice(6)] = e.target.value; light(); return; }
    if (r && r.startsWith('fx.')) { set(r, +e.target.value); const o = body.querySelector(`[data-out="${r}"]`); if (o) o.textContent = shape(+e.target.value); rebuild(true); }
    else if (r && r.startsWith('sculpt.')) {
      const v = +e.target.value, k = r.slice(7).replace('#r', ''), S = (L.sculpt ||= {}), was = S[k] || 0, right = S[k + '#r'] ?? was;
      if (e.target.dataset.two !== '1' || side === 'both') { S[k] = v; delete S[k + '#r']; } else if (side === 'left') { S[k] = v; S[k + '#r'] = right; } else { S[k] = was; S[k + '#r'] = v; }
      const o = [...body.querySelectorAll('[data-out]')].find((x) => x.dataset.out === r); if (o) o.textContent = shape(v); rebuild(true);
    }
    else if (r) { set(r, +e.target.value); const o = body.querySelector(`[data-out="${r}"]`); const f = { 'hair.vol': fmt.rel, 'beard.streak': fmt.grey, moles: fmt.f, age: fmt.age, cm: fmt.h, size: fmt.pct, muscle: fmt.mus, bicep: fmt.rel, legs: fmt.rel, chest: fmt.rel, butt: fmt.rel, freckles: fmt.f, 'hair.grey': fmt.grey }[r] || (+e.target.min < 0 ? signed : fmt.len); if (o) o.textContent = f(+e.target.value); rebuild(true); }
    if (c) { set(c, e.target.value); rebuild(true); }
  });
  body.addEventListener('change', (e) => {
    if (e.target.dataset.range) { rebuild(); if (/^(age|hair.streakA|glasses.tint)$/.test(e.target.dataset.range)) draw(); }
    if (e.target.dataset.color) { draw(); rebuild(); }
  });
  root.querySelector('.tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const hair = tab === 'Hair' || b.dataset.tab === 'Hair', posed = tab === 'Pose' || b.dataset.tab === 'Pose'; tab = b.dataset.tab; root.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b)); b.scrollIntoView({ inline: 'center', block: 'nearest' }); draw(); if (posed || (hair && L.hat?.kind && L.hat.kind !== 'none')) rebuild(); if (tab === 'Face' || (tab === 'Shape' && part !== 'body') || tab === 'Skin' || tab === 'Hair' || tab === 'Extras') { view = 'face'; pan.x = pan.y = 0; setCamBtn(); frameCam(); } else if (tab === 'Pack') { view = 'back'; pan.x = pan.y = 0; setCamBtn(); } else if (view !== 'body') { view = 'body'; pan.x = pan.y = 0; setCamBtn(); frameCam(); } });
  let pickedDog;
  root.querySelector('.hp').innerHTML = HIKER_PRESETS.map((p) => `<button data-hp="${p.id}" title="${esc(p.blurb)}">${tile('hp-' + p.id)}<span>${esc(p.name)}</span></button>`).join('');
  root.querySelector('.rm').innerHTML = K.PRESETS.map((p, i) => `<button data-preset="${i}">${tile('pr-' + i)}<span>${esc(p.name)}</span></button>`).join('');
  root.querySelector('.hp').addEventListener('click', (e) => { const b = e.target.closest('button'); const pp = b && HIKER_PRESETS.find((x) => x.id === b.dataset.hp); if (!pp) return; L = clone(pp.look); L.pack ||= {}; L.tattoos ||= []; L.fx ||= {}; pickedDog = pp.dog || 'none'; root.querySelector('.takedog').checked = pickedDog !== 'none'; draw(); rebuild(); say(pp.name + ' · ' + pp.blurb.slice(0, 60)); });
  root.querySelector('.rm').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; L = clone(K.PRESETS[+b.dataset.preset].look); L.pack ||= {}; L.tattoos ||= []; L.fx ||= {}; draw(); rebuild(); });
  let sayT; function say(m) { busyEl.textContent = m; busyEl.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => { busyEl.classList.remove('on'); busyEl.textContent = 'Tailoring…'; }, 3500); }
  function loadText(text) { try { const r = K.importBuild(text); L = r.look; if (L.pack?.poles === 'none') noPoles = true; draw(); rebuild(); say('Loaded ' + r.name); } catch (err) { say(err.message); } }
  function exportLook() {
    const txt = JSON.stringify(K.exportBuild(L), null, 1), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'hiker-build.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    navigator.clipboard?.writeText(txt).then(() => say('Saved hiker-build.json and copied it'), () => say('Saved hiker-build.json'));
  }
  root.querySelector('.credits').addEventListener('toggle', async (e) => {
    const box = e.target.querySelector('.cred'); if (!e.target.open || box.dataset.done) return;
    try { const by = {}; for (const r of await (await fetch(file('assets/people/credits.json'))).json()) (by[r.by + '|' + r.lic] ||= []).push(r);
      box.innerHTML = '<p class="note">Made by members of the <a href="http://www.makehumancommunity.org/" target="_blank" rel="noopener">MakeHuman community</a> and shared under free licences (CC0, or <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC-BY</a>). Refitted, thinned and recoloured for this game.</p>' + Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([k, l]) => `<p><b>${esc(k.split('|')[0])}</b> (${esc(k.split('|')[1])}): ${l.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.label)}</a>`).join(', ')}</p>`).join(''); box.dataset.done = 1; } catch { box.textContent = 'The list needs a connection. It is also in CREDITS-PEOPLE.md in the game’s repository.'; }
  }, true);
  root.querySelector('.io input').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) f.text().then(loadText); });
  function close(result, dog, only) { cancelAnimationFrame(raf); removeEventListener('resize', resize); clearTimeout(timer); building++; pet?.dispose(); person?.dispose(true); picRT?.dispose(); renderer.dispose(); renderer.forceContextLoss(); root.remove(); onDone(result, dog, only, spK); }
  root.addEventListener('click', (e) => {
    const sp = e.target.closest('.spPick [data-sp]')?.dataset.sp; if (sp) { e.stopPropagation(); spK = sp; draw(); return; }
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'random') { L = K.randomHiker(Math.floor(Math.random() * 1e6)).look; L.pack ||= {}; draw(); rebuild(); }
    if (a === 'resetface' || a === 'resetbody') { const keys = a === 'resetface' ? Object.values(K.FACE_SLIDERS).flat().map((x) => x[0]) : K.BODY_SLIDERS.map((x) => x[0]); for (const k of keys) delete L.fx?.[k]; draw(); rebuild(); }
    if (a === 'export') exportLook();
    if (a === 'btl') { const t = root.querySelector('.btl textarea'); if (t.value.trim()) { loadText(t.value); t.value = ''; } else say('Copy a code in Born To Live first: Characters, then Copy character code'); }
    if (a === 'resetshape') { for (const g of SCULPT_GROUPS) if (g[0] === part) for (const s of g[2]) { delete L.sculpt?.[s[0]]; delete L.sculpt?.[s[0] + '#r']; } draw(); rebuild(); }
    if (a === 'fine') { L.sk = cleanSkin({ gender: L.sex === 'f' ? 0 : 1, brow: '3' }); draw(); rebuild(); }
    if (a === 'plain') { delete L.sk; draw(); rebuild(); }
    if (a === 'poleson' || a === 'polesoff') { noPoles = a === 'polesoff'; draw(); rebuild(); }
    if (a === 'resetpack') { L.pack = {}; draw(); rebuild(); }
    if (a === 'resetpose') { delete L.pose; draw(); rebuild(); }
    if (a === 'exact') { const m0 = L.muscle ?? 0.5, w0 = L.size ?? 0.5; L.body = { sex: L.sex === 'f' ? 0 : 1, m: 0.25 + m0 * 0.55, w: 0.15 + w0 * 1.4, mix: [0.33, 0.33, 0.34], prop: 0.5, cup: 0.5, firm: 0.5, m0, w0 }; draw(); rebuild(); }
    if (a === 'nobody') { delete L.body; draw(); rebuild(); }
    if (a === 'import') root.querySelector('.io input').click();
    if (a === 'paste') navigator.clipboard?.readText().then(loadText, () => say('Paste is blocked here. Use Import with the file instead.'));
    if (a === 'bring') { L = K.modernise(clone(mine.look)); L.pack ||= {}; L.tattoos ||= []; L.fx ||= {}; root.querySelector('.bring').hidden = true; root.querySelector('.same').checked = true; draw(); rebuild(); say('Here is your hiker'); }
    if (a === 'cancel') close(null);
    if (a === 'done') { L.pack ||= {}; if (noPoles) L.pack.poles = 'none'; else delete L.pack.poles; }
    if (a === 'done') close(L, root.querySelector('.takedog').checked ? pickedDog : undefined, !root.querySelector('.same').checked);
  });
  addEventListener('resize', resize);
  resize(); draw(); rebuild(); raf = requestAnimationFrame(loop);
  return { close };
}
