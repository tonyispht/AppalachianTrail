// Body weight on a Real Hike: energy eaten against energy burned, about 3,500 kcal to the pound (the same file in all four trail games).
// Hunger asks for a share of what was really burned (appetite() in supplies.js): too little in the first weeks, nearly all of it once hiker hunger has come.
// So a hiker who eats when hungry loses a few pounds and then levels out, as on the real trail. Eating far more than the body asks for puts weight on, slowly.
// Before 2026-12-29 hunger was counted by the mile and asked for more than long days burn: hikers who only ate when hungry got heavier (report PCT-5).
import * as U from './supplies.js';
export const KCAL_LB = 1900, STORE = 3500, FULL = 0.35, BUSY = 0.06;       // trail food; body; how much of a meal on a full stomach still counts on a lazy day, and on days of hard hiking
const MI = 1609.344, half = (v) => Math.round(v * 2) / 2, n0 = (v) => Math.round(v).toLocaleString('en-US');
export const startWeight = (look) => Math.round(look?.sex === 'f' ? 135 + (look?.size ?? 0.5) * 60 : 160 + (look?.size ?? 0.5) * 70);
/** Players eat to get their energy back too, not only when hungry, and on a long day that is far more than hunger asks for: on 25 to 30 miles a day hikers put on 6 to 18 lb (report AT-58).
    A body that burns two or three times its resting share hardly stores any of it. How hard the last days were decides, so a feast on a lazy week still counts. */
export function extra(S) {
  const rest = 24 * 75 * (S.bw / 175), L = (S.bwLog || []).slice(-4); let o = 0, d = 0; for (const x of L) { o += x[3]; d += x[4] || 1; }
  const today = S.bwDay?.o || 0, hard = Math.max(d ? o / d : 0, today) / rest, k = Math.max(0, Math.min(1, (hard - 1.3) / 0.9)); return FULL + (BUSY - FULL) * k;
}
/** hours awake or asleep, metres walked, metres climbed (minus = down) → kcal burned */
export function burned(S, hours, moved, dy) {
  const load = S.bw + U.weight(S), k = load / 200;
  return hours * 75 * (S.bw / 175) + (moved / MI) * 0.45 * load + Math.max(0, dy) * 0.8 * k + Math.max(0, -dy) * 0.15 * k;
}
/** the balance since last time: changes S.bw, S.hunger and the notes for the chart */
export function balance(S, hours, moved, dy) {
  const out = burned(S, hours, moved, dy); U.hungrier(S, out / KCAL_LB * 1.5 * U.appetite0(S) * Math.min(1, 14 / Math.max(hours, 0.001)));          // a long gap (a zero at camp) makes you hungry, not starved
  U.fed(S, (S.bonusKcal || 0) / KCAL_LB);
  const eaten = (S.ate || 0) * KCAL_LB + (S.bonusKcal || 0), kin = eaten - (1 - extra(S)) * (S.overfed || 0) * KCAL_LB; S.ate = S.bonusKcal = S.overfed = 0;
  S.bw = Math.max(80, Math.min(400, S.bw + (kin - out) / STORE)); S.bwLo = Math.min(S.bwLo || S.bw0, S.bw); S.bwHi = Math.max(S.bwHi || S.bw0, S.bw);
  const d = (S.bwDay ||= { d: S.day, i: 0, o: 0 }), L = (S.bwLog ||= []);
  if (S.day !== d.d) { L.push([d.d, Math.round(S.bw * 10) / 10, Math.round(d.i), Math.round(d.o), Math.max(1, S.day - d.d)]); if (L.length > 260) S.bwLog = L.filter((x, i) => i % 2 || i > L.length - 60); d.d = S.day; d.i = d.o = 0; }
  d.i += eaten; d.o += out;
}
const change = (S) => half(S.bw) - half(S.bw0), sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '');
/** "183 lb (−12 lb)" */
export const weightLine = (S) => `${half(S.bw)} lb (${change(S) ? `${sign(change(S))}${Math.abs(change(S))} lb since the start` : 'the same as at the start'})`;
export function weightHTML(S, row) {
  if (S.mode === 'peaceful' || !S.bw || !S.bw0) return '';
  const L = (S.bwLog || []).filter((x) => x[0] < S.day), week = L.slice(-7), days = week.reduce((a, x) => a + (x[4] || 1), 0), sum = (k) => week.reduce((a, x) => a + x[k], 0), c = change(S), i = days ? sum(2) / days : 0, o = days ? sum(3) / days : 0;
  let chart = ''; if (L.length > 1) {
    const P = [[0, S.bw0], ...L.filter((x) => x[0] > 0), [S.day, S.bw]], top = Math.max(...P.map((p) => p[1])) + 1, low = Math.min(...P.map((p) => p[1])) - 1, x = (d) => (d - P[0][0]) / Math.max(1, S.day - P[0][0]) * 296 + 2, y = (v) => 62 - (v - low) / (top - low) * 58;
    chart = `<svg viewBox="0 0 300 66" role="img" aria-label="Body weight, day by day" style="display:block;width:100%;height:66px;margin:6px 0"><line x1="0" x2="300" y1="${y(S.bw0).toFixed(1)}" y2="${y(S.bw0).toFixed(1)}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="4 4"/><polyline points="${P.map((p) => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ')}" fill="none" stroke="#a9cf7e" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
  }
  const then = L.length > 7 ? L[L.length - 8][1] : S.bw0, why = days < 1 ? 'Your body keeps count of what you eat and what the miles burn.' : i > o * 1.08 && S.bw - then < 0.5 ? 'You eat more than you burn, but on days as hard as these hardly any of it stays on you.' : i > o * 1.08 ? 'You have been eating more than the miles burn, so you are gaining.' : i < o * 0.8 ? 'You burn a good deal more than you eat. Losing more than 6% makes you tire faster.' : i < o * 0.97 ? 'You burn a little more than you eat, like most thru-hikers.' : 'You eat about what you burn.';
  return `<h3>Body weight</h3>${row('Now', `${half(S.bw)} lb`)}${row('At the start', `${half(S.bw0)} lb`)}${row(c < 0 ? 'Lost' : 'Gained', c ? `${Math.abs(c)} lb` : 'nothing yet')}${(S.bwHi - S.bwLo) > 1 ? row('Lightest · heaviest', `${half(S.bwLo)} lb · ${half(S.bwHi)} lb`) : ''}${chart}${days ? row('Eaten a day (last week)', `${n0(i)} kcal`) + row('Burned a day (last week)', `${n0(o)} kcal`) : ''}<p>${why}</p>`;
}
export const weightStats = (S) => (S.mode !== 'peaceful' && S.bw && S.bw0 ? { bw: half(S.bw), bw0: half(S.bw0), bwLo: half(S.bwLo || S.bw), bwHi: half(S.bwHi || S.bw) } : {});
