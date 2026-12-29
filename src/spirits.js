// Spirit animals: who they are, what each one asks of you, and where that is kept (the same file in all four trail games; owner's wish, 2026-12-29).
// You choose one with your hiker. Its trials count from that day on, over all four trails together, and each animal keeps its own count if you change your mind.
// All trials done = you may walk the trail as that animal, on your own hike, at your own hiking speed.
// Only animals that live in the menagerie of all four games may be here. Kept in localStorage['trails-spirit'] = { k: chosen, on: walking as it, t: when changed, a: { kind: { at, n: { counter: amount }, d: { trial: when }, u: when unlocked } } }.
const KEY = 'trails-spirit';
// counters (added up in spirit.js). u: how an amount is written; w: how it is said on the card
const mi = (v) => `${v < 10 && v % 1 ? v.toFixed(1) : Math.floor(v)} mi`, n = (v) => String(Math.floor(v)), min = (v) => `${v < 10 && v % 1 ? v.toFixed(1) : Math.floor(v)} min`, ft = (v) => `${Math.floor(v).toLocaleString('en-US')} ft`;
export const UNIT = { mi, night: mi, dawn: mi, dusk: mi, rain: mi, fog: mi, cold: mi, hot: mi, heavy: mi, light: mi, fresh: mi, run: mi, steep: mi, wild: mi, up: ft, still: min, hush: min };
export const amount = (c, v) => (UNIT[c] || n)(v);
// [counter, how much, icon, name, what to do]. The last one opens when all others are done.
export const SPIRITS = {
  bear: { n: 'Black Bear', e: '🐻', c: '#d9954a', v: 'Strength', say: 'The bear carries much and hurries little.', t: [
    ['mi', 100, '🥾', 'The long haul', 'Walk 100 miles'], ['up', 20000, '⛰️', 'Mountain shoulders', 'Climb 20,000 ft'], ['heavy', 30, '🎒', 'A bear of a load', 'Walk 30 miles with 30 lb or more on your back'], ['meals', 25, '🍲', 'Always hungry', 'Eat 25 meals at camps and shelters'],
    ['nights', 15, '🌙', 'A good den', 'Sleep out 15 nights'], ['wild', 5, '🌿', 'Through the brush', 'Walk 5 miles off the trail'], ['cold', 12, '❄️', 'Thick fur', 'Walk 12 miles below 45°F'], ['fills', 15, '💧', 'Stream side', 'Fill your bottles 15 times'],
    ['day15', 3, '👣', 'Big strides', 'Walk 15 miles in one day, three times'], ['dawn', 10, '🌅', 'Up with the light', 'Walk 10 miles around sunrise'], ['zero', 2, '🛋️', 'Winter sleep', 'Take 2 zero days'], ['heavy', 10, '🐾', 'The bear walk', 'Walk 10 more miles with 30 lb or more']] },
  buck: { n: 'Stag', e: '🦌', c: '#e6cf8f', v: 'Grace', say: 'The stag is gone before you are sure you saw it.', t: [
    ['mi', 100, '🥾', 'A long, light step', 'Walk 100 miles'], ['dawn', 20, '🌅', 'First light', 'Walk 20 miles around sunrise'], ['dusk', 20, '🌇', 'Last light', 'Walk 20 miles around sunset'], ['light', 30, '🪶', 'Nothing extra', 'Walk 30 miles with 20 lb or less on your back'],
    ['fresh', 40, '💚', 'Never worn out', 'Walk 40 miles with your energy above 70'], ['steep', 8, '📐', 'Sure feet', 'Walk 8 miles of steep climbs'], ['run', 10, '🏃', 'Bounding', 'Run 10 miles'], ['fog', 4, '🌫️', 'In the mist', 'Walk 4 miles in fog'],
    ['shelters', 15, '🛖', 'Quiet visitor', 'Reach 15 new shelters or camps'], ['photos', 8, '📷', 'Seen once', 'Put 8 photos in your journal'], ['camp', 6, '⛺', 'A bed of leaves', 'Sleep 6 nights at a camp of your own'], ['dawn', 6, '🐾', 'The stag walk', 'Walk 6 more miles around sunrise']] },
  coyote: { n: 'Coyote', e: '🐺', c: '#c79bea', v: 'Cunning', say: 'The coyote laughs, and then it finds another way.', t: [
    ['mi', 110, '🥾', 'Always moving', 'Walk 110 miles'], ['night', 15, '🌙', 'Night trot', 'Walk 15 miles in the dark'], ['wild', 7, '🌿', 'No path needed', 'Walk 7 miles off the trail'], ['tunes', 10, '🎵', 'Song dog', 'Play the ukulele 10 times'],
    ['towns', 5, '🏘️', 'Edge of town', 'Visit 5 towns'], ['rain', 8, '🌧️', 'Wet fur', 'Walk 8 miles in the rain'], ['camp', 8, '⛺', 'Under the moon', 'Sleep 8 nights at a camp of your own'], ['run', 15, '🏃', 'The chase', 'Run 15 miles'],
    ['hot', 10, '☀️', 'Tongue out', 'Walk 10 miles above 75°F'], ['seen', 7, '👀', 'Knows the neighbours', 'Spot 7 kinds of wild animals'], ['dusk', 12, '🌇', 'The hour of tricks', 'Walk 12 miles around sunset'], ['night', 6, '🐾', 'The coyote walk', 'Walk 6 more miles in the dark']] },
  fox: { n: 'Red Fox', e: '🦊', c: '#ff8a3c', v: 'Wit', say: 'The fox takes the quiet way and arrives first.', t: [
    ['mi', 90, '🥾', 'Soft paws', 'Walk 90 miles'], ['dusk', 25, '🌇', 'Between day and night', 'Walk 25 miles around sunset'], ['dawn', 10, '🌅', 'Home before sunrise', 'Walk 10 miles around sunrise'], ['light', 25, '🪶', 'Travel light', 'Walk 25 miles with 20 lb or less on your back'],
    ['wild', 6, '🌿', 'Own ways', 'Walk 6 miles off the trail'], ['picnics', 6, '🥪', 'A stolen bite', 'Eat 6 meals beside the trail'], ['selfies', 5, '🤳', 'A handsome face', 'Take 5 selfies'], ['seen', 8, '👀', 'Sharp ears', 'Spot 8 kinds of wild animals'],
    ['night', 8, '🌙', 'Eyes that shine', 'Walk 8 miles in the dark'], ['rain', 6, '🌧️', 'A wet tail', 'Walk 6 miles in the rain'], ['camp', 6, '⛺', 'The burrow', 'Sleep 6 nights at a camp of your own'], ['dusk', 5, '🐾', 'The fox walk', 'Walk 5 more miles around sunset']] },
  bobcat: { n: 'Bobcat', e: '🐆', c: '#f0bd7e', v: 'Patience', say: 'The bobcat waits, and the woods forget it is there.', t: [
    ['mi', 90, '🥾', 'Alone and content', 'Walk 90 miles'], ['still', 10, '🧘', 'Not a whisker', 'Stand still on the trail for 10 minutes in all'], ['night', 20, '🌙', 'Slit eyes', 'Walk 20 miles in the dark'], ['wild', 8, '🌿', 'Where nobody goes', 'Walk 8 miles off the trail'],
    ['cold', 12, '❄️', 'Tufted ears', 'Walk 12 miles below 45°F'], ['camp', 10, '⛺', 'A ledge of its own', 'Sleep 10 nights at a camp of your own'], ['steep', 8, '📐', 'The high rocks', 'Walk 8 miles of steep climbs'], ['fresh', 30, '💚', 'Never in a hurry', 'Walk 30 miles with your energy above 70'],
    ['early', 5, '⏰', 'Before the birds', 'Set out before sunrise on 5 days'], ['seen', 6, '👀', 'The watcher', 'Spot 6 kinds of wild animals'], ['fills', 12, '💧', 'The water hole', 'Fill your bottles 12 times'], ['wild', 3, '🐾', 'The bobcat walk', 'Walk 3 more miles off the trail']] },
  rabbit: { n: 'Cottontail', e: '🐇', c: '#f3c6df', v: 'Quickness', say: 'The rabbit is small, and nobody has caught it yet.', t: [
    ['mi', 80, '🥾', 'Hop by hop', 'Walk 80 miles'], ['run', 30, '🏃', 'Zigzag', 'Run 30 miles'], ['light', 40, '🪶', 'Light on its feet', 'Walk 40 miles with 20 lb or less on your back'], ['dawn', 15, '🌅', 'Dew on the nose', 'Walk 15 miles around sunrise'],
    ['day15', 5, '👣', 'Far for short legs', 'Walk 15 miles in one day, five times'], ['fresh', 40, '💚', 'Full of beans', 'Walk 40 miles with your energy above 70'], ['picnics', 8, '🥪', 'Clover for lunch', 'Eat 8 meals beside the trail'], ['meals', 15, '🍲', 'And second lunch', 'Eat 15 meals at camps and shelters'],
    ['shelters', 12, '🛖', 'Many burrows', 'Reach 12 new shelters or camps'], ['washes', 2, '🧺', 'Clean whiskers', 'Wash your clothes twice'], ['early', 4, '⏰', 'First out of the hole', 'Set out before sunrise on 4 days'], ['run', 5, '🐾', 'The rabbit run', 'Run 5 more miles']] },
  squirrel: { n: 'Gray Squirrel', e: '🐿️', c: '#d6b08c', v: 'Readiness', say: 'The squirrel knows winter is coming. It has a list.', t: [
    ['mi', 80, '🥾', 'Branch to branch', 'Walk 80 miles'], ['meals', 25, '🌰', 'Cheeks full', 'Eat 25 meals at camps and shelters'], ['picnics', 10, '🥪', 'Snack stops', 'Eat 10 meals beside the trail'], ['fills', 20, '💧', 'Always topped up', 'Fill your bottles 20 times'],
    ['photos', 10, '📷', 'A full scrapbook', 'Put 10 photos in your journal'], ['hangs', 3, '🪢', 'Safe in the tree', 'Hang or hide your food well 3 times'], ['shelters', 20, '🛖', 'Knows every tree', 'Reach 20 new shelters or camps'], ['towns', 6, '🏘️', 'Stocking up', 'Visit 6 towns'],
    ['washes', 2, '🧺', 'A tidy tail', 'Wash your clothes twice'], ['nights', 15, '🌙', 'A warm nest', 'Sleep out 15 nights'], ['cold', 8, '❄️', 'Ready for winter', 'Walk 8 miles below 45°F'], ['meals', 5, '🐾', 'The last acorns', 'Eat 5 more meals at camps and shelters']] },
  turkey: { n: 'Wild Turkey', e: '🦃', c: '#e8704e', v: 'Good company', say: 'The turkey never walks alone, and everybody knows it is coming.', t: [
    ['mi', 80, '🥾', 'The proud walk', 'Walk 80 miles'], ['shelters', 25, '🛖', 'Knows everybody', 'Reach 25 new shelters or camps'], ['bunk', 10, '🛏️', 'Room for one more', 'Sleep 10 nights at shelters or trail camps'], ['towns', 8, '🏘️', 'Main Street', 'Visit 8 towns'],
    ['selfies', 8, '🤳', 'Best feathers', 'Take 8 selfies'], ['tunes', 8, '🎵', 'Gobble along', 'Play the ukulele 8 times'], ['meals', 20, '🍲', 'Table for ten', 'Eat 20 meals at camps and shelters'], ['dawn', 12, '🌅', 'Down from the roost', 'Walk 12 miles around sunrise'],
    ['zero', 3, '🛋️', 'No rush at all', 'Take 3 zero days'], ['photos', 8, '📷', 'The family album', 'Put 8 photos in your journal'], ['hot', 10, '☀️', 'Dust bath', 'Walk 10 miles above 75°F'], ['bunk', 3, '🐾', 'The flock', 'Sleep 3 more nights at shelters or trail camps']] },
  eagle: { n: 'Bald Eagle', e: '🦅', c: '#ffd45e', v: 'Vision', say: 'The eagle sees the whole trail at once, and picks one place to land.', t: [
    ['mi', 120, '🥾', 'The long view', 'Walk 120 miles'], ['up', 30000, '⛰️', 'Closer to the sky', 'Climb 30,000 ft'], ['steep', 12, '📐', 'Rising air', 'Walk 12 miles of steep climbs'], ['photos', 15, '📷', 'Eagle eyes', 'Put 15 photos in your journal'],
    ['seen', 8, '👀', 'Nothing gets past', 'Spot 8 kinds of wild animals'], ['dawn', 10, '🌅', 'Golden feathers', 'Walk 10 miles around sunrise'], ['day15', 5, '👣', 'A wide range', 'Walk 15 miles in one day, five times'], ['cold', 10, '❄️', 'Thin air', 'Walk 10 miles below 45°F'],
    ['hot', 10, '☀️', 'High sun', 'Walk 10 miles above 75°F'], ['fills', 12, '💧', 'Over the water', 'Fill your bottles 12 times'], ['camp', 8, '⛺', 'The nest', 'Sleep 8 nights at a camp of your own'], ['up', 3000, '🐾', 'The last ridge', 'Climb 3,000 ft more']] },
  greathorn: { n: 'Great Horned Owl', e: '🦉', c: '#8fa8ff', v: 'Night wisdom', say: 'The owl learned the trail in the dark, so it can never get lost.', t: [
    ['mi', 90, '🥾', 'On silent wings', 'Walk 90 miles'], ['night', 40, '🌙', 'Owner of the night', 'Walk 40 miles in the dark'], ['hush', 8, '🤫', 'Listening', 'Stand still in the dark for 8 minutes in all'], ['dusk', 15, '🌇', 'Waking up', 'Walk 15 miles around sunset'],
    ['early', 5, '⏰', 'Not to bed yet', 'Set out before sunrise on 5 days'], ['cold', 10, '❄️', 'Deep feathers', 'Walk 10 miles below 45°F'], ['fog', 4, '🌫️', 'The grey hour', 'Walk 4 miles in fog'], ['bunk', 6, '🛏️', 'In the rafters', 'Sleep 6 nights at shelters or trail camps'],
    ['camp', 8, '⛺', 'The hollow tree', 'Sleep 8 nights at a camp of your own'], ['seen', 7, '👀', 'A turn of the head', 'Spot 7 kinds of wild animals'], ['rain', 5, '🌧️', 'Patient in the wet', 'Walk 5 miles in the rain'], ['night', 8, '🐾', 'The owl flight', 'Walk 8 more miles in the dark']] },
  raven: { n: 'Raven', e: '🐦‍⬛', c: '#a594ff', v: 'Memory', say: 'The raven forgets no face, no place and no snack.', t: [
    ['mi', 110, '🥾', 'Every mile remembered', 'Walk 110 miles'], ['logs', 6, '✒️', 'Words left behind', 'Sign 6 shelter or camp registers'], ['photos', 20, '📷', 'Shiny things', 'Put 20 photos in your journal'], ['selfies', 8, '🤳', 'Knows its own face', 'Take 8 selfies'],
    ['towns', 5, '🏘️', 'Rooftops', 'Visit 5 towns'], ['fog', 5, '🌫️', 'A voice in the mist', 'Walk 5 miles in fog'], ['rain', 10, '🌧️', 'Black and shining', 'Walk 10 miles in the rain'], ['up', 15000, '⛰️', 'The cliff road', 'Climb 15,000 ft'],
    ['wild', 5, '🌿', 'Secret places', 'Walk 5 miles off the trail'], ['seen', 8, '👀', 'Everybody’s business', 'Spot 8 kinds of wild animals'], ['night', 10, '🌙', 'Night on night', 'Walk 10 miles in the dark'], ['mi', 12, '🐾', 'The raven road', 'Walk 12 more miles']] },
  rattler: { n: 'Rattlesnake', e: '🐍', c: '#b5dd62', v: 'Stillness', say: 'The rattlesnake says it once, politely.', t: [
    ['mi', 80, '🥾', 'Belly to the earth', 'Walk 80 miles'], ['hot', 30, '☀️', 'Warm stone', 'Walk 30 miles above 75°F'], ['still', 15, '🧘', 'Coiled', 'Stand still on the trail for 15 minutes in all'], ['wild', 8, '🌿', 'Under the ferns', 'Walk 8 miles off the trail'],
    ['light', 25, '🪶', 'Nothing to carry', 'Walk 25 miles with 20 lb or less on your back'], ['camp', 10, '⛺', 'Among the rocks', 'Sleep 10 nights at a camp of your own'], ['picnics', 6, '🥪', 'One good meal', 'Eat 6 meals beside the trail'], ['zero', 3, '🛋️', 'Basking', 'Take 3 zero days'],
    ['dusk', 12, '🌇', 'The day’s last heat', 'Walk 12 miles around sunset'], ['fresh', 40, '💚', 'Energy saved', 'Walk 40 miles with your energy above 70'], ['washes', 2, '🧺', 'A new skin', 'Wash your clothes twice'], ['still', 5, '🐾', 'The long wait', 'Stand still for 5 more minutes in all']] }
};
export const LAST = 11;                                     // the trial that opens last
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), num = (v, top) => (Number.isFinite(+v) ? Math.min(top, Math.max(0, +v)) : 0);
/** what somebody else's file, code or device says, made safe */
export function cleanSpirit(v) {
  const o = { k: '', on: 0, t: 0, a: {} }; if (!isObj(v)) return o; if (SPIRITS[v.k]) o.k = v.k; o.t = num(v.t, 4e12);
  for (const k in SPIRITS) { const s = v.a?.[k]; if (!isObj(s)) continue; const r = o.a[k] = { at: num(s.at, 4e12), n: {}, d: {} }; for (const [c, , ,] of SPIRITS[k].t) if (isObj(s.n) && c in s.n) r.n[c] = num(s.n[c], 1e8); if (isObj(s.n) && 'last' in s.n) r.n.last = num(s.n.last, 1e8); for (let i = 0; i <= LAST; i++) if (isObj(s.d) && s.d[i]) r.d[i] = num(s.d[i], 4e12) || 1; if (s.u && Object.keys(r.d).length > LAST) r.u = num(s.u, 4e12) || 1; if (isObj(s.day)) r.day = { k: String(s.day.k || '').slice(0, 24), m: num(s.day.m, 1e4), b: s.day.b ? 1 : 0, e: s.day.e ? 1 : 0 }; if (Array.isArray(s.sk)) r.sk = s.sk.filter((x) => /^[a-z]{2,14}$/.test(x)).slice(0, 80); }
  if (v.on && o.a[o.k]?.u) o.on = 1; return o;
}
/** two devices: whatever was reached on either counts */
export function mergeSpirit(a, b) {
  a = cleanSpirit(a); b = cleanSpirit(b); const o = a.t >= b.t ? { ...a, a: {} } : { ...b, a: {} };
  for (const k in SPIRITS) { const x = a.a[k], y = b.a[k]; if (!x || !y) { if (x || y) o.a[k] = x || y; continue; } const r = o.a[k] = { at: Math.min(x.at || y.at, y.at || x.at), n: { ...x.n }, d: { ...y.d, ...x.d } }; for (const c in y.n) r.n[c] = Math.max(r.n[c] || 0, y.n[c]); if (x.u || y.u) r.u = Math.min(x.u || 4e12, y.u || 4e12); if (x.day || y.day) r.day = x.day || y.day; if (x.sk || y.sk) r.sk = [...new Set([...(x.sk || []), ...(y.sk || [])])]; }
  return cleanSpirit(o);
}
export function readSpirit() { try { return cleanSpirit(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return cleanSpirit(null); } }
export function writeSpirit(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } }
export const SPIRIT_KEY = KEY;
/** choose one (or none: ''); what another animal has already counted stays with it */
export function chooseSpirit(v, k) { if (k && !SPIRITS[k]) return v; if (v.k !== k) { v.k = k; v.on = 0; v.t = Date.now(); if (k) v.a[k] ||= { at: Date.now(), n: {}, d: {} }; } return v; }
export const doneOf = (v, k = v.k) => Object.keys(v.a[k]?.d || {}).length;
export const have = (v, k, i) => { const [c, need] = SPIRITS[k].t[i], s = v.a[k]; return s?.d[i] ? need : Math.min(need, (i === LAST ? s?.n.last : s?.n[c]) || 0); };
/** add to a counter. Gives back the trials this finished: numbers, and 'all' when the animal is won */
export function count(v, c, by) {
  const k = v.k, s = v.a[k], T = SPIRITS[k]?.t; if (!T || !s || s.u || !(by > 0)) return []; const out = [], open = T.every((q, i) => i === LAST || s.d[i]);
  if (open) { if (T[LAST][0] !== c) return out; s.n.last = (s.n.last || 0) + by; if (s.n.last >= T[LAST][1] - 1e-6) { s.d[LAST] = s.u = Date.now(); out.push(LAST, 'all'); } return out; }
  if (!T.some((q, i) => i !== LAST && q[0] === c && !s.d[i])) return out; s.n[c] = (s.n[c] || 0) + by; T.forEach((q, i) => { if (i !== LAST && q[0] === c && !s.d[i] && s.n[c] >= q[1] - 1e-6) { s.d[i] = Date.now(); out.push(i); } }); return out;
}
