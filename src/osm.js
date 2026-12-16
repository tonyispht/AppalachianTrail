// Live OpenStreetMap data (roads, buildings, lakes) fetched from the Overpass API while you play, then cached on the phone.
// Everything here fails quietly: with no network the game falls back to its own generated roads and has no extra lakes.
const EPS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const mem = new Map(), pending = new Map();
const key = (k, lat, lon, r) => `osm1:${k}:${lat.toFixed(3)}:${lon.toFixed(3)}:${r}`;
function load(k) { if (mem.has(k)) return mem.get(k); try { const v = localStorage.getItem(k); if (v) { const j = JSON.parse(v); mem.set(k, j); return j; } } catch (e) { /* no storage */ } return null; }
function save(k, v) { mem.set(k, v); try { const s = JSON.stringify(v); if (s.length < 260000) localStorage.setItem(k, s); } catch (e) { /* full */ } }
async function overpass(text) {
  for (const ep of EPS) {
    try {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 25000);
      const r = await fetch(ep, { method: 'POST', body: 'data=' + encodeURIComponent(text), signal: ctl.signal }); clearTimeout(tm);
      if (r.ok) return await r.json();
    } catch (e) { /* try the next server */ }
  }
  return null;
}
function get(k, text, shape) {
  const v = load(k); if (v) return Promise.resolve(v);
  if (pending.has(k)) return pending.get(k);
  const p = overpass(text).then((j) => { pending.delete(k); if (!j || !j.elements) return null; const v = shape(j.elements); save(k, v); return v; });
  pending.set(k, p); return p;
}
const pts = (g) => (g || []).map((q) => [+q.lat.toFixed(6), +q.lon.toFixed(6)]);
const ROAD = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|living_street|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$/;
export const roadsAt = (lat, lon, r = 260) => get(key('r', lat, lon, r), `[out:json][timeout:20];way(around:${r},${lat},${lon})[highway];out geom 120;`,
  (els) => els.filter((w) => w.type === 'way' && ROAD.test(w.tags?.highway || '') && w.geometry?.length > 1).map((w) => ({ n: w.tags.name || w.tags.ref || '', c: w.tags.highway, l: +(w.tags.lanes || 0), p: pts(w.geometry) })));
export const buildingsAt = (lat, lon, r = 320) => get(key('b', lat, lon, r), `[out:json][timeout:20];way(around:${r},${lat},${lon})[building];out geom 90;`,
  (els) => els.filter((w) => w.type === 'way' && w.geometry?.length > 3).map((w) => ({ n: w.tags?.name || '', h: +(w.tags?.['building:levels'] || 0), p: pts(w.geometry) })));
export const lakesAt = (lat, lon, r = 9000) => get(key('w', lat, lon, r), `[out:json][timeout:25];(way(around:${r},${lat},${lon})[natural=water];rel(around:${r},${lat},${lon})[natural=water][type=multipolygon];);out geom 80;`,
  (els) => {
    const out = [];
    for (const w of els) {
      if (w.type === 'way' && w.geometry?.length > 3) out.push({ n: w.tags?.name || '', p: pts(w.geometry) });
      else if (w.type === 'relation') for (const m of w.members || []) if (m.role === 'outer' && m.geometry?.length > 3) out.push({ n: w.tags?.name || '', p: pts(m.geometry) });
    }
    return out.filter((q) => area(q.p) > 9000).slice(0, 60);                 // ponds below about 1 hectare are not worth drawing
  });
// cached results available right now (null until the fetch has finished)
export const cached = (k, lat, lon, r) => load(key(k, lat, lon, r));
export function area(p) { let a = 0; const c = Math.cos(p[0][0] * Math.PI / 180); for (let i = 0; i < p.length - 1; i++) a += (p[i][1] * c) * p[i + 1][0] - (p[i + 1][1] * c) * p[i][0]; return Math.abs(a) / 2 * 111320 * 111320; }
