// Water, food, pack weight and feet. Pure functions over the saved hike.
export const PACKS = { light: { name: 'Ultralight', base: 12, water: 3 }, standard: { name: 'Standard', base: 20, water: 3 }, heavy: { name: 'Heavy (all the comforts)', base: 30, water: 4 } };
export const FOOD_PER_MILE = 0.14;               // lb: about 2 lb on a 14 mile day
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const pack = (S) => PACKS[S.pack] || PACKS.standard;
export const weight = (S) => pack(S).base + S.food + S.water * 2.2;
export const speedFactor = (S) => (1 - Math.max(0, weight(S) - 22) * 0.008) * (1 - S.blisters * 0.0038) * (S.water <= 0 ? 0.65 : 1);
export const drainFactor = (S) => (1 + Math.max(0, weight(S) - 22) * 0.015) * (S.food <= 0 ? 1.9 : 1) * (S.water <= 0 ? 2.2 : 1);

// miles just walked; grade is positive uphill in the direction of travel
export function walk(S, miles, grade, tempF, wet) {
  S.water = clamp(S.water - miles * 0.22 * (tempF > 75 ? 1.5 : tempF < 45 ? 0.75 : 1) * (grade > 0.08 ? 1.3 : 1), 0, pack(S).water);
  S.food = clamp(S.food - miles * FOOD_PER_MILE, 0, 40);
  S.moleskin = Math.max(0, (S.moleskin || 0) - miles);
  const rub = 0.55 * (weight(S) / 25) ** 1.5 * (wet > 0.4 ? 1.8 : 1) * (grade < -0.12 ? 1.7 : 1) * (S.moleskin > 0 ? 0.3 : 1);
  S.blisters = clamp(S.blisters + miles * rub, 0, 100);
}
export const fill = (S) => { S.water = pack(S).water; };
export function eat(S, lb, energy) { const got = Math.min(lb, S.food); S.food -= got; S.energy = Math.min(100, S.energy + energy * (lb ? got / lb : 1)); return got > 0; }
export function moleskin(S) { S.blisters = Math.max(0, S.blisters - 40); S.moleskin = 8; }
export function rest(S, amount) { S.blisters = Math.max(0, S.blisters - amount); }
