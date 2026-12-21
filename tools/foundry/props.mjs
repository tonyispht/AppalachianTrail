// Foundry: Poly Haven props (CC0) cut down to two levels each, sharing one atlas. usage: node props.mjs <dir with m/> <assets/gen dir> <data dir>
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
await MS.ready;
const [,, SRC, OUT, DATA] = process.argv;
// name: [model, mesh name filter, triangles per level]
const LIST = {
  picnic: ['wooden_picnic_table', /./, [1500, 420]], rocker: ['Rockingchair_01', /./, [1900, 500]], firepit: ['stone_fire_pit', /./, [1500, 380]], lantern: ['Lantern_01', /^Lantern_01$/, [1300, 260]], broom: ['wooden_broom', /./, [420, 120]],
  tyre: ['old_tyre', /./, [700, 220]], barrel: ['Barrel_01', /./, [700, 220]], trash: ['metal_trash_can', /^metal_trash_can(_handle_left|_handle_right|_lid)?$/, [1300, 300]], propane: ['propane_tank', /./, [900, 220]], planter: ['planter_box_01', /./, [1000, 260]],
  bench: ['painted_wooden_bench', /./, [630, 220]], crate: ['wooden_crate_02', /./, [900, 240]], chair: ['plastic_monobloc_chair_01', /./, [1200, 340]], utility: ['utility_box_01', /./, [800, 180]], axe: ['wooden_axe', /./, [420, 120]],
  cask: ['wine_barrel_01', /./, [1300, 320]], carton: ['cardboard_box_01', /./, [600, 140]], bucket: ['wooden_bucket_01', /./, [900, 240]], milkcrate: ['plastic_crate_02', /./, [1300, 300]], pot: ['brass_pot_01', /./, [600, 180]],
  handtruck: ['hand_truck', /./, [1200, 300]], boots: ['rubber_boots', /^rubber_boots_[lr]$/, [1300, 320]], hydrant: ['fire_hydrant', /^fire_hydrant(_cap_0\d|_chain)?$/, [1400, 320]]
};
const GRID = 5, tex = [], index = {}, chunks = []; let off = 0;
const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4; chunks.push(b, Buffer.alloc(pad)); const o = off; off += b.length + pad; return o; };
const TR = (n) => { const t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1]; return (v, dir) => { let [x, y, z] = v.map((c, k) => (dir ? c : c * s[k])); const [a, b, c, w] = q, ix = w * x + b * z - c * y, iy = w * y + c * x - a * z, iz = w * z + a * y - b * x, iw = -a * x - b * y - c * z; const r = [ix * w - iw * a - iy * c + iz * b, iy * w - iw * b - iz * a + ix * c, iz * w - iw * c - ix * b + iy * a]; return dir ? r : r.map((c2, k) => c2 + t[k]); }; };
for (const [name, [model, want, levels]] of Object.entries(LIST)) {
  const g = JSON.parse(readFileSync(`${SRC}/m/${model}/${model}.gltf`)), bin = readFileSync(`${SRC}/m/${model}/${g.buffers[0].uri}`);
  const read = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], o = (v.byteOffset || 0) + (a.byteOffset || 0); return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); };
  const P = [], N = [], U = [], I = [], slots = {}, up = {}; g.nodes.forEach((n, i) => (n.children || []).forEach((c) => (up[c] = i)));
  g.nodes.forEach((node, ni) => { if (!('mesh' in node) || !want.test(node.name)) return;
    const chain = []; for (let k = ni; k != null; k = up[k]) chain.push(TR(g.nodes[k]));
    for (const pr of g.meshes[node.mesh].primitives) {
      const m = g.materials[pr.material], pb = m.pbrMetallicRoughness || {}; if (/glass/i.test(m.name) || !pb.baseColorTexture) continue; const uri = (t) => (t ? g.images[g.textures[t.index].source].uri : null);
      if (!(pr.material in slots)) { slots[pr.material] = tex.length; tex.push([model, uri(pb.baseColorTexture), uri(m.normalTexture)]); }
      const sl = slots[pr.material], sx = sl % GRID, sy = Math.floor(sl / GRID), base = P.length / 3, p = read(pr.attributes.POSITION), n = read(pr.attributes.NORMAL), u = read(pr.attributes.TEXCOORD_0);
      let ou = 9, ov = 9; for (let i = 0; i < u.length; i += 2) { ou = Math.min(ou, u[i]); ov = Math.min(ov, u[i + 1]); } ou = Math.floor(ou + 0.02); ov = Math.floor(ov + 0.02);
      for (let i = 0; i < p.length / 3; i++) { let a = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], b = [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]; for (const f of chain) { a = f(a); b = f(b, true); } P.push(...a); N.push(...b); const c = (x) => Math.max(0.004, Math.min(0.996, x)); U.push((sx + c(u[i * 2] - ou)) / GRID, (sy + c(u[i * 2 + 1] - ov)) / GRID); }
      for (const x of read(pr.indices)) I.push(base + x);
    } });
  const PF = new Float32Array(P), UF = new Float32Array(U), IU = new Uint32Array(I), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
  const c = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; let R = 0; P.forEach((v, i) => { R = Math.max(R, Math.abs(v - c[i % 3])); });
  const o = { size: R, dims: hi.map((v, k) => +(v - lo[k]).toFixed(3)), lods: [] };
  for (const tris of levels) {
    let ix = IU; if (IU.length > tris * 3) { [ix] = MS.simplifyWithAttributes(IU, PF, 3, UF, 2, [1.2, 1.2], null, tris * 3, 0.4, []); if (ix.length > tris * 4.5) [ix] = MS.simplifySloppy(IU, PF, 3, null, tris * 3, 1); }
    const map = new Map(), vs = [], ii = new Uint16Array(ix.length); ix.forEach((v, k) => { if (!map.has(v)) { map.set(v, vs.length); vs.push(v); } ii[k] = map.get(v); });
    const p = new Int16Array(vs.length * 4), n = new Int8Array(vs.length * 4), u = new Uint16Array(vs.length * 2); vs.forEach((v, k) => { for (let a = 0; a < 3; a++) { p[k * 4 + a] = Math.round((P[v * 3 + a] - c[a]) / R * 32767); n[k * 4 + a] = Math.round(N[v * 3 + a] * 127); } u[k * 2] = U[v * 2] * 65535; u[k * 2 + 1] = U[v * 2 + 1] * 65535; });
    o.lods.push({ v: vs.length, i: ii.length, p: put(p), n: put(n), u: put(u), x: put(ii) });
  }
  index[name] = o; console.log(name, o.dims.join(' x '), 'slots', Object.values(slots).join(','), o.lods.map((l) => l.i / 3).join('/'));
}
if (tex.length > GRID * GRID) throw new Error('atlas full: ' + tex.length);
writeFileSync(`${OUT}/props.bin`, Buffer.concat(chunks)); writeFileSync(`${DATA}/props.json`, JSON.stringify({ grid: GRID, tex, items: index })); console.log(tex.length, 'textures,', (off / 1024).toFixed(0), 'KB');
