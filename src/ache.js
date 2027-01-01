// A sore body, part by part (owner's pick, 2026-12-31). The same file in all four trail games. Pure functions over the saved hike, no imports, so supplies.js can use it.
// S.ache = { k knees, s shoulders, h shins }, each 0 to 100. S.ibuT = hours (absolute) until the ibuprofen wears off, S.ibuN = tablets left.
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), of = (S) => (S.ache && typeof S.ache === 'object' ? S.ache : (S.ache = { k: 0, s: 0, h: 0 }));
export const PARTS = { k: ['🦵', 'Knees'], s: ['🎒', 'Shoulders'], h: ['🦶', 'Shins'] };
const now = (S) => ((S.day || 1) - 1) * 24 + (S.hour || 0);
export const numb = (S) => (S.ibuT || 0) > now(S) && (S.ibuT || 0) - now(S) < 7;
/** miles walked: grade + uphill, lb on the back, poles used, legs 0..1 (trail legs), worn: shoes past their life, run */
export function strain(S, miles, { grade, lb, share = 0, poles, legs, worn, run }) {
  const a = of(S), steep = Math.max(0, -grade - 0.07);
  a.k = cl(a.k + miles * steep * 46 * (lb / 25) ** 1.2 * (poles ? 0.62 : 1) * (worn ? 1.3 : 1) * (run ? 1.7 : 1), 0, 100);
  a.s = cl(a.s + miles * (Math.max(0, lb - 25) * 0.15 + Math.max(0, share - 0.22) * 8), 0, 100);
  a.h = cl(a.h + miles * ((1 - legs) * 0.55 + (run ? 1.3 : 0) + (worn ? 0.35 : 0)), 0, 100);
}
export const worst = (S) => { const a = of(S); let b = 'k'; for (const k of ['s', 'h']) if (a[k] > a[b]) b = k; return [b, a[b]]; };
/** how much slower a sore hiker walks: nothing below 30, 12% at the very worst, less after ibuprofen */
export const slow = (S) => (S.mode === 'peaceful' ? 1 : 1 - 0.0017 * Math.max(0, worst(S)[1] - 30) * (numb(S) ? 0.35 : 1));
/** rest: the same amount that heals the feet */
export function heal(S, amount, part) { const a = of(S); for (const k of part ? [part] : ['k', 's', 'h']) a[k] = Math.max(0, a[k] - amount); }
export const word = (v) => (v < 20 ? 'fine' : v < 45 ? 'a bit sore' : v < 75 ? 'sore' : 'very sore');
export const TABS = 12;
export const canTake = (S) => S.mode !== 'peaceful' && (S.ibuN ?? TABS) > 0 && !numb(S) && worst(S)[1] >= 30;
export function take(S) { S.ibuN = (S.ibuN ?? TABS) - 1; S.ibuT = now(S) + 6; }
