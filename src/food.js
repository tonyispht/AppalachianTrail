// What is in the food bag: real trail food, cooked or cold-soaked, and the stove fuel it takes. Pure rules over the saved hike; nothing here belongs to one trail.
// S.food (pounds) is still the truth about how much there is. S.pantry = { id: how many } says what it is; what the list does not name is "odds and ends".
// tidy() keeps the two in step, so everything that adds or takes pounds elsewhere (towns, mail drops, mice, bears) goes on working without knowing about the list.
import * as Gear from './gear.js';
import * as U from './supplies.js';

// lb and k (kcal) are per serving; fuel = percent of a small canister to boil for it; cold = what it is like without a stove; t = when hikers eat it
export const FOODS = {
  oatmeal: { n: '🥣 Two oatmeal packets', lb: 0.19, k: 320, cost: 1, fuel: 5, hrs: 0.3, t: 'b', g: 'breakfast', say: 'Hot maple oatmeal, straight out of the pot.', cold: 'Cold-soaked oats. Filling, if you do not look at them.' },
  poptarts: { n: '🍓 Toaster pastries', lb: 0.22, k: 400, cost: 1, hrs: 0.1, t: 'bs', g: 'snack', say: 'Two frosted strawberry pastries, only slightly crushed.' },
  honeybun: { n: '🍯 Honey bun', lb: 0.29, k: 580, cost: 2, hrs: 0.1, t: 'bs', g: 'breakfast', say: 'A honey bun the size of your face. Breakfast of champions.' },
  granola: { n: '🥛 Granola and powdered milk', lb: 0.27, k: 520, cost: 2, hrs: 0.2, t: 'b', g: 'breakfast', say: 'Granola and powdered milk with cold water. Crunchy, then not crunchy.' },
  pbwrap: { n: '🥜 Peanut butter tortilla', lb: 0.29, k: 640, cost: 2, hrs: 0.2, t: 'lbs', g: 'lunch', say: 'Peanut butter and honey in a tortilla. You lick the spoon, then the knife.' },
  tuna: { n: '🐟 Tuna wrap', lb: 0.34, k: 420, cost: 3, hrs: 0.25, t: 'l', g: 'lunch', say: 'A tuna packet in a tortilla with a mayo sachet and crushed chips. Restaurant quality, out here.' },
  salami: { n: '🧀 Salami and cheese wrap', lb: 0.39, k: 720, cost: 4, hrs: 0.25, t: 'l', g: 'lunch', say: 'Hard cheese, salami and hot sauce in a tortilla. The cheese has been to three states.' },
  ramen: { n: '🍜 Ramen', lb: 0.2, k: 380, cost: 1, fuel: 7, hrs: 0.35, t: 'ld', g: 'lunch', say: 'Hot ramen, salty and perfect. You drink the broth.', cold: 'Cold-soaked ramen. It is food, in the way that wet string is food.' },
  bomb: { n: '💣 Ramen bomb', lb: 0.45, k: 810, cost: 3, fuel: 9, hrs: 0.5, t: 'd', g: 'dinner', say: 'Ramen, instant mashed potatoes and a chunk of summer sausage in one pot. The famous ramen bomb. You may never move again.', cold: 'A cold ramen bomb sets like cement. You eat it anyway.' },
  rice: { n: '🍚 Cheesy rice side with olive oil', lb: 0.38, k: 700, cost: 2, fuel: 10, hrs: 0.6, t: 'd', g: 'dinner', say: 'Cheddar broccoli rice with a glug of olive oil, scraped clean to the bottom of the pot.', cold: 'The rice never did go soft. Crunchy cheddar broccoli gravel.' },
  mac: { n: '🧀 Mac and cheese', lb: 0.46, k: 770, cost: 2, fuel: 11, hrs: 0.6, t: 'd', g: 'dinner', say: 'A whole box of mac and cheese, serves three. Serves one.', cold: 'Cold-soaked macaroni in orange water. Morale drops.' },
  meal: { n: '🍛 Freeze-dried dinner', lb: 0.35, k: 680, cost: 11, fuel: 7, hrs: 0.45, t: 'd', g: 'dinner', say: 'Boiling water in the pouch, ten long minutes, then chili mac. Nothing to wash up.', cold: 'It takes cold water an hour to do what hot water does in ten minutes. Chewy.' },
  couscous: { n: '🫒 Couscous, olive oil and tuna', lb: 0.37, k: 690, cost: 3, hrs: 0.5, t: 'dl', g: 'dinner', say: 'Couscous soaked in the pot with olive oil and a tuna packet. Good cold, which is the whole point.' },
  bar: { n: '🍫 Candy bar', lb: 0.12, k: 260, cost: 2, hrs: 0.05, t: 's', g: 'candy', say: 'Gone in three bites.' },
  mix: { n: '🥜 Trail mix', lb: 0.22, k: 540, cost: 2, hrs: 0.1, t: 's', g: 'snack', say: 'You eat the chocolate first. Everybody does.' },
  gummies: { n: '🐻 Gummy bears', lb: 0.2, k: 300, cost: 2, hrs: 0.05, t: 's', g: 'candy', say: 'The only bears that are supposed to be in the food bag.' },
  jerky: { n: '🥩 Beef jerky', lb: 0.17, k: 230, cost: 6, hrs: 0.1, t: 's', g: 'snack', say: 'Salt, smoke and a sore jaw.' }
};
export const ODDS = 0.15, KCAL = 1900;
const EXTRA = {
  coffee: { n: '☕ Make coffee', lb: 0.03, k: 0, e: 6, fuel: 4, hrs: 0.25, g: 'coffee', say: 'You boil a cup and wrap your hands round it. Instant coffee never tasted this good.', cold: 'Cold instant coffee, shaken in a water bottle. Not great, but it wakes you up.' },
  odds: { n: '🥜 Odds and ends from the bottom of the bag', lb: ODDS, k: 285, hrs: 0.1, g: 'snack', say: 'Half a bar, some crumbs and a cheese stick of unknown age.' }
};
const DAY = ['oatmeal', 'bar', 'pbwrap', 'mix', 'ramen', 'rice', 'poptarts', 'tuna', 'bar', 'mac', 'gummies', 'salami', 'couscous', 'honeybun', 'jerky', 'bomb'];
export const foodOf = (k) => FOODS[k] || EXTRA[k];
const real = (S) => S.mode !== 'peaceful';
export const pantryLb = (S) => Object.entries(S.pantry || {}).reduce((a, [k, n]) => a + (FOODS[k]?.lb || 0) * n, 0);
export const loose = (S) => Math.max(0, S.food - pantryLb(S));          // pounds that are nothing in particular
// fills the list with an ordinary mix, up to lb pounds
export function stock(S, lb) { const p = (S.pantry ||= {}); for (let i = S.pantryAt || 0, miss = 0; miss < DAY.length; i++) { const k = DAY[i % DAY.length]; S.pantryAt = (i + 1) % DAY.length; if (FOODS[k].lb > lb) { miss++; continue; } miss = 0; p[k] = (p[k] || 0) + 1; lb -= FOODS[k].lb; } }
export function tidy(S) {
  const p = (S.pantry ||= {}); for (const k in p) if (!FOODS[k] || !(p[k] > 0)) delete p[k];
  let over = pantryLb(S) - S.food; for (let i = 0; over > 0.02 && i < 400; i++) { const k = Object.keys(p).sort((a, b) => p[b] - p[a])[0]; if (!k) break; over -= FOODS[k].lb; if (!--p[k]) delete p[k]; }
  if (loose(S) > 1.2) stock(S, loose(S) - 0.3);
}

