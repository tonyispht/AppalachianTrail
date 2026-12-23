// The hiker creator: a lit turntable and a panel of choices. Changes show on the model as you make them.
import * as THREE from 'three';
import { Person } from './person.js';
import { hasFaces } from './body.js';
import { ATM } from '../sky.js';
import * as K from './looks.js';
import { HIKER_PRESETS } from '../presets.js';
import { TATTOO_SPOTS, TATTOOS, inkIcon } from './wear.js';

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
#creator .presets{display:flex;gap:6px;gap:6px;overflow-x:auto;padding:4px 14px 8px;scrollbar-width:thin}
#creator .presets button{flex:none;font-size:12.5px;padding:6px 11px}
#creator .tabs{display:flex;gap:2px;padding:0 10px;border-bottom:1px solid rgba(240,232,200,.15)}
#creator .tabs button{flex:1;border:none;border-radius:10px 10px 0 0;background:none;padding:9px 2px;font-size:13px;opacity:.7}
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
#creator .ink{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}
#creator .ink button{padding:4px;border-radius:10px;font-size:11px;display:flex;flex-direction:column;align-items:center;gap:2px}
#creator .ink button.on{background:rgba(108,132,52,.92)}
#creator .ink canvas{position:static;width:40px;height:40px;cursor:pointer;background:#e8dcc8;border-radius:6px}
#creator .sec{margin:14px 0 0;padding-top:8px;border-top:1px solid rgba(240,232,200,.15);font:600 15px Georgia,serif;color:#e6cf85}
#creator .note{font-size:12.5px;opacity:.78;margin:8px 0}
#creator .foot{display:flex;gap:8px;padding:10px 14px max(12px,env(safe-area-inset-bottom));border-top:1px solid rgba(240,232,200,.15)}
#creator .foot button{flex:1}
#creator .more>summary{cursor:pointer;list-style:none;padding:3px 14px 6px;font-size:12.5px;opacity:.8}#creator .more>summary::-webkit-details-marker{display:none}#creator .more>summary::before{content:'▸ '}#creator .more[open]>summary::before{content:'▾ '}
@media (max-aspect-ratio:1/1){#creator{grid-template-columns:minmax(0,1fr);grid-template-rows:34% minmax(0,1fr)}#creator .head{padding:6px 14px 2px}#creator h2{font-size:19px}#creator .head button{padding:5px 10px;font-size:12.5px}#creator .tabs button{padding:6px 2px;font-size:12.5px}#creator .body{padding:2px 14px 10px}#creator .row{padding:4px 0 0}#creator .lab{margin-bottom:2px}#creator .rng{padding:0}#creator input[type=range]{height:22px}#creator .seg button{padding:5px 10px;font-size:12.5px}#creator .foot{padding:6px 12px max(8px,env(safe-area-inset-bottom))}#creator .foot button{padding:8px 12px}#creator .cams{flex-wrap:nowrap;gap:4px;bottom:5px}#creator .cams button{padding:4px 8px;font-size:11.5px;white-space:nowrap}#creator .tag{top:6px;font-size:11px}#creator .tag b{font-size:15px}#creator .side{border-left:none;border-top:1px solid rgba(240,232,200,.16)}#creator .cams{bottom:8px}#creator .cams button{padding:6px 10px;font-size:12.5px}}
@media (max-height:520px){#creator h2{font-size:17px}#creator .head{padding:6px 12px 2px}#creator .head button{padding:5px 10px;font-size:12.5px}
  #creator .presets{padding:2px 12px 5px}#creator .presets button{padding:4px 9px;font-size:12px}#creator .tabs button{padding:6px 2px;font-size:12.5px}
  #creator .body{padding:2px 14px 10px}#creator .row{padding:6px 0 2px}#creator .foot{padding:6px 12px max(6px,env(safe-area-inset-bottom))}#creator .foot button{padding:7px 12px}
  #creator .cams{bottom:6px;gap:4px}#creator .cams button{padding:5px 9px;font-size:12px}#creator .tag{top:6px;font-size:11px}#creator .tag b{font-size:15px}}
`;

const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const feet = (m) => { const inch = Math.round(m / 0.0254); return `${Math.floor(inch / 12)}′ ${inch % 12}″ · ${Math.round(m * 100)} cm`; };
const PACK_NAME = { frame: 'Framed pack', frameless: 'Frameless pack', hauler: 'Big hauler', thrift: 'Thrift store pack', none: 'No pack' };

export function openCreator({ look, pack, gear, Gear, onDone, tab: tab0 }) {
  if (!document.getElementById('creatorCss')) { const st = document.createElement('style'); st.id = 'creatorCss'; st.textContent = CSS; document.head.appendChild(st); }
  let L = clone(look); L.pack ||= {}; L.tattoos ||= []; L.fx ||= {};
  let needCm = !L.cm;                                                // older saves: take the height they had and keep it from now on
  const root = document.createElement('div'); root.id = 'creator';
  root.innerHTML = `<div class="stage"><canvas></canvas><div class="busy">Tailoring…</div><div class="tag"></div>
      <div class="cams"><button data-cam="body" class="on">Full body</button><button data-cam="face">Face</button><button data-cam="back">Pack</button><button data-anim="walk">▶ Walk</button><button data-anim="run">🏃 Run</button></div></div>
    <div class="side"><div class="head"><h2>Your hiker</h2><button data-act="random" title="Surprise me">🎲 Random</button></div>
      <details class="more"><summary>Ready-made hikers, import &amp; export</summary>
      <div class="io"><button data-act="export" title="Save this hiker as a file you can share">⬇ Export</button><button data-act="import" title="Load a hiker file">⬆ Import</button><button data-act="paste" title="Load a hiker you copied">📋 Paste</button><input type="file" accept=".json,application/json,text/plain" hidden></div>
      <div class="presets hp" title="Ready-made hikers">${HIKER_PRESETS.map((p) => `<button data-hp="${p.id}">${p.name}</button>`).join('')}</div>
      <label class="io hpdog"><input type="checkbox" class="takedog"> <span>Also take their trail companion</span></label>
      <div class="presets">${K.PRESETS.map((p, i) => `<button data-preset="${i}">${p.name}</button>`).join('')}</div>
      </details>
      <div class="tabs">${['Body', 'Face', 'Hair', 'Clothes', 'Pack', 'Tattoos'].map((t, i) => `<button data-tab="${t}" class="${t === (tab0 || 'Body') ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="body"></div>
      <div class="foot"><button data-act="cancel">Cancel</button><button data-act="done" class="primary">Hit the trail</button></div></div>`;
  document.body.appendChild(root);
  const $ = (q) => root.querySelector(q), body = $('.body');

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
  const camGoal = { y: 1, d: 4, ty: 0.9 }, camNow = { y: 1, d: 4, ty: 0.9 };
  function frameCam() {
    const h = person?.height || 1.75;
    if (view === 'face') Object.assign(camGoal, { ty: h - 0.12, y: h - 0.08, d: 0.95 * zoom });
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
      person.update(dt, { speed: anim === 'walk' ? 1.35 : anim === 'run' ? 3 : 0, run: anim === 'run', load: 0.3 });
    }
    cam.position.set(0, camNow.y, camNow.d); cam.lookAt(0, camNow.ty, 0);
    // the game's air would fog a close-up: clear it while drawing the stage
    for (const k of ['uMist', 'uHaze', 'uWet', 'uNight']) { saved[k] = ATM[k].value; ATM[k].value = k === 'uHaze' ? 1e-6 : 0; }
    renderer.render(scene, cam);
    for (const k in saved) ATM[k].value = saved[k];
  }
  // rebuilding takes a moment: do it after the controls settle, cheaply while a slider is moving
  let timer = 0, quick = false;
  function rebuild(fast) {
    clearTimeout(timer); quick = !!fast;
    $('.busy').classList.add('on');
    timer = setTimeout(() => {
      const t = ++building;
      requestAnimationFrame(() => setTimeout(() => {
        if (t !== building) return;
        const p = new Person(L, { pack: { ...pack, color: L.pack.color || undefined, accent: L.pack.accent || undefined }, res: quick ? 256 : 512, skinRes: quick ? 512 : 1024 });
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
  // drag to turn, wheel or pinch to come closer
  // a finger that leaves without a pointerup (cancelled, captured elsewhere) must not leave a stale touch behind
  let drag = null, pinch = 0; const pts = new Map();
  const release = (e) => { pts.delete(e.pointerId); drag = pts.size === 1 ? [...pts.values()][0][0] : null; pinch = 0; };
  canvas.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, [e.clientX, e.clientY]); drag = e.clientX; pinch = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (view === 'back') { view = 'body'; spin = person?.group.rotation.y ?? spin; setCamBtn(); }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size >= 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) { zoom = Math.max(0.45, Math.min(1.5, zoom * pinch / d)); frameCam(); }
      pinch = d; return;
    }
    if (drag === null) { drag = e.clientX; return; }
    spin += (e.clientX - drag) * 0.012; drag = e.clientX;
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, release);
  canvas.addEventListener('wheel', (e) => { zoom = Math.max(0.45, Math.min(1.5, zoom * Math.exp(e.deltaY * 0.001))); frameCam(); e.preventDefault(); }, { passive: false });
  const setCamBtn = () => root.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('on', b.dataset.cam === view));
  root.querySelector('.cams').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cam) { view = b.dataset.cam; zoom = 1; setCamBtn(); frameCam(); }
    if (b.dataset.anim) { anim = anim === b.dataset.anim ? null : b.dataset.anim; root.querySelectorAll('[data-anim]').forEach((x) => x.classList.toggle('on', x.dataset.anim === anim)); }
  });

  /* ---------- controls ---------- */
  const get = (path) => path.split('.').reduce((o, k) => o?.[k], L);
  const set = (path, v) => { const ks = path.split('.'); let o = L; for (const k of ks.slice(0, -1)) o = o[k] ||= {}; o[ks.at(-1)] = v; };
  const seg = (label, path, opts, after) => `<div class="row"><div class="lab">${label}</div><div class="seg" data-seg="${path}"${after ? ` data-after="${after}"` : ''}>${Object.entries(opts).map(([v, t]) => `<button data-v="${esc(v)}" class="${String(get(path) ?? (path.endsWith('pattern') ? 'none' : '')) === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`;
  const slider = (label, path, min, max, step, fmt) => { const v = get(path) ?? (min < 0 ? 0 : min); return `<div class="row"><div class="lab">${label}<i data-out="${path}">${fmt(v)}</i></div><div class="rng"><input type="range" data-range="${path}" min="${min}" max="${max}" step="${step}" value="${v}"></div></div>`; };
  const swatch = (label, path, colors, none) => `<div class="row"><div class="lab">${label}</div><div class="sw" data-sw="${path}">${none ? `<button data-v="" title="None" style="background:repeating-linear-gradient(45deg,#555 0 4px,#333 4px 8px)" class="${get(path) ? '' : 'on'}"></button>` : ''}${colors.map((c) => `<button data-v="${c}" title="${c}" style="background:${c}" class="${get(path) === c ? 'on' : ''}"></button>`).join('')}<input type="color" data-color="${path}" value="${/^#[0-9a-f]{6}$/i.test(get(path) || '') ? get(path) : '#888888'}" title="Any colour"></div></div>`;
  const shape = (v) => (Math.abs(v) < 0.005 ? '0' : (v > 0 ? '+' : '−') + Math.round(Math.abs(v) * 100));
  const sliders = (list) => list.map(([k, label]) => slider(label, 'fx.' + k, -1, 1, 0.01, shape)).join('');
  const head = (t) => `<div class="sec">${t}</div>`;
  const colorNone = (label, path, colors) => swatch(label, path, colors, true);
  const fmt = { age: (v) => `${Math.round(v)} years`, pct: (v) => ['very slim', 'slim', 'average', 'sturdy', 'heavy', 'very heavy'][Math.min(5, Math.floor(v * 6))],
    rel: (v) => Math.abs(v) < 0.05 ? 'average' : (v > 0 ? 'bigger ' : 'smaller ') + Math.round(Math.abs(v) * 100) + '%', mus: (v) => ['soft', 'average', 'fit', 'athletic'][Math.min(3, Math.floor(v * 4))], h: (v) => feet(v / 100), len: (v) => `${Math.round(v * 100)}%`, grey: (v) => v < 0.05 ? 'none' : `${Math.round(v * 100)}%`, f: (v) => v < 0.05 ? 'none' : v < 0.5 ? 'a few' : 'lots' };
  let tab = tab0 || 'Body', spot = 'forearmL';
  const CLOTH = K.CLOTH;
  function draw() {
    const m = L.sex === 'm';
    if (tab === 'Body') body.innerHTML = seg('Sex', 'sex', { m: 'Male', f: 'Female' }, 'sex') + slider('Age', 'age', 10, 85, 1, fmt.age) + slider('Height', 'cm', 120, 210, 1, fmt.h)
      + slider('Body size', 'size', 0, 1, 0.01, fmt.pct) + slider('Muscle', 'muscle', 0, 1, 0.01, fmt.mus)
      + slider('Biceps', 'bicep', -1, 1, 0.01, fmt.rel) + slider('Legs', 'legs', -1, 1, 0.01, fmt.rel)
      + (!m && L.age >= 18 ? slider('Chest', 'chest', -1, 1, 0.01, fmt.rel) : '') + (!m && L.age >= 18 ? slider('Buttocks', 'butt', -1, 1, 0.01, fmt.rel) : '') + swatch('Skin tone', 'skin', K.SKIN) + slider('Freckles', 'freckles', 0, 1, 0.01, fmt.f)
      + (hasFaces() ? head('Proportions') + sliders(K.BODY_SLIDERS.filter((x) => !x[2] || L.age >= 18)) + `<div class="row"><button data-act="resetbody">↺ Reset proportions</button></div>` : '')
      + `<p class="note">Chest and buttocks sliders are for adult women. Ages under 16 get a child's build. Each setting stays as you leave it: changing one never changes another.</p>`;
    if (tab === 'Face') body.innerHTML = seg('Face type', 'face', Object.fromEntries([...Array(8)].map((_, i) => [String(i), `${i + 1}`])), 'num') + swatch('Eye colour', 'eyes', Object.values(K.EYES))
      + (m && L.age >= 16 ? seg('Facial hair', 'beard.style', K.BEARDS) + slider('Beard length', 'beard.len', 0, 1, 0.01, fmt.len) + (['long', 'wizard'].includes(L.beard?.style) ? '<p class="note">Long and wizard beards hang down over your chest. The slider sets how far.</p>' : '') : '')
      + (hasFaces() ? `<div class="row"><button data-act="resetface">↺ Reset face shape</button></div>` + Object.entries(K.FACE_SLIDERS).map(([t, list]) => head(t) + sliders(list)).join('') : '')
      + head('Brows, skin and make-up') + seg('Brows', 'brows', K.BROWS) + colorNone('Brow colour (none = hair colour)', 'browColor', Object.values(K.HAIR))
      + colorNone('Lip colour', 'lips', K.LIPS) + colorNone('Eyeshadow', 'shadow', K.SHADOWS) + slider('Eyeliner', 'liner', 0, 1, 0.01, fmt.len) + (L.age >= 16 ? slider('Blush', 'blush', 0, 1, 0.01, fmt.len) : '')
      + slider('Moles', 'moles', 0, 1, 0.01, fmt.f) + seg('Scar', 'scar', K.SCARS) + seg('Earrings', 'earrings', K.EARRINGS);
    if (tab === 'Hair') body.innerHTML = seg('Style', 'hair.style', K.HAIR_STYLES) + slider('Length', 'hair.len', 0, 1, 0.01, fmt.len) + swatch('Colour', 'hair.color', Object.values(K.HAIR)) + slider('Greying', 'hair.grey', 0, 1, 0.01, fmt.grey);
    if (tab === 'Clothes') body.innerHTML = seg('Fit', 'fit', K.FITS) + seg('Top', 'top.kind', K.TOPS) + swatch('Top colour', 'top.color', CLOTH) + seg('Top pattern', 'top.pattern', K.PATTERNS) + (['shell', 'fleece'].includes(L.top.kind) || (L.top.pattern && L.top.pattern !== 'none') ? swatch(L.top.pattern && L.top.pattern !== 'none' ? 'Second colour' : 'Shoulders and sleeves', 'top.accent', CLOTH) : '')
      + seg('Bottoms', 'bottom.kind', K.BOTTOMS) + swatch('Bottoms colour', 'bottom.color', ['#55583f', '#4f5540', '#3a3c3e', '#2f3133', '#8a7d5a', '#b9a27c', '#2b3a52', '#6b4a30', ...CLOTH.slice(0, 6), ...K.VIVID]) + seg('Bottoms pattern', 'bottom.pattern', K.PATTERNS) + (L.bottom.pattern && L.bottom.pattern !== 'none' ? swatch('Second colour', 'bottom.accent', CLOTH) : '')
      + seg('Footwear', 'shoes.kind', K.SHOES) + swatch('Footwear colour', 'shoes.color', ['#6b4a30', '#4a3a2c', '#7a5a3a', '#3a3a38', ...CLOTH]) + (L.shoes.kind === 'runners' ? swatch('Sole and trim', 'shoes.accent', ['#e0683a', '#c9a227', '#2f7f86', '#d9d9d2', '#2f3133']) : '')
      + seg('Socks', 'sockKind', K.SOCKS) + swatch('Sock colour', 'socks', ['#8a8478', '#5a5f66', '#9a9488', '#4f6577', '#2f3133', '#e8e6df'])
      + seg('Hat', 'hat.kind', K.HATS) + (L.hat?.kind !== 'none' && L.hat?.kind !== 'outdoor76' ? swatch('Hat colour', 'hat.color', ['#dcc08e', ...CLOTH]) : '')
      + (!m && L.age >= 18 ? seg('Bra', 'braless', { false: 'Wearing one', true: 'None' }, 'bool') : '') + seg('Gloves', 'gloves', { false: 'None', true: 'Fingerless' }, 'bool') + seg('Gaiters', 'gaiters', { false: 'None', true: 'Over the boots' }, 'bool')
      + '<div class="row"><div class="lab" style="opacity:.8">Accessories</div></div>' + seg('Glasses', 'glasses.style', K.GLASSES) + (L.glasses?.style === 'sport' ? swatch('Lens colour', 'glasses.lens', K.LENS) : '') + (L.glasses?.style === 'specs' ? swatch('Frame colour', 'glasses.frame', ['#15161a', '#6b4a30', '#9a9894', '#c9a227', '#8a2f2f']) : '') + seg('Bandana', 'bandana', { '': 'None', '#8a2f2f': 'Red', '#2a62b8': 'Blue', '#c9a227': 'Gold', '#3f5a45': 'Green' });
    if (tab === 'Pack') {
      const t = Gear && gear ? Gear.totals(gear) : null;
      body.innerHTML = `<div class="row"><div class="lab">Your pack</div><p class="note"><b>${PACK_NAME[pack.kind] || 'Pack'}</b>${pack.kind !== 'none' ? ` · about ${Math.round(pack.liters || 40)} litres` : ''}${t ? ` · ${t.lb.toFixed(1)} lb of gear` : ''}.<br>The size follows your gear list: a light load rides in a small frameless pack, a heavy one in a big framed hauler. A foam pad rides outside, bottles sit in the side pockets, and poles go in your hands.</p></div>`
        + swatch('Pack colour', 'pack.color', ['#2b3a52', '#25324a', '#d9d9d2', '#8a3b2e', '#3f5a45', '#c9a227', '#2f7f86', '#2f3133', '#7a4560', '#d0782e'], true)
        + swatch('Bottom panel', 'pack.accent', ['#1c2230', '#3a3d40', '#20242a', '#3b302a', '#55583f'], true);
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
  }
  function icon(c, design) {
    const g = c.getContext('2d'); g.clearRect(0, 0, 40, 40); if (!design) { g.strokeStyle = '#999'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, 10); g.lineTo(30, 30); g.stroke(); return; }
    g.drawImage(inkIcon(design), 4, 4, 32, 32);
  }
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const sg = b.closest('[data-seg]'), sw = b.closest('[data-sw]');
    if (sg) {
      const path = sg.dataset.seg, a = sg.dataset.after; let v = b.dataset.v;
      if (a === 'bool') v = v === 'true'; if (a === 'num') v = +v; if (path === 'bandana' && !v) v = null;
      if (path === 'hat.kind' && !L.hat) L.hat = { color: '#2f3133' };
      if (path === 'glasses.style' && !L.glasses) L.glasses = { lens: '#1f8fe0' };
      if (path === 'hat.kind' && v === 'cowboy' && L.hat.color === '#2f3133') L.hat.color = '#dcc08e';
      set(path, v);
      if (path === 'sex' && v === 'f') L.beard = { style: 'none', len: 0.4 };
      draw(); rebuild(); return;
    }
    if (sw) { set(sw.dataset.sw, b.dataset.v || null); draw(); rebuild(); return; }
    if (b.closest('[data-spot]')) { spot = b.dataset.v; draw(); return; }
    if (b.dataset.ink !== undefined) {
      L.tattoos = L.tattoos.filter((t) => t.at !== spot);
      if (b.dataset.ink) L.tattoos.push({ at: spot, design: b.dataset.ink, ink: '#1f2a33' });
      draw(); rebuild(); return;
    }
    if (b.closest('[data-inkc]')) { const t = L.tattoos.find((x) => x.at === spot); if (t) t.ink = b.dataset.v; draw(); rebuild(); }
  });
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
    if (r && r.startsWith('fx.')) { set(r, +e.target.value); const o = body.querySelector(`[data-out="${r}"]`); if (o) o.textContent = shape(+e.target.value); rebuild(true); }
    else if (r) { set(r, +e.target.value); const o = body.querySelector(`[data-out="${r}"]`); const f = { age: fmt.age, cm: fmt.h, size: fmt.pct, muscle: fmt.mus, bicep: fmt.rel, legs: fmt.rel, chest: fmt.rel, butt: fmt.rel, freckles: fmt.f, 'hair.grey': fmt.grey }[r] || fmt.len; if (o) o.textContent = f(+e.target.value); rebuild(true); }
    if (c) { set(c, e.target.value); rebuild(true); }
  });
  body.addEventListener('change', (e) => {
    if (e.target.dataset.range) { rebuild(); if (e.target.dataset.range === 'age') draw(); }
    if (e.target.dataset.color) { draw(); rebuild(); }
  });
  root.querySelector('.tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.tab; root.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b)); draw(); if (tab === 'Face') { view = 'face'; setCamBtn(); frameCam(); } else if (tab === 'Pack') { view = 'back'; setCamBtn(); } else if (view !== 'body') { view = 'body'; setCamBtn(); frameCam(); } });
  let pickedDog;
  root.querySelector('.hp').addEventListener('click', (e) => { const b = e.target.closest('button'); const pp = b && HIKER_PRESETS.find((x) => x.id === b.dataset.hp); if (!pp) return; L = clone(pp.look); L.pack ||= {}; L.tattoos ||= []; L.fx ||= {}; pickedDog = pp.dog || 'none'; root.querySelector('.takedog').checked = pickedDog !== 'none'; draw(); rebuild(); say(pp.name + ' · ' + pp.blurb.slice(0, 60)); });
  root.querySelector('.presets:not(.hp)').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; L = clone(K.PRESETS[+b.dataset.preset].look); L.pack ||= {}; L.tattoos ||= []; L.fx ||= {}; draw(); rebuild(); });
  const busyEl = root.querySelector('.busy');
  let sayT; function say(m) { busyEl.textContent = m; busyEl.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => { busyEl.classList.remove('on'); busyEl.textContent = 'Tailoring…'; }, 3500); }
  function loadText(text) { try { const r = K.importBuild(text); L = r.look; draw(); rebuild(); say('Loaded ' + r.name); } catch (err) { say(err.message); } }
  function exportLook() {
    const txt = JSON.stringify(K.exportBuild(L), null, 1), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'hiker-build.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    navigator.clipboard?.writeText(txt).then(() => say('Saved hiker-build.json and copied it'), () => say('Saved hiker-build.json'));
  }
  root.querySelector('.io input').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) f.text().then(loadText); });
  function close(result, dog) { cancelAnimationFrame(raf); removeEventListener('resize', resize); clearTimeout(timer); building++; person?.dispose(); renderer.dispose(); root.remove(); onDone(result, dog); }
  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'random') { L = K.randomHiker(Math.floor(Math.random() * 1e6)).look; draw(); rebuild(); }
    if (a === 'resetface' || a === 'resetbody') { const keys = a === 'resetface' ? Object.values(K.FACE_SLIDERS).flat().map((x) => x[0]) : K.BODY_SLIDERS.map((x) => x[0]); for (const k of keys) delete L.fx?.[k]; draw(); rebuild(); }
    if (a === 'export') exportLook();
    if (a === 'import') root.querySelector('.io input').click();
    if (a === 'paste') navigator.clipboard?.readText().then(loadText, () => say('Paste is blocked here. Use Import with the file instead.'));
    if (a === 'cancel') close(null);
    if (a === 'done') close(L, root.querySelector('.takedog').checked ? pickedDog : undefined);
  });
  addEventListener('resize', resize);
  resize(); draw(); rebuild(); raf = requestAnimationFrame(loop);
  return { close };
}
