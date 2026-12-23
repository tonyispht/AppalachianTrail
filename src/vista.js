// The big views. Two pictures of the land from the air, each with a relief map worked out from the real heights, are laid over the distant ground:
// 'far' = 3 x 3 files round the hiker (about 70 km across), 'hz' = 5 x 5 degrees for the mountains on the horizon.
// The relief map also says how wooded each spot is (blue) and how much of that is spruce and fir (alpha).
// New files are drawn into a spare copy, one a frame, and swapped in when the set is whole, so nothing blinks or stutters.
import * as THREE from 'three';
import * as D from './data.js';
import * as LAND from './land.js';
import { VISTA } from './materials.js';

class Sheet {
  constructor(name, uni, n, px, cells, dx, dy) {
    Object.assign(this, { n, px, cells, dx, dy, uni, x: 1e9, y: 1e9, jobs: [], fid: -1, seen: new Map() });
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = n * px; this.g = this.canvas.getContext('2d'); this.data = new Uint8Array((n * cells) ** 2 * 4).fill(128);
    this.pic = new THREE.CanvasTexture(this.canvas); this.pic.colorSpace = THREE.SRGBColorSpace; this.pic.anisotropy = 8; this.rel = new THREE.DataTexture(this.data, n * cells, n * cells, THREE.RGBAFormat); this.rel.magFilter = THREE.LinearFilter; this.rel.minFilter = THREE.LinearMipmapLinearFilter; this.rel.generateMipmaps = true; this.rel.anisotropy = 8;
    VISTA['t' + name].value = this.pic; VISTA['n' + name].value = this.rel;
  }
  // which file sits in the middle; get(x, y) hands over a loaded file or undefined
  look(cx, cy, get) {
    const h = this.n >> 1, x0 = cx - h, y0 = cy - h, moved = x0 !== this.wx || y0 !== this.wy;
    if (moved) { this.wx = x0; this.wy = y0; this.jobs = []; this.fresh = true; this.seen.clear(); }
    for (let j = 0; j < this.n; j++) for (let i = 0; i < this.n; i++) { const id = i + ',' + j, F = get(x0 + i, y0 + j), st = F && (F.ok || F.h) ? 1 : 0; if (this.seen.get(id) !== st) { this.seen.set(id, st); if (st || this.fresh) this.jobs.push([i, j, F]); } }
    this.fresh = false;
  }
  tick(all) {
    if (!this.jobs.length) return false; const { n, px, cells } = this, W = n * cells;
    if (!this.back) { this.back = new Uint8Array(this.data); this.bc = document.createElement('canvas'); this.bc.width = this.bc.height = n * px; this.bg = this.bc.getContext('2d'); if (this.x === this.wx && this.y === this.wy) this.bg.drawImage(this.canvas, 0, 0); else { this.bg.fillStyle = '#4a5a38'; this.bg.fillRect(0, 0, n * px, n * px); } }
    do {
      const [i, j, F] = this.jobs.shift(); if (F?.pic) this.bg.drawImage(F.pic, i * px, (n - 1 - j) * px, px, px); this.relief(F, i, j, W);
    } while (all && this.jobs.length);
    if (this.jobs.length) return true;
    this.data.set(this.back); this.g.drawImage(this.bc, 0, 0); this.back = this.bc = this.bg = null; this.x = this.wx; this.y = this.wy; this.pic.needsUpdate = true; this.rel.needsUpdate = true; this.fid = -1; return true;
  }
  relief(F, i, j, W) {
    const { cells: C, back: o } = this, lon0 = (this.wx + i) * this.dx, lat0 = (this.wy + j) * this.dy, sx = this.dx / C, sy = this.dy / C, kx = 111320 * Math.cos((lat0 + this.dy / 2) * Math.PI / 180) * sx * 2, ky = 110950 * sy * 2, H = this.H, gx0 = Math.round(lon0 / sx), gy0 = Math.round(lat0 / sy);
    const row = new Float32Array((C + 2) * (C + 2)); for (let b = 0; b < C + 2; b++) for (let a = 0; a < C + 2; a++) row[b * (C + 2) + a] = F ? H(gx0 + a - 1, gy0 + b - 1) : NaN;
    for (let b = 0; b < C; b++) for (let a = 0; a < C; a++) {
      const q = (b + 1) * (C + 2) + a + 1; let nx = (row[q - 1] - row[q + 1]) / kx, nz = (row[q + C + 2] - row[q - C - 2]) / ky; if (!(nx === nx)) nx = 0; if (!(nz === nz)) nz = 0; const l = 1 / Math.sqrt(nx * nx + nz * nz + 1), k = ((j * C + b) * W + i * C + a) * 4;
      o[k] = nx * l * 127.5 + 127.5; o[k + 1] = nz * l * 127.5 + 127.5; o[k + 2] = F ? this.wood(gx0 + a, gy0 + b) : 0; o[k + 3] = F ? this.ever(gx0 + a, gy0 + b) : 0;
    }
  }
  place() {       // where the sheet lies in the hiker's own metres
    if (this.fid === D.frame.id) return; this.fid = D.frame.id; const f = D.frame, w = this.n * this.dx, h = this.n * this.dy, e = 0.5 / (this.n * this.cells); this.uni.value.set(1 / (f.kx * w), (f.lon0 - this.x * this.dx) / w + e, -1 / (f.kz * h), (f.lat0 - this.y * this.dy) / h + e);
  }
}
export function makeVista() {
  const far = new Sheet('Far', VISTA.uFar, 3, 400, 200, LAND.FARX, LAND.FARY), hz = new Sheet('Hz', VISTA.uHz, 5, 200, 200, 1, 1);
  const E = 1e-7; far.H = (i, j) => LAND.farH(j * LAND.GLA + E, i * LAND.GLO + E); far.wood = (i, j) => (LAND.farCover(j * LAND.GLA + E, i * LAND.GLO + E) === 10 ? 255 : 0); far.ever = (i, j) => LAND.farEver(j * LAND.GLA + E, i * LAND.GLO + E) * 255;
  hz.H = (i, j) => LAND.hzH(j / 200 + E, i / 200 + E); hz.wood = (i, j) => LAND.hzWood(j / 200 + E, i / 200 + E); hz.ever = () => 60;
  return {
    far, hz,
    update(lat, lon, all = false) {
      far.look(Math.floor(lon / LAND.FARX), Math.floor(lat / LAND.FARY), LAND.farFile); hz.look(Math.floor(lon), Math.floor(lat), LAND.hzFile);
      const busy = far.tick(all) || hz.tick(all); far.place(); hz.place(); return busy;
    }
  };
}