/* ---------- the stove ---------- */
// null = it will light; otherwise why not
export function noFlame(S, wet = 0) {
  if (!Gear.has(S, 'stove')) return 'no stove';
  if (!real(S)) return null; const v = S.gear.stove.v;
  if (v === 'wood') return wet > 0.35 ? 'every stick is wet' : null;
  return (S.fuel ?? 100) > 0.5 ? null : 'out of fuel';
}
export function burn(S, pct, tempF = 60) { if (real(S) && S.gear?.stove?.v !== 'wood') S.fuel = Math.max(0, (S.fuel ?? 100) - pct * (tempF < 25 ? 1.6 : 1)); }
export const fuelWord = (S) => (!Gear.has(S, 'stove') ? 'no stove' : S.gear.stove.v === 'wood' ? 'sticks, wherever there are dry ones' : `${Math.ceil(S.fuel ?? 100)}% · about ${Math.floor((S.fuel ?? 100) / 9)} hot dinners`);

// cook or cold soak: the player's choice at every stop (AT-39). Soaked food has been softening in a jar while you walked: no fuel, no waiting, but less comfort than a hot meal.
// Without a stove you always soak. Out of fuel or with wet sticks it was not planned, so it takes longer.
export const soaking = (S) => !!S.soak || !Gear.has(S, 'stove');
export const soakRow = (S) => (Gear.has(S, 'stove') ? [{ k: 'soak', label: S.soak ? '🧊 Cold soaking (tap to cook)' : '🔥 Cooking (tap to cold soak)' }] : []);
export const flipSoak = (S) => { S.soak = S.soak ? 0 : 1; return S.soak ? 'Cold soaking: no fuel and a shorter stop. A hot meal picks you up more.' : 'Stove out. Hot food takes longer and burns fuel, but it picks you up more.'; };

