// Water, food, pack weight and feet. Pure functions over the saved hike.
import * as G from './gear.js';
import { slow, heal } from './ache.js';
export const FOOD_PER_MILE = 0.14;               // lb: about 2 lb on a 14 mile day
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const cap = (S) => (G.packless(S) ? Math.min(S.waterCap, G.PACKLESS_WATER) : S.waterCap);
export const foodCap = (S) => (G.packless(S) ? G.PACKLESS_FOOD : 40);   // no pack: a few pounds in the pockets
// a hiking partner carries part of what you share (AT-47): S.split = { id, k }. Worked out from what you own right now, and only while that partner is with you
export const SPLIT = { shelter: [['shelter'], 0.45, 'half the shelter'], kitchen: [['stove', 'pot'], 1, 'the stove and the pot'] };
export const splitOf = (S, k) => { const q = SPLIT[k]; return q ? q[0].reduce((a, id) => a + (G.has(S, id) ? G.ozOf(S, id) / 16 : 0), 0) * q[1] : 0; };
export const splitLb = (S) => (S.split && (S.tram || []).some((x) => x.id === S.split.id) ? splitOf(S, S.split.k) : 0);
export const weight = (S) => (S.slack ? 5 + Math.min(S.food, 2) : G.totals(S).lb + S.food + (S.tentWet || 0) * 1.3 - splitLb(S)) + S.water * 2.2;      // slackpacking: the hostel van has the rest
export const shoeWear = (S) => 1 + Math.max(0, (S.shoeMi || 0) - 400) / 250;                                      // worn-out shoes rub
// every pound counts (owner's rule, 2026-12-26): 22 lb is an ordinary pack = 100%; lighter is a little easier, heavier costs more and more
const over = (S) => Math.max(8, weight(S)) - 22;
// the same pack is not the same for everybody: past a fifth of your own weight every pound counts for more (owner, 2026-12-31)
export const share = (S) => (S.bw ? weight(S) / S.bw : 0);
const heavy = (S) => clamp(share(S) - 0.2, 0, 0.5);
export const packSpeed = (S) => { const o = over(S); return Math.max(0.3, (1 - o * (o < 0 ? 0.004 : 0.008)) * (1 - 0.6 * heavy(S))); };
export const packDrain = (S) => { const o = over(S); return 1 + o * (o < 0 ? 0.01 : 0.015) + Math.max(0, o - 10) ** 2 * 0.0002 + 1.2 * heavy(S); };
export const speedFactor = (S) => packSpeed(S) * slow(S) * (S.fresh > 0 ? 1.03 : 1) * (1 - S.blisters * 0.0038) * (dry(S) ? 0.65 : 1) * (S.sick > 0 ? 0.75 : 1) * (S.noro > 0 ? 0.6 : 1);
// hiker hunger: the share of what you burn that your body asks you to eat. Three quarters at first (everybody loses weight in the first weeks), nearly all of it
// from about 420 miles on; a bit more when you have grown thin, less when you are heavier than you were. The balance is in bodyweight.js
const settled = (S) => { const k = clamp(((S.hiked || 0) / 1609.344 - 120) / 300, 0, 1); return k * k * (3 - 2 * k); };
export const appetite0 = (S) => { const r = S.bw && S.bw0 ? S.bw / S.bw0 : 1; return 0.74 + 0.22 * settled(S) + clamp((0.95 - r) * 2, 0, 0.15) - clamp((r - 1.02) * 2, 0, 0.2); };
export const appetite = (S) => (S.mode === 'peaceful' ? 1 : 1 + 0.3 * settled(S));
/** camel up: drink up to a litre on the spot. It is used before the bottles and weighs nothing on your back */
export const BELLY = 1, belly = (S) => S.belly || 0, dry = (S) => S.water <= 0 && belly(S) <= 0.02;
export function camel(S, wild = false, roll = Math.random()) {
  const got = Math.max(0, BELLY - belly(S)); S.belly = BELLY; S.parch = 0; S.gutP = (S.gutP || 0) + 8 + got * 22; if (S.mode !== 'peaceful') S.energy = Math.min(100, S.energy + 4 * got);
  const ice = S.filterIce && G.has(S, 'filter') && S.mode !== 'peaceful'; if (!wild || S.mode === 'peaceful' || got < 0.05 || S.sick > 0 || !(ice || G.lacks(S, 'filter')) || roll >= (ice ? 0.2 : 0.05)) return false;
  S.sick = 25; return true;
}
export const lean = (S) => S.bw && S.bw0 ? Math.max(0, 1 - S.bw / S.bw0 - 0.06) : 0;   // underweight: past a 6% loss you tire faster
export const drainFactor = (S) => (1 + lean(S) * 2.5) * packDrain(S) * (1 + 0.9 * clamp((hunger(S) - 1) / 1.5, 0, 1)) * (dry(S) ? 2.2 : 1) * (S.sick > 0 ? 1.4 : 1) * (S.noro > 0 ? 1.7 : 1) * (S.lyme ? 1.45 : 1) * (S.flies ? 1.15 : 1) * (S.tram?.length ? 0.93 : 1);       // Lyme, blackflies; good company helps

