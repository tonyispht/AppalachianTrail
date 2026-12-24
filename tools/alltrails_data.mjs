// Makes src/alltrails/data.json for the all-trails owner dashboard: the state outlines, and each trail with one point per mile
// (screen x/y, latitude, longitude, height), its states, landmarks, towns and shelters.
//   node tools/alltrails_data.mjs [folder that holds the four repos]     needs: npm i --no-save d3-geo topojson-client us-atlas
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { geoAlbers, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
const require = createRequire(import.meta.url), ROOT = process.argv[2] || '..', MI = 1609.344, W = 960, H = 600;
const us = JSON.parse(readFileSync(require.resolve('us-atlas/states-10m.json')));
const skip = new Set(['02', '15', '60', '66', '69', '72', '78']);
us.objects.states.geometries = us.objects.states.geometries.filter((g) => !skip.has(g.id));
const land = feature(us, us.objects.states), proj = geoAlbers().fitExtent([[8, 8], [W - 8, H - 8]], land), path = geoPath(proj).digits(1);
const small = (d) => d.split('M').filter((p) => p.length > 40).map((p) => 'M' + p).join('');      // drops specks: tiny islands
const map = { w: W, h: H, states: small(path(land)), lines: path(mesh(us, us.objects.states, (a, b) => a !== b)) };
const read = (r, f) => JSON.parse(readFileSync(`${ROOT}/${r}/data/${f}`));
function points(r, T) {
  const b = gunzipSync(readFileSync(`${ROOT}/${r}/data/path.dat`)), n = T.n, A = [[], [], []];
  if (T.pathq === 2) for (let q = 0; q < 3; q++) { const o = q * 2 * n; let v = T.base[q], d = 0; for (let i = 0; i < n; i++) { const z = b[o + i] | (b[o + n + i] << 8); d += (z >>> 1) ^ -(z & 1); v += d; A[q].push(v / (q === 2 ? 20 : 1e6)); } }
  else { const v = [...T.base]; for (let q = 0; q < 3; q++) for (let i = 0; i < n; i++) { v[q] += b.readInt16LE((q * n + i) * 2); A[q].push(v[q] / (q === 2 ? 100 : 1e6)); } }
  const at = (m) => { const x = Math.min(n - 1, m * MI / T.step), i = Math.min(n - 2, Math.floor(x)), t = x - i; return A.map((a) => a[i] + (a[i + 1] - a[i]) * t); };
  const out = { x: [], y: [], lat: [], lon: [], ft: [] };
  for (let m = 0; ; m++) { const mm = Math.min(m, T.total), [la, lo, e] = at(mm), [x, y] = proj([lo, la]); out.x.push(+x.toFixed(1)); out.y.push(+y.toFixed(1)); out.lat.push(+la.toFixed(4)); out.lon.push(+lo.toFixed(4)); out.ft.push(Math.round(e * 3.28084)); if (mm >= T.total) break; }
  return out;
}
const trails = {};
for (const [id, r] of [['appalachian', 'AppalachianTrail'], ['pct', 'PCT'], ['cdt', 'CDT'], ['florida', 'FloridaTrail']]) {
  const T = read(r, 'trail.json'), r1 = (v) => Math.round(v * 10) / 10;
  trails[id] = { total: T.total, ...points(r, T), states: T.states, marks: T.landmarks.map((l) => [r1(l[0]), l[1]]), towns: read(r, 'logistics.json').towns.map((t) => [r1(t[0]), t[1]]), stays: (T.shelters || T.camps).map((s) => [r1(s.m), s.n]) };
}
writeFileSync('src/alltrails/data.json', JSON.stringify({ map, trails }));
for (const [k, t] of Object.entries(trails)) console.log(k, t.x.length, 'start', t.lat[0], t.lon[0], t.ft[0], 'end', t.lat.at(-1), t.lon.at(-1), t.ft.at(-1), 'top', Math.max(...t.ft));
