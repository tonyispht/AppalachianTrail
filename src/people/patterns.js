// Patterns for tops and bottoms. Each one is a function of where a texel sits on the body, so a pattern flows round
// torso and limbs without seams. Returns the colour to paint, given the main and second colours.
import { fbm3, vnoise3, hash3, smooth, mix3 } from './noise.js';

// the finer prints of borncloth.js, and the nearest of these for the places that cannot draw them
const NEAR = { 'b-plain': 'none', 'b-stripes': 'stripes', 'b-dots': 'dots', 'b-gingham': 'plaid', 'b-floral': 'floral', 'b-camo': 'camo', 'b-leopard': 'camo', 'b-tiedye': 'tiedye', 'b-lace': 'dots', 'b-tartan': 'plaid' };
export const PATTERNS = { none: 'Plain', stripes: 'Stripes', vstripes: 'Pinstripes', plaid: 'Plaid', camo: 'Camo', tiedye: 'Tie-dye', floral: 'Tropical', dots: 'Dots', block: 'Colour block', grain: 'Wood grain', fade: 'Sun fade', geo: 'Mountains' };
const TAU = Math.PI * 2;
const dark = (c, k = 0.55) => mix3(c, [10, 12, 14], 1 - k);

// u runs across the body, v along it: on the torso (x, -y); on a limb (angle round it, distance along it)
function uv(T, i) {
  const c = T.ch[i];
  if (c <= 1) return [T.x[i] * 9, -T.y[i] * 9, T.x[i], T.y[i]];
  return [Math.atan2(T.sa[i], T.ca[i]) * 0.5 / Math.PI * 3.4, T.s[i] * 9, T.x[i], T.y[i]];
}
export function pattern(kind, T, i, main, acc, M) {
  if (!kind || kind === 'none') return main;
  const [u, v] = uv(T, i), x = T.x[i], y = T.y[i], z = T.z[i], c = T.ch[i];
  switch (kind) {
    case 'stripes': return ((Math.floor(v * 0.62) % 2) + 2) % 2 === 1 ? acc : main;     // wide bands round the body
    case 'vstripes': {                                  // thin lines running along the body
      const w = 0.5 + 0.5 * Math.sin(u * 22); return mix3(main, acc, smooth(0.8, 0.92, w));
    }
    case 'plaid': {
      const a = 0.5 + 0.5 * Math.sin(u * 15), b = 0.5 + 0.5 * Math.sin(v * 15);
      let col = mix3(main, acc, smooth(0.62, 0.75, a) * 0.8);
      col = mix3(col, dark(acc, 0.6), smooth(0.62, 0.75, b) * 0.7);
      return mix3(col, [240, 240, 235], smooth(0.97, 0.995, a) * smooth(0.97, 0.995, b) * 0.4);
    }
    case 'camo': {
      const n = fbm3(x * 17 + 3, y * 17, z * 17, 3), m = fbm3(x * 29, y * 29 + 7, z * 29, 2);
      const mid = mix3(main, acc, 0.5), deep = dark(main, 0.45);
      return n < 0.42 ? deep : n < 0.52 ? main : n < 0.6 ? mid : m > 0.52 ? acc : mid;
    }
    case 'tiedye': {                                    // a swirl out of the chest, three colours
      const cx = c <= 1 ? 0 : x, cy = c <= 1 ? (M ? M.chestY : 1.3) : y;
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const w = 0.5 + 0.5 * Math.sin(r * 55 + a * 3 + fbm3(x * 6, y * 6, z * 6, 2) * 4);
      const third = [255 - main[0] * 0.5 | 0, 255 - main[1] * 0.4 | 0, 255 - acc[2] * 0.4 | 0];
      return mix3(mix3(main, acc, smooth(0.25, 0.75, w)), third, smooth(0.55, 0.95, 0.5 + 0.5 * Math.sin(r * 22 - a * 2)) * 0.5);
    }
    case 'floral': {                                    // big tropical flowers
      const gx = Math.floor(u * 2.2), gy = Math.floor(v * 2.2), h = hash3(gx, gy, 5);
      const fx = u * 2.2 - gx - 0.5 - (h - 0.5) * 0.3, fy = v * 2.2 - gy - 0.5 - (hash3(gx, gy, 9) - 0.5) * 0.3, r = Math.hypot(fx, fy), a = Math.atan2(fy, fx);
      const petal = r < 0.2 + 0.07 * Math.cos(a * 5), leaf = r > 0.24 && r < 0.4 && Math.abs(Math.sin(a * 3 + h * 6)) > 0.88;
      if (r < 0.06) return [250, 215, 80];
      if (petal && h > 0.18) return h > 0.6 ? acc : mix3(acc, [255, 255, 255], 0.55);
      if (leaf) return mix3(main, [40, 120, 70], 0.75);
      return main;
    }
    case 'grain': {                                     // flowing wood-grain lines
      const w = 0.5 + 0.5 * Math.sin(u * 13 + v * 1.2 + fbm3(x * 5, y * 4, z * 5, 3) * 10);
      return mix3(main, acc, smooth(0.42, 0.58, w));
    }
    case 'dots': {
      const gx = Math.floor(u * 3.1), gy = Math.floor(v * 3.1 + (gx % 2) * 0.5), fx = u * 3.1 - gx - 0.5, fy = v * 3.1 + (gx % 2) * 0.5 - gy - 0.5;
      return Math.hypot(fx, fy) < 0.22 ? acc : main;
    }
    case 'block': {                                     // two-tone: forearms and the lower body in the second colour
      if (c === 2 || c === 3) return T.s[i] > (M ? M.elbow - 0.03 : 0.3) ? acc : main;
      if (c >= 4) return acc;
      return y < (M ? M.chestY - 0.02 : 1.3) ? acc : main;
    }
    case 'fade': {                                      // a sun-faded gradient
      const t = c <= 1 ? smooth(M ? M.chestY - 0.18 : 1.1, M ? M.chestY + 0.18 : 1.5, y) : smooth(0.0, 0.5, T.s[i]);
      return mix3(acc, main, c <= 1 ? t : 1 - t);
    }
    case 'geo': {                                       // a ridgeline of triangles
      const w = (u * 2.4) % 1, ridge = Math.abs(w - 0.5) * 2, level = ((v * 0.7) % 1 + 1) % 1;
      return level < 1 - ridge ? acc : main;
    }
  }
  return main;
}
