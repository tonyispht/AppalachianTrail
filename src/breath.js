// Breath (owner, 2026-12-31): nobody sprints for miles with a pack on. A long run leaves you winded, and you go slowly until you have it back. The same file in all four trail games. Pure numbers.
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const LAST = { 1: 260, 2: 75 }, STAND = 20, WALK = 45, BACK = 0.65;      // seconds a jog and a sprint last on the flat with an ordinary pack; seconds to get it all back
export function makeBreath() {
  let w = 1, out = false;
  return {
    get left() { return w; }, get out() { return out; }, get k() { return out ? 0.62 + 0.3 * cl(w / BACK, 0, 1) : 1; }, reset() { w = 1; out = false; },
    /** effort 0 rest, 0.5 walking, 1 a jog, 2 a sprint; grade uphill +; load = packDrain; legs 0..1; fit = a trained runner. Returns 'out' or 'back' when that happens */
    tick(dt, { effort, grade = 0, load = 1, legs = 0, fit = false }) {
      if (effort >= 1) w -= dt / LAST[effort >= 2 ? 2 : 1] * (1 + 6 * Math.max(0, grade)) * load / (1 + 0.7 * legs) * (fit ? 0.12 : 1); else w += dt / (effort ? WALK : STAND);
      w = cl(w, 0, 1); if (!out && w <= 0) { out = true; return 'out'; } if (out && w >= BACK) { out = false; return 'back'; } return '';
    }
  };
}
