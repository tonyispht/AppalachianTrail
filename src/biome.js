import { zoneAt } from './places.js';
// Which kind of country the trail is in: from real elevation, latitude and published mileage.
import { noise2, clamp } from './util.js';
import * as LAND from './land.js';

// open grassy summits and meadows, by published mile
export const BALDS = [[112.9, 113.7], [186, 187.3], [254.2, 256.8], [327.2, 329.2], [383.5, 393.5], [400, 401.5],
  [495, 506], [569, 571], [714.1, 714.7], [818, 820.2], [1002.5, 1003], [1593, 1593.5], [1982, 1984.5]];
export function isBald(mi) { for (const [a, b] of BALDS) if (mi >= a && mi <= b) return true; return false; }

export function biomeAt(mi, ele, lat) {
  const north = lat > 43.4, mid = lat > 41.8;
  const treeline = north ? (lat > 45.5 ? 1100 : 1360) : 9999;
  const fir = north ? 850 : mid ? 800 : lat > 37.5 ? 1500 : 1660;
  const n = noise2(mi * 0.9, 3.3), m = noise2(mi * 1.7, 11.1), k = noise2(mi * 0.45, 27.5);
  const zone = zoneAt(mi);
  if (zone?.bio) return zone.bio;
  if (ele > treeline) return 'alpine';
  if (isBald(mi)) return 'bald';
  if (ele > fir + (n - 0.5) * 120) return 'sprucefir';
  if (mi > 1915 && m > 0.45) return 'sprucefir';
  if (lat < 37.6 && ele > 550 && ele < 1650 && n > 0.62) return 'rhodo';
  if (lat >= 37 && lat < 42.6 && n > 0.6) return 'laurel';
  if (k > 0.76 && mi > 4) return 'pine';
  return 'hardwood';
}
// the woods the hiker is standing in: read from the real canopy, species maps and terrain where they are loaded
export function ownBiome(mi, ele, lat) { return zoneAt(mi)?.bio || LAND.bioAt(mi * 1609.344) || biomeAt(mi, ele, lat); }
// how broken the ground is, 0..1.5: regional rock (below) and big blocks and ledges the lidar shows within 5 m of the path (it cannot see ankle-size stones)
export function rockHere(mi, biome, sec) {
  const base = rockiness(mi, biome) + (sec.rock || 0), r = LAND.rockAt(mi * 1609.344); return Math.min(1.5, base + (r === null ? 0 : clamp((r - 65) / 90, 0, 1) * 0.55));
}
export function rockiness(mi, biome) {
  if (biome === 'alpine') return 1;
  if (biome === 'ledge') return 0.9;
  if (biome === 'snow') return 0.8;
  if (mi > 1190 && mi < 1297) return 1.25;          // "Rocksylvania"
  if (mi > 1755) return 0.7;                        // New Hampshire and Maine
  return Math.max(0, noise2(mi * 1.3, 51) - 0.45) * 1.6;
}
export const BIOME_NAME = { ledge: 'Bare summit ledges', snow: 'Snowbound summit', alpine: 'Alpine zone', bald: 'Open bald', sprucefir: 'Spruce-fir forest', rhodo: 'Rhododendron tunnel', laurel: 'Mountain laurel woods', pine: 'Conifer stand', hardwood: 'Hardwood forest' };
// the moss forest of the high Smokies (from the owner's photos): 0..1 along the spruce and fir of miles 166-241, blended over about 60 m at each end
const EM = new Map(), emAt = (k) => { let v = EM.get(k); if (v === undefined) { let n = 0, sum = 0; for (let i = -2; i <= 2; i++) { const b = LAND.bioAt((k + i) * 25); if (b) { n++; sum += b === 'sprucefir' ? 1 : 0; } } if (!n) return 0; v = sum / n; if (n === 5) EM.set(k, v); } return v; };
export function emerald(s) { if (s < 267150 || s > 388650) return 0; const u = s / 25, k = Math.floor(u), a = emAt(k), b = emAt(k + 1); return a + (b - a) * (u - k); }
