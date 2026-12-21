// Foundry, part 3: turns Poly Haven photoscans (CC0) into small game meshes with two levels of detail each.
// usage: node scans.mjs <scans dir> <out dir>      -> scans.bin (int16 positions, int8 normals, uint16 uvs, uint16 indices) + scans.json; scans_tex.py packs the matching textures
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
await MS.ready;
const [,, SRC, OUT] = process.argv;
// name: [model, mesh name ends with, [triangles per level], atlas tile rule, options]
const LIST = {
  fern0: ['fern_02', '_b', [1200, 420, 130]], fern1: ['fern_02', '_c', [1100, 400, 120]], fern2: ['fern_02', '_a', [560, 220, 80]],
  weed0: ['weed_plant_02', '02_a_LOD0', [420, 130]], weed1: ['weed_plant_02', '02_b_LOD0', [360, 110]], weed2: ['weed_plant_02', '02_d_LOD0', [260, 80]],
  nettle0: ['nettle_plant', 'tall_a_LOD0', [900, 260]], nettle1: ['nettle_plant', 'medium_a_LOD0', [760, 220]],
  rock0: ['rock_moss_set_02', 'rock07', [700, 200, 50], 1], rock1: ['rock_moss_set_02', 'rock11', [700, 200, 50], 1], rock2: ['rock_moss_set_02', 'rock12', [500, 150, 40], 1], rock3: ['rock_moss_set_02', 'rock13', [600, 160, 40], 1],
  moss0: ['rock_moss_set_01', 'rock04', [900, 240, 60], 1], moss1: ['rock_moss_set_01', 'rock02', [900, 240, 60], 1], moss2: ['rock_moss_set_01', 'rock03', [700, 200, 50], 1], moss3: ['rock_moss_set_01', 'rock05', [900, 240, 60], 1],
  log0: ['dead_tree_trunk_02', 'trunk_02', [1500, 380, 90]], log1: ['dead_tree_trunk', 'tree_trunk', [900, 240, 60]], stump: ['tree_stump_01', 'stump_01', [1200, 300, 80]],
  stick0: ['dry_branches_medium_01', '01_a', [260, 70]], stick1: ['dry_branches_medium_01', '01_b', [200, 50]], stick2: ['dry_branches_medium_01', '01_c', [160, 40]]
};
const chunks = [], index = {}; let off = 0;
const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4; chunks.push(b, Buffer.alloc(pad)); const o = off; off += b.length + pad; return o; };
for (const [name, [model, ends, levels, tile]] of Object.entries(LIST)) {
  const g = JSON.parse(readFileSync(`${SRC}/m/${model}/${model}.gltf`)), bin = readFileSync(`${SRC}/m/${model}/${g.buffers[0].uri}`);
  const node = g.nodes.find((n) => 'mesh' in n && n.name.endsWith(ends)), pr = g.meshes[node.mesh].primitives[0];
  const read = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], o = (v.byteOffset || 0) + (a.byteOffset || 0); return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); };
  const P = read(pr.attributes.POSITION), N = read(pr.attributes.NORMAL), U = read(pr.attributes.TEXCOORD_0), I = new Uint32Array(read(pr.indices));
  const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
  // plants keep their root at the origin; rocks and wood are centred
  const plant = /fern|weed|nettle/.test(name), c = plant ? [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2] : lo.map((v, k) => (v + hi[k]) / 2);
  if (plant && /fern/.test(name)) { let x = 0, z = 0, n = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < lo[1] + 0.05) { x += P[i]; z += P[i + 2]; n++; } c[0] = x / n; c[2] = z / n; }
  let R = 0; for (let i = 0; i < P.length; i++) R = Math.max(R, Math.abs(P[i] - c[i % 3]));
  let u0 = 0, v0 = 0; if (tile) { const m = [9, 9]; for (let i = 0; i < U.length; i++) m[i % 2] = Math.min(m[i % 2], U[i]); u0 = Math.floor(m[0] * 3 + 0.02); v0 = Math.floor(m[1] * 3 + 0.02); }
  const out = { size: R, dims: hi.map((v, k) => +(v - lo[k]).toFixed(3)), tile: tile ? [u0, v0] : null, lods: [] };
  // UV islands make seams: weld by position for the shape, let the attribute error look after the texture
  for (const tris of levels) {
    let [ix, err] = MS.simplifyWithAttributes(I, P, 3, U, 2, plant ? [0.6, 0.6] : [0.25, 0.25], null, tris * 3, plant ? 0.3 : 0.6, []);
    if (ix.length > tris * 4.2) [ix, err] = MS.simplifySloppy ? MS.simplifySloppy(I, P, 3, null, tris * 3, 1) : [ix, err];
    const map = new Map(), vs = []; const ii = new Uint16Array(ix.length); ix.forEach((v, k) => { if (!map.has(v)) { map.set(v, vs.length); vs.push(v); } ii[k] = map.get(v); });
    const p = new Int16Array(vs.length * 4), n = new Int8Array(vs.length * 4), u = new Uint16Array(vs.length * 2);
    vs.forEach((v, k) => { for (let a = 0; a < 3; a++) { p[k * 4 + a] = Math.round((P[v * 3 + a] - c[a]) / R * 32767); n[k * 4 + a] = Math.round(N[v * 3 + a] * 127); } u[k * 2] = Math.max(0, Math.min(1, tile ? U[v * 2] * 3 - u0 : U[v * 2])) * 65535; u[k * 2 + 1] = Math.max(0, Math.min(1, tile ? U[v * 2 + 1] * 3 - v0 : U[v * 2 + 1])) * 65535; });
    out.lods.push({ v: vs.length, i: ii.length, p: put(p), n: put(n), u: put(u), x: put(ii) });
  }
  index[name] = out; console.log(name, 'size', R.toFixed(2), 'tile', out.tile, out.lods.map((l) => l.i / 3).join('/'));
}
writeFileSync(`${OUT}/scans.bin`, Buffer.concat(chunks)); writeFileSync(`${OUT}/scans.json`, JSON.stringify(index)); console.log((off / 1024).toFixed(0), 'KB');
