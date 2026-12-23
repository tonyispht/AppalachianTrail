// Every texture is painted on a canvas at start-up: no image files.
import * as THREE from 'three';
import { rng, file } from './util.js';
import PHOTO from '../data/photo.js';

function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}
function dataTex(data, w, h, srgb, repeat) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
function normalFrom(c, strength, repeat) {
  const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data;
  const ht = new Float32Array(w * h), out = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) ht[i] = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.6 + src[i * 4 + 2] * 0.1) / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = -(ht[y * w + (x + 1) % w] - ht[y * w + (x + w - 1) % w]) * strength;
    const ny = -(ht[((y + 1) % h) * w + x] - ht[((y + h - 1) % h) * w + x]) * strength;
    const l = Math.hypot(nx, ny, 1), o = (y * w + x) * 4;
    out[o] = (nx / l * 0.5 + 0.5) * 255; out[o + 1] = (ny / l * 0.5 + 0.5) * 255; out[o + 2] = (1 / l * 0.5 + 0.5) * 255; out[o + 3] = 255;
  }
  return dataTex(out, w, h, false, repeat);
}
// bleed the leaf colour into transparent pixels so mip levels don't get dark halos
function cutout(c, bleed) {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
  const out = new Uint8Array(d);
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 60) { out[i] = bleed[0]; out[i + 1] = bleed[1]; out[i + 2] = bleed[2]; }
  return dataTex(out, w, h, true, false);
}

function leaf(g, x, y, a, len, wid, hue, sat, lit) {
  g.save(); g.translate(x, y); g.rotate(a);
  const gr = g.createLinearGradient(-wid / 2, 0, wid / 2, len);
  gr.addColorStop(0, `hsl(${hue},${sat}%,${lit * 0.7}%)`);
  gr.addColorStop(0.55, `hsl(${hue - 6},${sat}%,${lit}%)`);
  gr.addColorStop(1, `hsl(${hue - 14},${sat}%,${lit * 1.2}%)`);
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(wid * 0.75, len * 0.18, wid * 0.6, len * 0.7, 0, len);
  g.bezierCurveTo(-wid * 0.6, len * 0.7, -wid * 0.75, len * 0.18, 0, 0); g.fill();
  g.strokeStyle = `hsla(${hue - 20},${sat}%,${lit * 1.65}%,.7)`; g.lineWidth = Math.max(0.8, wid * 0.05);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len * 0.92); g.stroke();
  g.restore();
}
function set(w, h, bleed, draw) {
  const [c, g] = canvas(w, h); draw(g);
  return cutout(c, bleed);
}
function wrap(g, S, x, y, fn) {
  for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
    if (x + dx < -90 || x + dx > S + 90 || y + dy < -90 || y + dy > S + 90) continue;
    g.save(); g.translate(x + dx, y + dy); fn(); g.restore();
  }
}
function tex(c, strength, srgb = true) {
  const map = new THREE.CanvasTexture(c);
  if (srgb) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  return { map, normal: normalFrom(c, strength, true) };
}

// decode the embedded photo textures (bark, rock, leaf litter, moss, soil, gravel)
export async function loadPhoto() {
  const load = async (src, srgb) => {
    const img = new Image(); img.src = src; await img.decode();
    const x = new THREE.Texture(img);
    if (srgb) x.colorSpace = THREE.SRGBColorSpace;
    x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; x.needsUpdate = true;
    return x;
  };
  const out = {};
  await Promise.all(Object.entries(PHOTO).map(async ([k, v]) => { out[k] = { map: await load(v.color, true), normal: await load(v.normal, false) }; }));
  return out;
}

// ---- ambientCG photo set loaded from assets/tex/ (Medium and above; Low keeps what it has to save battery) ----
export const PHOTO2 = { on: { value: 0 } };            // shader switch for the extra ground blends (leaf variety, real snow)
// key: [has a normal map, has a 1024 px version]
const AMB = {
  bark: [1, 1], barkPale: [1, 1], barkFir: [1, 1], barkBirch: [1, 0],
  rock: [1, 1], rock2: [1, 1], stonewall: [1, 0], metal: [1, 0], shingle: [1, 0], plank: [1, 0], snow: [0, 0]
};
let asphaltImg = null;
export const ambientAsphalt = () => asphaltImg;
export async function loadAmbient(quality, progress) {
  if (quality === 'low') return null;
  const big = quality === 'high' || quality === 'ultra', aniso = quality === 'ultra' ? 16 : 8;
  const get = (name) => new Promise((res) => {
    const img = new Image(); let done = false;
    const end = (v) => { if (!done) { done = true; res(v); } };
    img.onload = () => end(img); img.onerror = () => end(null); setTimeout(() => end(null), 20000);
    img.src = file('assets/tex/' + name + '.jpg');
  });
  const keys = Object.keys(AMB); let n = 0;
  const tick = () => { n++; if (progress) progress(n / (keys.length + 1)); };
  const out = {};
  await Promise.all([...keys.map(async (k) => {
    const [hasN, has1k] = AMB[k], size = big && has1k ? 1024 : 512;
    const [c, nm] = await Promise.all([get(`${k}-${size}-c`), hasN ? get(`${k}-${size}-n`) : null]);
    if (c && (!hasN || nm)) {
      const map = new THREE.Texture(c); map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = aniso; map.needsUpdate = true;
      let normal = null;
      if (nm) { normal = new THREE.Texture(nm); normal.wrapS = normal.wrapT = THREE.RepeatWrapping; normal.anisotropy = aniso; normal.needsUpdate = true; }
      out[k] = { map, normal };
    }
    tick();
  }), get('asphalt-256-c').then((i) => { asphaltImg = i; tick(); })]);
  return out;
}

