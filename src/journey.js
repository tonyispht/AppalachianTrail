// Which way you're hiking, what day it is on the trail, and what that does to sun, weather and leaves.
// Pure functions: no rendering, no DOM.
import { dayNow } from './days.js';
import { secOf } from './section.js';
export const HF = 1026.7;                         // Harpers Ferry: the usual flip-flop start
export const ROUTES = { nobo: 'Northbound: Springer to Katahdin', sobo: 'Southbound: Katahdin to Springer', flip: 'Flip-flop: Harpers Ferry north, then south' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// the way you are walking: the route's direction, reversed if you have turned around (S.back)
export const dirOf = (S) => (S.route === 'sobo' || (S.route === 'flip' && S.leg === 2) ? -1 : 1) * (S.back ? -1 : 1);
export const startMile = (route, total, sec) => (sec ? (route === 'sobo' ? sec.b : sec.a) : route === 'sobo' ? total : route === 'flip' ? HF : 0);
// miles of trail completed
export function progress(S, mile, total) {
  if (S.sec) return Math.max(0, S.route === 'sobo' ? S.sec.b - mile : mile - S.sec.a);      // a section hike counts from its own start
  if (S.route === 'sobo') return total - mile;
  if (S.route === 'flip') return S.leg === 2 ? total - HF + Math.max(0, HF - mile) : Math.max(0, mile - HF);
  return mile;
}
// the completed stretch of the whole trail, for the progress bar [from mile, to mile]
export function doneSpan(S, mile, total) {
  const c = secOf(S); if (c) return S.route === 'sobo' ? [Math.min(mile, c.b), c.b] : [c.a, Math.max(mile, c.a)];
  if (S.route === 'sobo') return [mile, total];
  if (S.route === 'flip') return S.leg === 2 ? [Math.min(mile, HF), total] : [HF, Math.max(mile, HF)];
  return [0, mile];
}
export function mileAtProgress(route, p, total) {
  if (route === 'sobo') return total - p;
  if (route === 'flip') return p <= total - HF ? HF + p : HF - (p - (total - HF));
  return p;
}

/* ---------- calendar ---------- */
export const DEFAULT_START = { nobo: '2027-05-05', sobo: '2027-06-15', flip: '2027-04-25' };
export function dateFor(start, trailDay) {
  const [y, m, d] = (start || DEFAULT_START.nobo).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + trailDay - 1, 12));
}
export const trailDay = (S, mile, total) => dayNow(S, milesDay(S, mile, total));      // nights and midnights, see days.js
export const milesDay = (S, mile, total) => Math.floor(Math.max(0, progress(S, mile, total) + (S.retraced || 0) - (S.yellow || 0) - (S.tp || 0)) / (S.mpd || 16) + 1e-6) + 1 + (S.zeros || 0);
export const dayOfYear = (date) => Math.floor((date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5);
export const fmtDate = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

// sunrise and sunset in Eastern clock time (daylight saving from mid-March to early November)
export function sun(date, lat) {
  const n = dayOfYear(date), dec = 23.44 * Math.sin((n - 81) / 365 * 2 * Math.PI), r = Math.PI / 180;
  const w = Math.acos(clamp(-Math.tan(lat * r) * Math.tan(dec * r) - 0.0145 / (Math.cos(lat * r) * Math.cos(dec * r)), -1, 1)) / r / 15;
  const noon = n > 72 && n < 310 ? 13.2 : 12.2;
  return { rise: noon - w, set: noon + w, high: Math.sin((90 - lat + dec) * r) };
}

/* ---------- weather and season ---------- */
const HIGHS = [42, 46, 55, 66, 74, 82, 86, 84, 78, 67, 55, 45];     // typical mid-latitude valley highs, °F
export function temperature(date, lat, eleM, hour = 12, rain = 0) {
  const x = (dayOfYear(date) - 15) / 30.44, i = Math.floor(x + 12) % 12, t = x - Math.floor(x);
  const base = HIGHS[i] * (1 - t) + HIGHS[(i + 1) % 12] * t;
  return base - (lat - 38) * 1.5 - eleM * 0.0113 - 9 + 9 * Math.cos((hour - 15) / 24 * 2 * Math.PI) - rain * 6;
}
// 0..1 amounts of bare branches, fresh spring green, autumn colour and snow on the ground
export function season(date, lat, eleM) {
  const n = dayOfYear(date), late = (lat - 35) * 3.2 + (eleM - 600) / 100 * 2.6;
  const spring = n - late, fall = n + (lat - 35) * 2.6 + (eleM - 600) / 100 * 1.8;
  const bare = Math.max(clamp((118 - spring) / 26), clamp((fall - 306) / 18));
  const fresh = clamp((spring - 92) / 20) * clamp((158 - spring) / 26);
  const autumn = clamp((fall - 270) / 24) * clamp((330 - fall) / 14);
  const cold = temperature(date, lat, eleM, 9);
  const winter = n > 320 || n < 110;
  // Georgia to Virginia is mostly snow-free between storms; it lies longer going north and on the high tops.
  const depth = clamp(0.1 + (lat - 37) * 0.11 + Math.max(0, eleM - 1500) / 1000 * 0.9, 0.1, 1);
  const roll = Math.sin(Math.floor(n / 4) * 91.7 + 3.1) * 43758.5453, storm = roll - Math.floor(roll) < 0.12 ? 0.6 : 0;
  const snow = winter || lat > 44 ? clamp((34 - cold) / 12) * Math.max(depth, storm) : 0;
  return { bare: n < 60 || n > 345 ? 1 : bare, fresh, autumn, snow, bloom: n >= 130 && n <= 190 ? 1 : 0, winter: n > 334 || n < 75 };
}
export const seasonName = (s) => (s.snow > 0.4 ? 'Winter' : s.bare > 0.5 ? (s.winter ? 'Winter' : 'Bare woods') : s.autumn > 0.3 ? 'Autumn colour' : s.fresh > 0.3 ? 'Spring' : 'Summer');

export function warnings(route, start, mpd, total, days = Math.ceil(total / mpd), north = null) {
  const out = [], end = dateFor(start, days), s = dateFor(start, 1);
  const md = (d) => (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  if (route !== 'sobo' && md(s) < 501) out.push('An early spring start means leafless hardwoods, cold nights and some snow up high. Evergreens stay green; start in May or later for full leaves.');
  if (route === 'nobo' && (md(end) > 1015 || end.getUTCFullYear() > s.getUTCFullYear())) out.push('You would reach Katahdin after October 15, the recommended last summit date.');
  if (route === 'sobo' && md(s) < 601) out.push('Southbound hikers are advised not to start before June 1, when Katahdin usually opens.');
  if (route === 'flip') { const k = dateFor(start, north || Math.ceil((total - HF) / mpd)); if (md(k) > 1015) out.push('You would reach Katahdin after October 15.'); if (md(k) < 601) out.push('You would reach Katahdin before it usually opens (about June 1).'); }
  return out;
}
