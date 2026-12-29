// A small studio for looking at hikers outside the game: same people code, same materials, simple lights.
import * as THREE from 'three';
import { loadPeople, loadFaces, loadLife, people } from '@people/body.js';
import { Person } from '@people/person.js';
import * as K from '@people/looks.js';
import { ATM } from '@src/sky.js';
import { HIKER_PRESETS } from '@src/presets.js';
import { SK } from '@people/fineskin.js';
import * as Extra from '@extra';
import * as Wd from '@people/wardrobe.js';
import { overBraid } from '@people/frontbraid.js';
const W = 1400, H = 1000;
const canvas = document.createElement('canvas'); document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x59655a);
scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x3a3020, 1.15));
const key = new THREE.DirectionalLight(0xfff0dc, 2.8); key.position.set(2.2, 3.6, 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
Object.assign(key.shadow.camera, { left: -3, right: 3, top: 2.6, bottom: -0.3, near: 0.5, far: 14 }); scene.add(key); scene.add(key.target);
const rim = new THREE.DirectionalLight(0xb8d4ff, 1.6); rim.position.set(-3, 2.5, -3); scene.add(rim);
const fill = new THREE.DirectionalLight(0xffe2c4, 0.5); fill.position.set(-2.5, 1, 2.5); scene.add(fill);
const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 64), new THREE.MeshStandardMaterial({ color: 0x6b6a52, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 60);
for (const k of ['uMist', 'uWet', 'uNight']) if (ATM[k]) ATM[k].value = 0; if (ATM.uHaze) ATM.uHaze.value = 1e-6;
const b64 = async (u) => { const b = new Uint8Array(await (await fetch(u)).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const PACK = { kind: 'frame', liters: 48, pad: 'foam', poles: 'alu', bottles: 2 };
let shown = [];
const clear = () => { for (const p of shown) p.dispose(); shown = []; };
window.lab = {
  K, SK, HIKER_PRESETS, Extra, THREE, Wd, scene, renderer, cam, people, key,
  async init() { await loadPeople(await b64('/data/people.bin')); await loadFaces(await (await fetch('/data/faces.bin')).arrayBuffer()); await loadLife(await (await fetch('/data/life.bin')).arrayBuffer()); if (Extra.init) await Extra.init(); return people().NB; },
  // list: [{ look, pack, yaw, pose }]; view: 'body' | 'face' | 'bust' | { d, y, ty, fov }
  async shoot(list, { view = 'body', w = W, h = H, cols, gap, speed = 0, frames = 1, bg, steps = 6 } = {}) {
    clear(); renderer.setPixelRatio(1); renderer.setSize(w, h, false); cam.aspect = w / h; if (bg) scene.background.set(bg);
    const n = list.length, times = [];
    const G = gap ?? (view === 'face' ? 0.42 : view === 'bust' ? 0.62 : 0.95);
    for (let i = 0; i < n; i++) {
      const it = list[i], t0 = performance.now();
      it.look = K.modernise(JSON.parse(JSON.stringify(it.look))); if (!it.old) await Wd.prepare(it.look);
      const p = new Person(JSON.parse(JSON.stringify(it.look)), { pack: it.pack === undefined ? { ...PACK, ...(it.look.pack?.color ? { color: it.look.pack.color } : {}) } : it.pack, res: it.res || 512, skinRes: it.skinRes || 1024, skinDiv: it.skinDiv, lamp: it.lamp });
      if (it.look.overBraid) overBraid(p, it.look.overBraid);
      times.push(Math.round(performance.now() - t0));
      p.group.position.x = (i - (n - 1) / 2) * G; p.group.rotation.y = it.yaw ?? 0.35; scene.add(p.group); shown.push(p);
      const st = { speed: it.speed ?? speed, run: it.run, load: 0.3, ...(it.st || {}) }; if (it.phase !== undefined) p.gait.phase = it.phase;
      for (let k = 0; k < steps; k++) p.update(0.05, st);
      p.gait.look = 0;
    }
    const ph = Math.max(...shown.map((p) => p.height));
    let y, ty, d; const tall = 2 * Math.tan(cam.fov * Math.PI / 360);
    if (view === 'face') { ty = ph - 0.12; y = ph - 0.09; d = Math.max(0.42 / tall, n * G / tall / cam.aspect); }
    else if (view === 'bust') { ty = ph - 0.27; y = ph - 0.2; d = Math.max(0.85 / tall, n * G / tall / cam.aspect); }
    else if (view === 'body') { ty = ph * 0.5; y = ph * 0.62; d = Math.max((ph + 0.28) / tall, n * G / tall / cam.aspect); }
    else ({ y, ty, d } = view);
    if (view === 'face' || view === 'bust') shown.forEach((p) => { p.group.position.y = ph - p.height; });
    cam.position.set(0, y, d); cam.lookAt(0, ty, 0); cam.updateProjectionMatrix();
    renderer.render(scene, cam);
    return { png: canvas.toDataURL('image/jpeg', 0.92), times, heights: shown.map((p) => +p.height.toFixed(3)), tris: renderer.info.render.triangles, calls: renderer.info.render.calls };
  },
  // one hiker on a clear background, for the creator's pictures. o: { h: metres of height shown, y: 'head'|'face'|... or metres above the ground, x, yaw }
  async thumb(look, o, size = 192) {
    clear(); const bg = scene.background; scene.background = null; floor.visible = false; renderer.setClearColor(0, 0); renderer.setPixelRatio(1); renderer.setSize(size, size, false); cam.aspect = 1;
    look = K.modernise(JSON.parse(JSON.stringify(look))); await Wd.prepare(look);
    const p = new Person(look, { pack: o.pack ? { ...PACK, ...(look.pack?.color ? { color: look.pack.color, accent: look.pack.accent || undefined } : {}) } : null, res: 512, skinRes: 1024, skinDiv: 1 }); p.gait.t = 0; p.gait.phase = 0; p.group.rotation.y = o.yaw ?? 0.45; scene.add(p.group); shown.push(p); for (let k = 0; k < 6; k++) p.update(0.05, { speed: 0 }); p.gait.look = 0; for (const s of [0]) p.update(0.0001, { speed: s, lookAt: 0 });
    p.group.updateMatrixWorld(true); const at = new THREE.Vector3(); let y = o.y;
    if (typeof o.at === 'string') { p.bones[o.at].getWorldPosition(at); y = at.y + (o.dy || 0); } else at.set(0, 0, 0);
    if (o.top !== undefined) y = p.height - o.top;
    const d = o.h / (2 * Math.tan(cam.fov * Math.PI / 360)) + 0.1; cam.position.set((o.at ? at.x : 0) + (o.x || 0), y + (o.up ?? 0.06) * d, d + (o.at ? at.z : 0)); cam.lookAt((o.at ? at.x : 0) + (o.x || 0), y, o.at ? at.z : 0); cam.updateProjectionMatrix();
    renderer.render(scene, cam); const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(canvas, 0, 0); scene.background = bg; floor.visible = true; return c;
  },
  get shown() { return shown; }
};
document.title = 'ready';
