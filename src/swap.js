// Trading what you sleep in with other hikers, at camps and shelters and on the trail (owner's wish, 2026-12-27). Uses nothing that belongs to one trail.
// On a Real Hike this is the way to change shelters between towns: a straight swap, yours for theirs. S.swap = { k: where and when, L: [[name, shelter], ...] },
// so the same people hold the same things until you move on, and what you gave away can be traded back.
import * as Gear from './gear.js';
import { BEDS, bedLike } from './bed.js';

const NAMES = ['Soggy', 'Two Socks', 'Pebbles', 'Sunrise', 'Tumbleweed', 'Half Pint', 'Duct Tape', 'Moonpie', 'Sherpa', 'Lil Bear', 'Granola', 'Switchback'];
const LINES = {
  hammock: ['My back wants the ground again. Two straps and the bug net come with it.', 'I kept running out of trees at bedtime. You look like you plan better than me.'],
  tent: ['I would rather hang. Somebody should get some use out of this.', 'It has kept me dry for months. I just want something different.'],
  tarp: ['Lightest thing I own. The mosquitoes and I have agreed to part ways.', 'I am tired of tying knots. It is a good tarp, though.'],
  budget: ['It weighs a ton and it has never let me down.', 'My first tent. Be nice to it.'],
  bivy: ['Turns out I like to sit up in the morning.', 'Snug is one word for it. I would like some elbow room.']
};
const low = Gear.shelterWord, linesOf = (v) => LINES[v] || LINES[Gear.kindOf(v)], ozOf = (v) => Gear.SHELTERS.find((x) => x[0] === v)[2], pick = (L) => L[Math.floor(Math.random() * L.length)];
const mix = (L) => L.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export const icon = (v) => BEDS[Gear.kindOf(v)][0];
export const canSwap = (S) => S.type !== 'fkt' && Gear.shelters(S).length > 0;

// who would trade here: n hikers (or the one called `name`). If you have no hammock, one of them always has one
export function traders(S, key, n, name) {
  const have = Gear.shelters(S).map((g) => g.v);
  if (S.swap?.k !== key || !Array.isArray(S.swap.L) || S.swap.L.length < Math.min(n, 3)) {
    const kinds = mix(Gear.SHELTERS.map((x) => x[0]).filter((v) => !have.includes(v))), i = kinds.findIndex((v) => Gear.kindOf(v) === 'hammock'); if (i > 0 && !have.some((v) => Gear.kindOf(v) === 'hammock')) kinds.unshift(kinds.splice(i, 1)[0]);
    const who = name ? [name] : mix(NAMES.filter((x) => x.toLowerCase() !== (S.name || '').toLowerCase())); S.swap = { k: key, L: kinds.slice(0, Math.min(n, 3)).map((v, j) => [who[j], v]) };
  }
  return S.swap.L.map(([who, v], i) => ({ i, who, v })).filter((t) => linesOf(t.v) && !have.includes(t.v));
}
export const quote = (t) => pick(linesOf(t.v));
// one label for each way to trade with t: one for every shelter you carry
export const deals = (S, t) => Gear.shelters(S).map((g) => { const d = ozOf(t.v) - (g.oz ?? ozOf(g.v)), lb = Math.abs(d / 16).toFixed(1); return { give: g.v, label: `${icon(t.v)} Your ${low(g.v)} for the ${low(t.v)}${+lb ? ` (${lb} lb ${d > 0 ? 'heavier' : 'lighter'})` : ''}` }; });
export function trade(S, t, give) {
  const g = S.gear.shelter, rest = Gear.shelters(S).filter((x) => x.v !== give);
  if (rest.length === Gear.shelters(S).length || rest.some((x) => x.v === t.v)) return null;
  if (g.v === give) { g.v = t.v; delete g.oz; delete g.cost; } else g.more = g.more.map((m) => (m.v === give ? { v: t.v } : m));
  S.swap.L[t.i][1] = give; bedLike(S, t.v); S.tentWet = 0;          // the camp button now asks for the new one first
  return { note: `Traded my ${low(give)} for ${t.who}’s ${low(t.v)}.`, msg: `Deal. The ${low(t.v)} is in your pack, and ${t.who} walks off with your ${low(give)}.` };
}