// ---- the generated set (tools/foundry): leaf sprays, scanned plants, rocks and the forest floor. 512 px on phones, 1024 px on High and Ultra ----
const GEN = { spray: 'oak maple beech birch rhodo laurel pinklaurel azalea bush needle pine grass meadow drygrass', scan: 'sfern sevfern sweed snettle srock smoss swood', tile: 'floor floor2 tread mosst bed', plain: 'fernmoss' };          // plain: a tiling picture without a normal map
export async function loadGenerated(quality, progress) {
  const size = quality === 'high' || quality === 'ultra' ? 1024 : 512, aniso = quality === 'ultra' ? 16 : quality === 'high' ? 8 : 4, out = {};
  const get = async (name, n = 0) => { const img = new Image(); img.src = file('assets/gen/' + name + '.webp'); try { await img.decode(); return img; } catch (e) { if (n > 2) throw new Error('Could not load ' + name + '. Check your connection and reload.'); await new Promise((r) => setTimeout(r, 600 * (n + 1))); return get(name, n + 1); } };
  const jobs = []; let done = 0; const total = Object.values(GEN).join(' ').split(' ').length;
  for (const [kind, names] of Object.entries(GEN)) for (const k of names.split(' ')) jobs.push(Promise.all([get(`${k}-${size}-c`), kind === 'plain' ? null : get(`${k}-${size}-n`)]).then(([c, n]) => {
    const mk = (img, srgb) => { if (!img) return null; const t = new THREE.Texture(img), tile = kind === 'tile' || kind === 'plain'; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = tile ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = tile ? aniso : Math.min(4, aniso); t.flipY = kind !== 'scan'; t.needsUpdate = true; return t; };
    out[k] = { map: mk(c, true), nrm: mk(n, false) }; progress?.(++done / total);
  }));
  await Promise.all(jobs); return out;
}

