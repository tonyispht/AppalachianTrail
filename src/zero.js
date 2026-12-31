// Zero days: a whole day off with no miles, at a shelter, at a camp of your own or in a town bed (owner's wish, 2026-12-27; the same file in all trail games).
// A zero is a full day in one place. Asked for in the morning, before walking on, that day is today. Later on it is tomorrow: sleep, rest all day, sleep again.
// The day really passes (S.day, weather, hunger, water). Food leaves the bag only when the player picks the meals (owner's rule, see supplies.js).
import { sleepHours } from './wake.js';
import * as U from './supplies.js';

export const MEALS_LB = 2, DRINK = 2;                        // pounds for a day of good meals; litres drunk where there is no water to refill from
const MI = 1609.344;
/** still the morning after a night here, with no miles walked yet: today can be the zero */
export const morningHere = (S) => S.hour < 11 && (S.nights || 0) > 0 && S.dayMi !== undefined && S.hiked - S.dayMi < 0.4 * MI;
/** { hours until you get up and go, nights slept until then } */
export function zeroPlan(S, cfg, rise) {
  const today = morningHere(S), h = sleepHours(cfg, S.hour, rise);
  return { today, nights: today ? 1 : 2, hours: today ? (S.hour + h < 24 ? h + 24 : h) : h + 24 };
}
/** what a day off does, beyond a night's sleep. Returns pounds eaten */
export function restDay(S, { eat = false, wet = true } = {}) {
  const real = S.mode !== 'peaceful', before = S.food; if (eat && real) U.eat(S, Math.min(MEALS_LB, S.food), 0);
  if (eat || !real) S.meals = (S.meals || 0) + 3;
  if (real && !wet) S.water = Math.max(0, S.water - DRINK);
  U.rest(S, 45); S.sick = Math.max(0, (S.sick || 0) - 25); S.wet = S.tentWet = S.damp = 0; S.hang = S.buzz = 0; S.fresh = 12; S.parch = S.spent = S.chill = 0; S.zeroDays = (S.zeroDays || 0) + 1;
  relieved(S); return before - S.food;
}
/** a day spent beside a toilet (or a good tree) does not end with an accident on the first mile */
export function relieved(S) { S.pee = Math.min(S.pee || 0, 10); S.poo = Math.min(S.poo || 0, 10); S.gutP = S.gutB = 0; S.needT = (S.day - 1) * 24 + S.hour; }

const DAY = [
  [5, ['Nobody is going anywhere. The alarm is off.', 'You wake at the usual time, remember, and go straight back to sleep.']],
  [9, ['Coffee. Then more coffee.', 'Shoes off, feet up, second breakfast.', 'Hikers pack up and leave. You wave from your sleeping pad.']],
  [12, ['You air out your sleeping bag and do nothing about anything else.', 'Lunch takes two hours, on purpose.', 'You mend a sock. That is today’s achievement.']],
  [15, ['A nap in the shade. Then a nap about the nap.', 'You read the same page of a paperback four times.', 'You count your blisters. Fewer than yesterday.']],
  [18, ['Early supper, slowly.', 'The light goes long and gold, and you are here to see all of it.']],
  [21, ['Sleeping… the kind of sleep that fixes knees.', 'Sleeping… zero miles, and not sorry.']]
];
/** the line for this hour of a zero; seed keeps it from flickering */
export const zeroLine = (hour, seed) => { const i = Math.max(0, hour < 5 ? DAY.length - 1 : DAY.findLastIndex((q) => hour >= q[0])), L = DAY[i][1]; return L[(seed + i) % L.length]; };
