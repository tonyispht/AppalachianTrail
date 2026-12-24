// The preview build (npm run preview -> preview/index.html) runs beside the live game: it reads the same assets,
// keeps its own copy of the saved hike, and never posts visits, stats or leaderboard rows.
/* global __PREVIEW__, __OWN__ */
// __PREVIEW__ is false, or the folder of the preview: each has saves of its own, and files of its own (__OWN__) that the live game does not have yet
export const PREVIEW = __PREVIEW__, BASE = PREVIEW ? '../' : '', KEYX = PREVIEW ? '-' + PREVIEW : '';
const OWN = new Set(__OWN__);
// a file next to the game, stamped with the version of the whole set so a new page never mixes with old files
export const file = (path) => `${OWN.has(path) ? '' : BASE}${path}?v=${__ASSETS__}`;
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash2 = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