export function makeTextures(photo, amb, gen) {
  const r = rng(7);
  const T = {};
  T.twig = set(512, 256, [92, 84, 72], (g) => {
    g.lineCap = 'round';
    const br = (x, y, a, len, w) => {
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      g.strokeStyle = `hsl(28,${8 + r() * 10}%,${14 + r() * 13}%)`; g.lineWidth = w;
      g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
      if (w > 1.6) for (let k = 0; k < 4; k++) { const t = 0.2 + r() * 0.75; br(x + (ex - x) * t, y + (ey - y) * t, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7), len * 0.34, w * 0.5); }
    };
    br(0, 128, 0, 490, 9);
  });

  // bark
  const bark = (base, dark, light, moss, birch) => {
    const [c, g] = canvas(256, 512);
    g.fillStyle = base; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 1500; i++) {
      const x = r() * 256, y = r() * 512, l = 8 + r() * 70;
      g.strokeStyle = r() < 0.55 ? dark : light; g.globalAlpha = 0.2 + r() * 0.55;
      g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(x, y);
      if (birch) g.lineTo(x + l * 0.6, y + (r() - 0.5) * 3); else g.quadraticCurveTo(x + (r() - 0.5) * 12, y + l / 2, x + (r() - 0.5) * 6, y + l);
      g.stroke();
    }
    for (let i = 0; i < 1100 * moss; i++) {
      g.globalAlpha = r() * 0.75;
      g.fillStyle = r() < 0.72 ? `hsl(${70 + r() * 45},${45 + r() * 20}%,${18 + r() * 26}%)` : `hsl(90,12%,${55 + r() * 20}%)`;
      g.beginPath(); g.arc(r() * 256 * (0.5 + r() * 0.5), r() * 512, 1 + r() * r() * 11, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    return tex(c, 6);
  };
  T.bark = bark('#54463a', '#1c130c', '#8d7a66', 0.6);
  T.barkPale = bark('#a09a8a', '#3d362c', '#d2ccbc', 0.35, true);
  T.barkFir = bark('#4d3b30', '#21140d', '#86705f', 0.9);
  T.barkBirch = bark('#dcd8cc', '#2c2823', '#f4f1e8', 0.08, true);

  {
    const S = 512, [c, g] = canvas(S, S);
    g.fillStyle = '#716d63'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 4500; i++) {
      const v = r(), s = 1 + r() * r() * 17;
      const col = v < 0.42 ? `rgba(25,23,18,${r() * 0.4})` : v < 0.78 ? `rgba(195,190,172,${r() * 0.34})` : `hsla(${68 + r() * 40},40%,${20 + r() * 25}%,${r() * 0.6})`;
      wrap(g, S, r() * S, r() * S, () => { g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, s, s * 0.6, r() * 7, 0, 7); g.fill(); });
    }
    for (let i = 0; i < 40; i++) {
      let x = r() * S, y = r() * S; g.strokeStyle = 'rgba(20,18,14,.55)'; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (r() - 0.3) * 30; y += (r() - 0.5) * 24; g.lineTo(x, y); } g.stroke();
    }
    T.rock = tex(c, 7);
  }
  { // hand-laid field stone with mortar joints (CCC work)
    const [c, g] = canvas(512, 512);
    g.fillStyle = '#6d675c'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512;) {
      const h = 46 + r() * 40;
      for (let x = -r() * 60; x < 512;) {
        const w = 55 + r() * 90, l = 34 + r() * 26;
        for (const ox of [0, 512]) {
          g.fillStyle = `hsl(${24 + r() * 30},${5 + r() * 14}%,${l}%)`;
          g.beginPath(); g.roundRect(x + ox + 3, y + 3, w - 6, h - 6, 10 + r() * 16); g.fill();
          for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.18)' : r() < 0.85 ? 'rgba(255,250,230,0.16)' : 'rgba(120,140,60,0.25)'; g.beginPath(); g.arc(x + ox + 6 + r() * (w - 12), y + 6 + r() * (h - 12), 1 + r() * 4, 0, 7); g.fill(); }
        }
        x += w;
      }
      y += h;
    }
    T.stonewall = tex(c, 4);
  }
  { // corrugated steel roofing, a little rusty
    const [c, g] = canvas(256, 256);
    for (let x = 0; x < 256; x++) { const l = 52 + Math.sin(x / 256 * Math.PI * 24) * 18; g.fillStyle = `hsl(200,6%,${l}%)`; g.fillRect(x, 0, 1, 256); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(120,70,30,${r() * 0.14})`; g.fillRect(r() * 256, r() * 256, 2 + r() * 6, 4 + r() * 26); }
    T.metal = tex(c, 2);
  }
  { // weathered wooden shingles
    const [c, g] = canvas(256, 256);
    g.fillStyle = '#3f372d'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -12 : 0; x < 256;) {
      const w = 18 + r() * 20;
      g.fillStyle = `hsl(${28 + r() * 16},${8 + r() * 14}%,${30 + r() * 22}%)`; g.fillRect(x + 1, y + 2, w - 2, 30);
      x += w;
    }
    T.shingle = tex(c, 4);
  }
  { // sawn planks for shelters
    const [c, g] = canvas(512, 512);
    g.fillStyle = '#7a5a3d'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1600; i++) {
      const y = r() * 512, x = r() * 512 - 100, l = 30 + r() * 220;
      g.strokeStyle = r() < 0.6 ? `rgba(40,24,12,${0.1 + r() * 0.4})` : `rgba(185,155,115,${0.1 + r() * 0.3})`;
      g.lineWidth = 0.6 + r() * 2.4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y + (r() - 0.5) * 6, x + l * 0.6, y + (r() - 0.5) * 6, x + l, y); g.stroke();
    }
    for (let y = 0; y < 512; y += 64) { g.fillStyle = 'rgba(12,7,3,.85)'; g.fillRect(0, y, 512, 4); }
    T.plank = tex(c, 4);
  }
  { // soft dot
    const [c, g] = canvas(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    T.dot = new THREE.CanvasTexture(c);
  }
  Object.assign(T, photo);
  // second leaf litter, snow and cliff rock: on Low they are stand-ins that look like what was already there
  T.rock2 = T.rock; T.amb = false;
  { const [c, g] = canvas(4, 4); g.fillStyle = '#f2f5fa'; g.fillRect(0, 0, 4, 4); T.snow = { map: new THREE.CanvasTexture(c) }; T.snow.map.wrapS = T.snow.map.wrapT = THREE.RepeatWrapping; }
  if (amb && Object.keys(amb).length) {
    for (const k of Object.keys(amb)) T[k] = amb[k];
    T.amb = true; PHOTO2.on.value = 1;
  }
  T.g = gen;
  return T;
}
