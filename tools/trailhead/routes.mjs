// Makes trailhead/routes.json (map lines and elevation profiles of the four trails) from src/alltrails/data.json.
//   node tools/trailhead/routes.mjs      Run it again only when a trail's route changes.
import { readFileSync, writeFileSync } from 'node:fs';
const { map, trails } = JSON.parse(readFileSync('src/alltrails/data.json')), N = 320, out = { w: map.w, h: map.h, states: map.states, lines: map.lines, trails: {} };
for (const [id, k] of [['at', 'appalachian'], ['pct', 'pct'], ['cdt', 'cdt'], ['ft', 'florida']]) {
  const T = trails[k], n = T.x.length, line = []; for (let i = 0; i < n; i += 6) line.push(`${T.x[i]},${T.y[i]}`); line.push(`${T.x[n - 1]},${T.y[n - 1]}`);
  // the highest point of each slice, so no summit is lost
  const ft = Array.from({ length: N }, (_, i) => Math.max(...T.ft.slice(Math.floor(i * n / N), Math.max(Math.floor(i * n / N) + 1, Math.floor((i + 1) * n / N)))));
  out.trails[id] = { total: T.total, line: 'M' + line.join('L'), ft, marks: T.marks, a: [T.x[0], T.y[0]], b: [T.x[n - 1], T.y[n - 1]], low: Math.min(...T.ft), high: Math.max(...T.ft), climb: T.ft.reduce((s, v, i) => s + (i ? Math.max(0, v - T.ft[i - 1]) : 0), 0) };
}
writeFileSync('trailhead/routes.json', JSON.stringify(out)); for (const [k, t] of Object.entries(out.trails)) console.log(k, t.total, t.low, t.high);