// miles just walked; grade is positive uphill in the direction of travel
export function walk(S, miles, grade, tempF, wet) {
  { const use = miles * 0.22 * (tempF > 75 ? 1.5 : tempF < 45 ? 0.75 : 1) * (grade > 0.08 ? 1.3 : 1), b = Math.min(belly(S), use); S.belly = belly(S) - b; S.water = clamp(S.water - use + b, 0, cap(S)); }
  S.moleskin = Math.max(0, (S.moleskin || 0) - miles); if (S.fresh > 0) S.fresh = Math.max(0, S.fresh - miles); if (tempF > 75 && G.has(S, 'salts')) S.energy = Math.min(100, S.energy + miles * 0.25);
  const rub = shoeWear(S) * 0.55 * (weight(S) / 25) ** 1.5 * (wet > 0.4 ? 1.8 : 1) * (grade < -0.12 ? 1.7 : 1) * (S.moleskin > 0 ? 0.3 : 1) * (grade < -0.12 && G.lacks(S, 'poles') ? 1.35 : 1) * (G.has(S, 'gaiters') ? 0.85 : 1);
  S.sick = Math.max(0, (S.sick || 0) - miles);
  S.blisters = clamp(S.blisters + miles * rub, 0, 100);
}
// extra energy spent over these miles for what was left at home
export function exposure(S, miles, tempF, rain) {
  let e = 0;
  if (rain > 0.4 && tempF < 65 && G.lacks(S, 'rain')) e += miles * 2.5;
  if (tempF < 45 && G.lacks(S, 'warm')) e += miles * 1.2;
  if (tempF < 33 && G.lacks(S, 'hat')) e += miles * 0.8;
  return e;
}
// fill to the top, or add `litres`; untreated water from the trail can turn your stomach
export function fill(S, litres = 99, wild = false, roll = Math.random()) {
  const before = S.water;
  S.water = Math.min(cap(S), S.water + litres);
  const ice = S.filterIce && G.has(S, 'filter') && S.mode !== 'peaceful';          // a filter that froze looks fine and lets everything through
  if (!wild || S.water <= before || !(ice || G.lacks(S, 'filter')) || roll >= (ice ? 0.2 : 0.05) || S.sick > 0) return false;
  S.sick = 25; return true;
}
// a night's sleep: what the missing gear costs by morning
export function night(S, lowF) {
  const cold = lowF < 55 && G.lacks(S, 'bag'), stiff = G.lacks(S, 'pad');
  if (cold) S.energy = Math.max(10, S.energy - (lowF < 40 ? 40 : 25));
  if (stiff) S.energy = Math.max(10, S.energy - 8);
  if (G.has(S, 'camp')) S.blisters = Math.max(0, S.blisters - 10);
  return cold ? 'A cold night with nothing to crawl into.' : stiff ? 'The boards were hard. You wake a bit stiff.' : '';
}
// The food bag changes only when you eat, buy, find, give away or lose food (owner's rule, 2026-12-26). What walking and waiting cost is hunger:
// pounds of food your body is short of, a share of what it burned (bodyweight.js). About 2.6 lb build up on an ordinary day; 1 = hungry, 2 = very hungry (you tire up to 1.9 times as fast)
const STUFFED = -0.75;                                  // a big meal lasts: below 0 you are full, and only what goes past this is overeating (S.overfed)
export const hunger = (S) => Math.max(0, S.hunger || 0);
export const hungrier = (S, lb) => { S.hunger = clamp((S.hunger || 0) + lb, STUFFED, 2.5); };
export const fed = (S, lb) => { const h = (S.hunger || 0) - lb * 1.5; if (h < STUFFED && lb > 0) S.overfed = (S.overfed || 0) + Math.min(lb, (STUFFED - h) / 1.5); S.hunger = clamp(h, STUFFED, 2.5); };                                   // three meals and a snack make up a day
export function eat(S, lb, energy) { const got = Math.min(lb, S.food); S.food -= got; S.ate = (S.ate || 0) + got; fed(S, got); S.energy = Math.min(100, S.energy + energy * (lb ? got / lb : 1)); return got > 0; }
export function moleskin(S) { S.blisters = Math.max(0, S.blisters - 40); S.moleskin = 8; }
export function rest(S, amount) { heal(S, amount * 0.9); S.blisters = Math.max(0, S.blisters - amount); }
