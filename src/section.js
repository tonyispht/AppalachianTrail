// Section hikes: the Real Hike on one stretch of the trail (2026-12-28, owner's wish). The same file in all four trail games; pure functions, no page.
// S.sec = { id, n, a, b, f, t, base, done }: miles a to b, the names of both ends, the counters at the start of this section. S.route is nobo or sobo.
// S.secs = every section finished, kept when a new hike is started: [{ a, b, n, days, foot }]. foot = 1 when no mile of it went by car.
// J.progress counts from the start of the section. While visiting or at a festival the ends do not count (secOf is null).
export const secOf = (S) => (S.sec && Number.isFinite(S.sec.a) && Number.isFinite(S.sec.b) && S.sec.b > S.sec.a && !S.visit && !S.fest ? S.sec : null);
export const goalOf = (S, total) => { const c = secOf(S); return c ? c.b - c.a : total; };                 // miles from start to finish of this hike
export const boundsOf = (S, total) => { const c = secOf(S); return c ? [c.a, c.b] : [0, total]; };
export const inSec = (S, m) => { const c = secOf(S); return !c || (m > c.a - 0.05 && m < c.b + 0.05); };
export const secMile = (c, route) => (route === 'sobo' ? c.b - 0.01 : c.a + 0.01);                          // a few steps in, clear of the road
const counters = (S, day, fkt) => ({ day, hiked: S.hiked || 0, up: S.up || 0, nights: S.nights || 0, sec: S.walkSec || 0, seen: (S.visited || []).length, rode: S.yellow || 0, fkt: fkt || 0 });
/** puts S at the start of a section. day = the day it is now, fkt = the record clock so far (0 for a new hike) */
export function startSection(S, c, route, day = 1, fkt = 0) {
  S.sec = { id: c.id || '', n: c.n, a: +c.a, b: +c.b, f: c.f, t: c.t, done: 0, base: counters(S, day, fkt) }; S.route = route; S.leg = 1; S.back = false;
}
/** what this section took: { days, miles, up (m), nights, walkSec, shelters, rode, fkt } */
export function secTally(S, day, fkt = 0) {
  const c = S.sec, b = c.base || counters({}, 1, 0), e = c.end || counters(S, day, fkt);
  return { days: Math.max(1, e.day - b.day + 1), miles: (e.hiked - b.hiked) / 1609.344, up: e.up - b.up, nights: e.nights - b.nights, walkSec: e.sec - b.sec, shelters: e.seen - b.seen, rode: e.rode - b.rode, fkt: e.fkt - b.fkt };
}
/** the end is reached: writes it down once. Returns true the first time */
export function endSection(S, day, fkt = 0) {
  const c = S.sec; if (c.done) return false;
  c.done = 1; c.end = counters(S, day, fkt); const T = secTally(S, day, fkt);
  S.secs = [...(S.secs || []), { a: c.a, b: c.b, n: c.n, days: T.days, foot: T.rode < 0.5 ? 1 : 0 }].slice(-200); return true;
}
// the stretches of the trail walked in whole sections, joined: [[a, b], ...]
export function covered(S) {
  const L = (S.secs || []).filter((x) => x && x.foot && x.b > x.a).map((x) => [x.a, x.b]).sort((p, q) => p[0] - q[0]), out = [];
  for (const [a, b] of L) { const l = out[out.length - 1]; if (l && a <= l[1] + 0.3) l[1] = Math.max(l[1], b); else out.push([a, b]); }
  return out;
}
export const coveredMiles = (S) => covered(S).reduce((t, [a, b]) => t + b - a, 0);
export const wholeTrail = (S, total) => covered(S).some(([a, b]) => a < 0.4 && b > total - 0.4);
export const hasDone = (S, c) => covered(S).some(([a, b]) => c.a >= a - 0.3 && c.b <= b + 0.3);
/** the next stretch when you simply keep walking from mile m, or null at the end of the trail. tiles = the whole trail in pieces, south to north */
export function onward(tiles, m, route, name) {
  const so = route === 'sobo', c = so ? [...tiles].reverse().find((q) => q.a < m - 1 && q.b > m - 0.5) || [...tiles].reverse().find((q) => q.a < m - 1) : tiles.find((q) => q.b > m + 1); if (!c) return null;
  if (Math.abs((so ? c.b : c.a) - m) < 0.5) return { ...c, ...(so ? { b: m } : { a: m }) };
  const a = so ? c.a : m, b = so ? m : c.b; return { id: '', a, b, n: `On to ${name(so ? a : b)}`, f: name(a), t: name(b) };
}