/* ---------- eating ---------- */
// what to offer at this hour: [{ k, label, off }], the fitting things first
export function table(S, hour) {
  tidy(S); const slot = hour > 4 && hour < 10.5 ? 'b' : hour >= 10.5 && hour < 16 ? 'l' : hour >= 16 && hour < 21 ? 'd' : 's', p = S.pantry, all = real(S) ? Object.keys(p) : Object.keys(FOODS);
  const rank = (k) => (FOODS[k].t.includes(slot) ? 0 : FOODS[k].t.includes('s') ? 1 : 2), L = all.sort((a, b) => rank(a) - rank(b) || FOODS[b].k - FOODS[a].k), fit = L.filter((k) => !rank(k)).slice(0, 6), more = L.filter((k) => rank(k)).slice(0, Math.max(2, 7 - fit.length));
  const row = (k) => ({ k, label: `${FOODS[k].n}${real(S) ? ` ×${p[k]}` : ''}${FOODS[k].fuel ? (soaking(S) ? ' 🧊' : ' 🔥') : ''}`, off: false });
  return [...fit.map(row), { k: 'coffee', label: EXTRA.coffee.n, off: real(S) && S.food < 0.03 }, ...more.map(row), ...(real(S) && loose(S) >= ODDS ? [{ k: 'odds', label: EXTRA.odds.n, off: false }] : [])];
}
// eats one; returns { hrs, gut, say, hot, meal } or null when there is none
export function eatFood(S, k, { wet = 0, temp = 60 } = {}) {
  const f = foodOf(k); if (!f) return null; tidy(S); if (real(S) && (FOODS[k] ? !(S.pantry[k] > 0) : S.food < f.lb - 0.001)) return null;
  const soak = !!f.fuel && soaking(S), why = f.fuel && !soak ? noFlame(S, wet) : null, hot = !!f.fuel && !why && !soak;
  if (real(S) && FOODS[k] && !--S.pantry[k]) delete S.pantry[k];
  U.eat(S, f.lb, (f.e ?? f.k / 34) * (soak ? 0.8 : f.fuel && !hot ? 0.65 : 1)); if (real(S) && f.k) S.bonusKcal = (S.bonusKcal || 0) + f.k - f.lb * KCAL;          // rich food fills you better than its weight says
  if (hot) burn(S, f.fuel, temp);
  const nice = S.spoon && f.fuel && k !== 'coffee' && Math.random() < 0.25 ? ' It tastes better off a spoon somebody carved for you.' : '';
  return { hrs: soak ? Math.min(f.hrs, 0.2) : f.hrs + (f.fuel && !hot ? 0.3 : 0), gut: f.g, hot, meal: !!FOODS[k] && !/^s$/.test(f.t), say: (f.fuel && !hot ? `${f.cold}${soak ? '' : ` (${why[0].toUpperCase()}${why.slice(1)}.)`}` : f.say) + nice };
}
export const buy = (S, k) => { (S.pantry ||= {})[k] = (S.pantry[k] || 0) + 1; S.food += FOODS[k].lb; };
