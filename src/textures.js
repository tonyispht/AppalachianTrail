// Every texture is painted on a canvas at start-up: no image files.
import * as THREE from 'three';
import { rng } from './util.js';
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
  bark: [1, 1], barkPale: [1, 1], barkFir: [1, 1], barkBirch: [1, 0], lit2: [0, 1], soil: [1, 1], moss: [1, 1],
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
    img.src = 'assets/tex/' + name + '.jpg';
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

// Fallen leaves, one by one, each with its own shadow: photo noise alone reads as smooth clay.
function forestFloor(r) {
  const S = 1024, [c, g] = canvas(S, S);
  g.fillStyle = '#2e2217'; g.fillRect(0, 0, S, S);
  const dead = (len, wid, h, s, l) => {
    g.fillStyle = `hsl(${h},${s}%,${l}%)`; g.beginPath(); g.moveTo(-len / 2, 0);
    g.bezierCurveTo(-len * 0.2, -wid * (0.5 + r() * 0.3), len * 0.2, -wid * (0.4 + r() * 0.3), len / 2, 0);
    g.bezierCurveTo(len * 0.2, wid * (0.4 + r() * 0.3), -len * 0.2, wid * (0.5 + r() * 0.3), -len / 2, 0); g.fill();
  };
  const layer = (n, dim) => {
    for (let i = 0; i < n; i++) {
      const x = r() * S, y = r() * S, a = r() * 7, len = 34 + r() * 46, wid = len * (0.28 + r() * 0.24);
      const t = r(), h = t < 0.7 ? 22 + r() * 16 : t < 0.9 ? 36 + r() * 8 : 14 + r() * 8, s = 24 + r() * 30, l = (20 + r() * r() * 36) * dim;
      wrap(g, S, x, y, () => {
        g.rotate(a);
        g.save(); g.translate(4, 5); dead(len, wid, 25, 30, 5); g.restore();
        dead(len, wid, h, s, l);
        g.strokeStyle = `hsla(${h + 6},${s}%,${l * 1.5}%,.75)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-len / 2 - 5, 0); g.quadraticCurveTo(0, (r() - 0.5) * 6, len * 0.42, 0); g.stroke();
        g.lineWidth = 0.9;
        for (let k = -0.25; k < 0.3; k += 0.17) for (const q of [-1, 1]) { g.beginPath(); g.moveTo(len * k, 0); g.lineTo(len * (k + 0.13), q * wid * 0.32); g.stroke(); }
      });
    }
  };
  layer(1300, 0.6); layer(900, 0.85); layer(520, 1.05);
  for (let i = 0; i < 190; i++) {                       // twigs on top
    const x = r() * S, y = r() * S, a = r() * 7, len = 30 + r() * 110, w = 1.5 + r() * 3.5, bend = (r() - 0.5) * 30;
    wrap(g, S, x, y, () => {
      g.rotate(a); g.lineCap = 'round';
      for (const [dx, col, lw] of [[5, 'rgba(8,5,3,.7)', w + 1], [0, `hsl(${22 + r() * 14},${18 + r() * 18}%,${16 + r() * 26}%)`, w]]) {
        g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(-len / 2, dx); g.quadraticCurveTo(0, bend + dx, len / 2, dx); g.stroke();
      }
    });
  }
  return tex(c, 5);
}
function treadFloor(r) {
  const S = 1024, [c, g] = canvas(S, S);
  g.fillStyle = '#5a4636'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 700; i++) {                       // broad damp and dry patches
    const x = r() * S, y = r() * S, R = 14 + r() * 80, col = r() < 0.5 ? `rgba(38,27,19,${0.06 + r() * 0.16})` : `rgba(148,124,96,${0.05 + r() * 0.13})`;
    wrap(g, S, x, y, () => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(90,70,54,0)'); g.fillStyle = gr; g.fillRect(-R, -R, R * 2, R * 2); });
  }
  for (let i = 0; i < 26000; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(24,16,10,${0.25 + r() * 0.5})` : `rgba(176,156,130,${0.2 + r() * 0.45})`; const d = 1 + r() * r() * 4; g.fillRect(r() * S, r() * S, d, d); }
  for (let i = 0; i < 230; i++) {                       // angular stones pressed into the soil
    const x = r() * S, y = r() * S, a = r() * 7, R = 4 + r() * r() * r() * 30, l = 22 + r() * 18, h = 24 + r() * 16, s = 8 + r() * 12;
    const pts = Array.from({ length: 7 }, (_, k) => { const t = k / 7 * 6.283, d = R * (0.6 + r() * 0.55); return [Math.cos(t) * d, Math.sin(t) * d * 0.72]; });
    const poly = (dx, dy, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([px, py], k) => g[k ? 'lineTo' : 'moveTo'](px + dx, py + dy)); g.fill(); };
    wrap(g, S, x, y, () => { g.rotate(a); poly(2.5, 3.5, 'rgba(16,10,6,.55)'); poly(0, 0, `hsl(${h},${s}%,${l}%)`); g.scale(0.55, 0.5); poly(-R * 0.3, -R * 0.3, `hsl(${h},${s}%,${l * 1.2}%)`); });
  }
  for (let i = 0; i < 70; i++) {                        // the odd root hair and crumb of leaf
    const x = r() * S, y = r() * S, a = r() * 7, len = 14 + r() * 40;
    wrap(g, S, x, y, () => { g.rotate(a); g.strokeStyle = `hsl(${24 + r() * 12},${28}%,${18 + r() * 18}%)`; g.lineWidth = 1.5 + r() * 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len / 2, (r() - 0.5) * 18, len, 0); g.stroke(); });
  }
  return tex(c, 4);
}

export function makeTextures(photo, amb) {
  const r = rng(7);
  const T = {};
  const lobed = (g, x, y, a, len, wid, hue, sat, lit, lobes) => {
    g.save(); g.translate(x, y); g.rotate(a);
    const n = 11, side = (q) => {
      const pts = [];
      for (let i = 1; i < n; i++) {
        const t = i / n, w = wid * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.8) * (lobes ? (i % 2 ? 1.18 : 0.68) : (i % 2 ? 1.04 : 0.93));
        pts.push([q * w, len * t]);
      }
      return pts;
    };
    const gr = g.createLinearGradient(-wid / 2, 0, wid / 2, len * 0.4);
    gr.addColorStop(0, `hsl(${hue + 5},${sat}%,${lit * 0.72}%)`); gr.addColorStop(0.5, `hsl(${hue},${sat}%,${lit}%)`); gr.addColorStop(1, `hsl(${hue - 9},${sat}%,${lit * 1.22}%)`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0);
    for (const p of side(1)) g.lineTo(p[0], p[1]);
    g.lineTo(0, len);
    for (const p of side(-1).reverse()) g.lineTo(p[0], p[1]);
    g.fill();
    g.strokeStyle = `hsla(${hue - 14},${sat}%,${lit * 1.55}%,.65)`; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(0, -5); g.lineTo(0, len * 0.9);
    for (let t = 0.2; t < 0.75; t += 0.16) for (const q of [-1, 1]) { g.moveTo(0, len * t); g.lineTo(q * wid * 0.3, len * (t + 0.14)); }
    g.stroke(); g.restore();
  };
  const cluster = (hue, sat, lit, twigs, len, wid, lobes) => set(512, 512, [46, 76, 30], (g) => {
    for (let i = 0; i < twigs; i++) {
      const a = i * 2.399 + r() * 0.5, reach = (i < twigs * 0.6 ? 90 : 60) + r() * 105, k = i / twigs, bend = (r() - 0.5) * 70;
      const at = (t) => [256 + Math.cos(a) * reach * t - Math.sin(a) * bend * t * t, 256 + Math.sin(a) * reach * t + Math.cos(a) * bend * t * t];
      g.strokeStyle = '#3d2e1c'; g.lineWidth = 3; g.beginPath(); g.moveTo(256, 256);
      for (let t = 0.2; t <= 1; t += 0.2) g.lineTo(...at(t));
      g.stroke();
      const n = 7 + (r() * 5 | 0);
      for (let j = 0; j < n; j++) {
        const t = 0.24 + 0.76 * j / (n - 1), [x, y] = at(t), dir = a + (j % 2 ? 1 : -1) * (0.7 + r() * 0.5) * (j === n - 1 ? 0.1 : 1);
        lobed(g, x, y, dir - 1.57, len * (0.65 + r() * 0.6), wid * (0.7 + r() * 0.55), hue + (r() - 0.5) * 26, sat + (r() - 0.5) * 12, lit * (0.5 + k * 0.65) + r() * 8, lobes);
      }
    }
  });
  T.oak = cluster(88, 38, 30, 34, 50, 30, true);
  T.beech = cluster(80, 42, 35, 40, 41, 21, false);
  // rhododendron / laurel: whorls of long glossy leaves
  const whorl = (hue, lit, flower) => set(512, 512, flower ? [190, 190, 175] : [40, 74, 26], (g) => {
    for (let k = 0; k < 34; k++) {
      const x = 80 + r() * 352, y = 80 + r() * 352, n = 4 + (r() * 4 | 0), rot = r() * 7, fan = 2.4 + r() * 3.4;
      g.strokeStyle = '#4a3a24'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(rot) * 34, y - Math.cos(rot) * 34); g.stroke();
      for (let i = 0; i < n; i++) leaf(g, x + (r() - 0.5) * 14, y + (r() - 0.5) * 14, rot + (i / n - 0.5) * fan + (r() - 0.5) * 0.7, 36 + r() * 30, 17 + r() * 9, hue - 12 + r() * 30, 34 + r() * 16, lit - 3 + k * 0.4 + r() * 9);
      if (flower && r() < 0.36) for (let i = 0; i < 26; i++) {
        const fx = x + (r() - 0.5) * 62, fy = y + (r() - 0.5) * 50, s = 6 + r() * 6;
        for (let p = 0; p < 5; p++) {
          g.fillStyle = `hsl(${flower[0] + r() * flower[3]},${flower[1]}%,${flower[2] + r() * 10}%)`;
          g.beginPath(); g.ellipse(fx + Math.cos(p * 1.256) * s * 0.6, fy + Math.sin(p * 1.256) * s * 0.6, s * 0.62, s * 0.44, p * 1.256, 0, 7); g.fill();
        }
        g.fillStyle = flower[0] > 300 ? '#a5485f' : '#8c3a10'; g.beginPath(); g.arc(fx, fy, s * 0.2, 0, 7); g.fill();
      }
    }
  });
  T.rhodo = whorl(96, 21);
  T.laurel = whorl(94, 24, [335, 55, 85, 20]);
  T.azalea = whorl(98, 25, [16, 96, 50, 20]);
  // spruce / fir spray
  T.needle = set(512, 512, [36, 66, 40], (g) => {
    g.lineCap = 'round';
    const spray = (x, y, a, len, w) => {
      g.strokeStyle = '#3b2d1e'; g.lineWidth = w;
      const dx = Math.cos(a), dy = Math.sin(a);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * len, y + dy * len); g.stroke();
      for (let t = 0; t < len; t += 4) for (const s of [-1, 1]) {
        const na = a + s * (0.75 + r() * 0.5), l = (14 + r() * 13) * (1 - t / len * 0.5);
        g.strokeStyle = `hsl(${115 + r() * 40},${28 + r() * 22}%,${13 + r() * 18 + t / len * 8}%)`; g.lineWidth = 2.6;
        g.beginPath(); g.moveTo(x + dx * t, y + dy * t); g.lineTo(x + dx * t + Math.cos(na) * l, y + dy * t + Math.sin(na) * l); g.stroke();
      }
    };
    spray(256, 500, -1.57, 470, 7);
    for (let i = 0; i < 15; i++) for (const s of [-1, 1]) {
      const y = 480 - i * 28 - (s > 0 ? 12 : 0);
      spray(256, y, -1.57 + s * (0.95 - i * 0.02), (220 - i * 10) * (0.85 + r() * 0.3), 3.5);
    }
  });
  T.fern = set(256, 768, [62, 112, 34], (g) => {
    for (let i = 0; i < 28; i++) {
      const t = i / 28, y = 30 + t * 690, len = 118 * (1 - t * 0.83);
      for (const s of [-1, 1]) {
        g.save(); g.translate(128, y); g.rotate(-s * (1.35 - t * 0.4));
        leaf(g, 0, 0, 0, len, len * 0.26, 88 + r() * 12, 60, 31 + r() * 10);
        for (let k = 0.15; k < 0.8; k += 0.14) for (const q of [-1, 1]) leaf(g, 0, len * k, q * -1.1, len * 0.22 * (1 - k * 0.5), len * 0.08, 90, 60, 30 + r() * 10);
        g.restore();
      }
    }
    g.strokeStyle = '#5c7a22'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 748); g.stroke();
  });
  T.grass = set(256, 256, [96, 130, 40], (g) => {
    for (let i = 0; i < 150; i++) {
      const x = 128 + (r() - 0.5) * 150, tx = x + (r() - 0.5) * 130, h = 90 + r() * 160, v = r();
      g.fillStyle = v < 0.1 ? `hsl(45,45%,${40 + r() * 20}%)` : `hsl(${72 + r() * 34},${36 + r() * 20}%,${18 + r() * 22}%)`;
      g.beginPath(); g.moveTo(x - 1.8, 256); g.quadraticCurveTo(x, 256 - h * 0.7, tx, 256 - h); g.quadraticCurveTo(x + 2.4, 256 - h * 0.6, x + 1.8, 256); g.fill();
    }
  });
  T.pinklaurel = whorl(96, 24, [328, 72, 70, 16]);
  T.drygrass = set(256, 256, [176, 140, 76], (g) => {
    for (let i = 0; i < 55; i++) {
      const x = 128 + (r() - 0.5) * 170, tx = x + (r() - 0.5) * 130, h = 70 + r() * 180;
      g.fillStyle = `hsl(${32 + r() * 20},${28 + r() * 22}%,${34 + r() * 36}%)`;
      g.beginPath(); g.moveTo(x - 1.1, 256); g.quadraticCurveTo(x, 256 - h * 0.7, tx, 256 - h); g.quadraticCurveTo(x + 1.4, 256 - h * 0.6, x + 1.1, 256); g.fill();
      if (r() < 0.14) { g.fillStyle = '#5a3a1e'; g.beginPath(); g.arc(tx, 256 - h, 2.6, 0, 7); g.fill(); }
    }
  });
  T.meadow = set(256, 256, [96, 140, 44], (g) => {
    for (let i = 0; i < 55; i++) {
      const x = 128 + (r() - 0.5) * 170, tx = x + (r() - 0.5) * 130, h = 70 + r() * 180;
      g.fillStyle = `hsl(${70 + r() * 36},${42 + r() * 28}%,${26 + r() * 34}%)`;
      g.beginPath(); g.moveTo(x - 1.1, 256); g.quadraticCurveTo(x, 256 - h * 0.7, tx, 256 - h); g.quadraticCurveTo(x + 1.4, 256 - h * 0.6, x + 1.1, 256); g.fill();
      if (r() < 0.14) { g.fillStyle = '#b8a05a'; g.beginPath(); g.arc(tx, 256 - h, 2.6, 0, 7); g.fill(); }
    }
  });
  T.herb = set(256, 256, [66, 116, 34], (g) => {
    for (let i = 0; i < 15; i++) {
      const x = 50 + r() * 156, y = 50 + r() * 130;
      g.strokeStyle = '#4d6b24'; g.lineWidth = 2; g.beginPath(); g.moveTo(128, 256); g.quadraticCurveTo(x, 200, x, y); g.stroke();
      for (let k = 0; k < 4; k++) leaf(g, x, y, r() * 7, 24 + r() * 22, 14 + r() * 8, 90 + r() * 22, 56, 27 + r() * 17);
    }
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(245,244,232,.95)'; const x = 40 + r() * 176, y = 36 + r() * 90; for (let p = 0; p < 6; p++) { g.beginPath(); g.arc(x + Math.cos(p) * 4, y + Math.sin(p) * 4, 2.4, 0, 7); g.fill(); } }
  });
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

  // far-away tree silhouettes: broadleaf on the left half, conifer on the right
  T.impostor = set(512, 256, [44, 72, 34], (g) => {
    for (let i = 0; i < 900; i++) {
      const a = r() * 7, d = Math.sqrt(r()), x = 128 + Math.cos(a) * d * 108, y = 105 + Math.sin(a) * d * 96;
      g.fillStyle = `hsl(${82 + r() * 34},${36 + r() * 20}%,${11 + (1 - y / 220) * 22 + r() * 9}%)`;
      g.beginPath(); g.arc(x, y, 6 + r() * 9, 0, 7); g.fill();
    }
    g.fillStyle = '#3a2f22'; g.fillRect(122, 170, 12, 86);
    for (let y = 8; y < 236; y += 5) {
      const w = 8 + (y / 236) * 82;
      for (let i = 0; i < 9; i++) {
        g.fillStyle = `hsl(${125 + r() * 36},${24 + r() * 18}%,${9 + r() * 17}%)`;
        g.beginPath(); g.ellipse(384 + (r() - 0.5) * w * 1.7, y + r() * 9, 8 + r() * 9, 3 + r() * 3, (r() - 0.5) * 0.6, 0, 7); g.fill();
      }
    }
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

  // forest floor: litter, needles, moss
  {
    const S = 512, [c, g] = canvas(S, S);
    g.fillStyle = '#2b2114'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) {
      const moss = r() < 0.2, a = r() * 7, len = 7 + r() * 18;
      const col = moss ? `hsl(${74 + r() * 30},48%,${14 + r() * 18}%)` : `hsl(${18 + r() * 26},${30 + r() * 30}%,${13 + r() * 22}%)`;
      wrap(g, S, r() * S, r() * S, () => {
        g.rotate(a); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, len / 2, len / 4, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke();
      });
    }
    T.litter = tex(c, 5);
  }
  {
    const S = 512, [c, g] = canvas(S, S);
    g.fillStyle = '#41591a'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 5200; i++) {
      const col = `hsl(${70 + r() * 32},${48 + r() * 30}%,${14 + r() * 32}%)`, s = 1.5 + r() * r() * 7;
      wrap(g, S, r() * S, r() * S, () => { g.fillStyle = col; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill(); });
    }
    T.moss = tex(c, 4);
  }
  { // trail: packed dirt, grit and small stones
    const S = 512, [c, g] = canvas(S, S);
    g.fillStyle = '#6b4a30'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 4200; i++) {
      const v = r(), s = 1 + r() * r() * 5;
      const col = v < 0.45 ? `rgba(35,20,10,${0.2 + r() * 0.5})` : v < 0.75 ? `rgba(170,128,88,${0.2 + r() * 0.4})` : `hsl(${20 + r() * 20},${20 + r() * 25}%,${22 + r() * 24}%)`;
      wrap(g, S, r() * S, r() * S, () => { g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, s, s * (0.5 + r() * 0.5), r() * 7, 0, 7); g.fill(); });
    }
    for (let i = 0; i < 70; i++) {
      const s = 5 + r() * r() * 24, a = r() * 7, l = 34 + r() * 24;
      wrap(g, S, r() * S, r() * S, () => {
        g.fillStyle = 'rgba(20,10,4,.55)'; g.beginPath(); g.ellipse(3, 4, s, s * 0.7, a, 0, 7); g.fill();
        g.fillStyle = `hsl(30,${8 + r() * 10}%,${l}%)`; g.beginPath(); g.ellipse(0, 0, s, s * 0.7, a, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,245,225,.16)'; g.beginPath(); g.ellipse(-s * 0.25, -s * 0.25, s * 0.5, s * 0.3, a, 0, 7); g.fill();
      });
    }
    T.dirt = tex(c, 6);
  }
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
  T.litter = forestFloor(r); T.dirt = treadFloor(r);
  // second leaf litter, snow and cliff rock: on Low they are stand-ins that look like what was already there
  T.lit2 = T.litter; T.rock2 = T.rock; T.amb = false;
  { const [c, g] = canvas(4, 4); g.fillStyle = '#f2f5fa'; g.fillRect(0, 0, 4, 4); T.snow = { map: new THREE.CanvasTexture(c) }; T.snow.map.wrapS = T.snow.map.wrapT = THREE.RepeatWrapping; }
  if (amb && Object.keys(amb).length) {
    for (const k of Object.keys(amb)) T[k] = amb[k];
    T.amb = true; PHOTO2.on.value = 1;
  }
  return T;
}
