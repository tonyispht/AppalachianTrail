// The thinking part of the all-trails dashboard, without any drawing: who is online, where they are, and which rows belong to one person.
export const MI = 1609.344;
export const GAMES = [
  { id: 'appalachian', short: 'AT', name: 'Appalachian Trail', color: '#00a888', api: 'https://ai-showcase-api.tonyispht.workers.dev', live: 'https://appalachian-trail.tonyispht.workers.dev', url: 'https://tonyispht.github.io/AppalachianTrail/', flip: 1026.7, ends: ['Springer', 'Katahdin'] },
  { id: 'pct', short: 'PCT', name: 'Pacific Crest Trail', color: '#338ced', api: 'https://pacific-crest-trail.tonyispht.workers.dev', url: 'https://tonyispht.github.io/PCT/', flip: 702.7, ends: ['Mexico', 'Canada'] },
  { id: 'cdt', short: 'CDT', name: 'Continental Divide Trail', color: '#d28e05', api: 'https://continental-divide-trail.tonyispht.workers.dev', url: 'https://tonyispht.github.io/CDT/', flip: 1757.4, ends: ['Mexico', 'Canada'] },
  { id: 'florida', short: 'FT', name: 'Florida Trail', color: '#e76624', api: 'https://florida-trail.tonyispht.workers.dev', url: 'https://tonyispht.github.io/FloridaTrail/', flip: 566.4, ends: ['Big Cypress', 'Fort Pickens'] },
];
export const parse = (t) => { if (t && typeof t === 'object') return t; try { return JSON.parse(t || '{}') || {}; } catch { return {}; } };
const same = (a, b) => String(a || '').trim().slice(0, 20).toLowerCase() === String(b || '').trim().slice(0, 20).toLowerCase();
export const nameless = (n) => !n || /^(anonymous )?hiker$/i.test(String(n).trim());

// The leaderboard keeps miles made; this turns them into a place on the trail (mile 0 = south end).
export function placeOf(total, flip, route, made) {
  const m = Math.max(0, Math.min(total, made || 0));
  if (route === 'sobo') return total - m;
  if (route === 'flip') return m <= total - flip ? flip + m : Math.max(0, flip - (m - (total - flip)));
  return m;
}

// sessions: rows the stats server calls online. live: [{ id, name, s, d, v, st, hm }] from the shared trail. names: Map tag -> trail name from events.
// Joins each live hiker with their session, so nobody is counted twice. What is left over in `live` has no stats: the owner's own game, or stats blocked.
export function joinOnline(sessions, live, names = new Map()) {
  const out = sessions.map((sess) => ({ sess, live: null, name: sess.hiker && !nameless(sess.hiker.name) ? sess.hiker.name : names.get(sess.tag) || '' })), left = [...live];
  const mode = (p) => (p.hm === 2 ? 'peaceful' : p.hm ? 'challenge' : ''), fits = (o, p) => !o.sess.mode || !mode(p) || o.sess.mode === mode(p);
  const pass = (test) => { for (const o of out) { if (o.live) continue; let best = -1, gap = Infinity; left.forEach((p, i) => { const g = Math.abs(p.s / MI - (o.sess.mile || 0)); if (test(o, p, g) && g < gap) { best = i; gap = g; } }); if (best >= 0) o.live = left.splice(best, 1)[0]; } };
  pass((o, p) => o.name && same(o.name, p.name) && fits(o, p));
  pass((o, p) => o.name && same(o.name, p.name));
  pass((o, p, g) => (!o.name || nameless(p.name)) && o.sess.mode && fits(o, p) && g < 1);
  pass((o, p) => !o.name && o.sess.mode && fits(o, p));
  for (const o of out) if (!o.name && o.live && !nameless(o.live.name)) o.name = o.live.name;
  return { online: out, extra: left };
}

// where an online person is: { m, exact } or null when they have not started hiking
export function whereOnline(o, total, flip) {
  if (o.live) return { m: Math.min(total, o.live.s / MI), exact: true };
  const h = o.sess?.hiker; if (!o.sess?.mode) return null;
  if (!(o.sess.mile > 0) && h) return { m: placeOf(total, flip, h.route, h.mile), exact: false };          // the last report says where they really are; made miles only stand in when there is none
  return { m: Math.min(total, o.sess.mile || 0), exact: false };
}

const STATE = { GA: 'Georgia', NC: 'North Carolina', TN: 'Tennessee', VA: 'Virginia', WV: 'West Virginia', MD: 'Maryland', PA: 'Pennsylvania', NJ: 'New Jersey', NY: 'New York', CT: 'Connecticut', MA: 'Massachusetts', VT: 'Vermont', NH: 'New Hampshire', ME: 'Maine', CA: 'California', OR: 'Oregon', WA: 'Washington', NM: 'New Mexico', CO: 'Colorado', WY: 'Wyoming', MT: 'Montana' };
const mi = (v) => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
// words for a mile: state or section, nearest named place, next town in the walking direction, height and coordinates
export function describePlace(T, m, dir = 1) {
  let area = ''; for (const [from, n] of T.states) if (m >= from - 0.001) area = n; else break;
  let near = null; const look = (list, weight) => { for (const [at, n] of list) { const g = Math.abs(at - m); if (!near || g * weight < near.score) near = { n, at, g, score: g * weight }; } };
  look(T.marks, 0.6); look(T.towns, 0.8); look(T.stays, 1);
  const next = dir < 0 ? [...T.towns].reverse().find((t) => t[0] < m - 0.05) : T.towns.find((t) => t[0] > m + 0.05);
  const i = Math.min(T.x.length - 2, Math.floor(m)), k = Math.min(1, (m - i) / (i === T.x.length - 2 ? Math.max(0.01, T.total - i) : 1)), mix = (a) => a[i] + (a[i + 1] - a[i]) * k;
  return { area: STATE[area] || area, near: near ? (near.g < 0.15 ? `at ${near.n}` : `${mi(near.g)} mi ${m > near.at ? 'north' : 'south'} of ${near.n}`) : '', next: next ? `${next[1]}, ${mi(Math.abs(next[0] - m))} mi ahead` : '', ft: Math.round(mix(T.ft)), lat: mix(T.lat), lon: mix(T.lon), x: mix(T.x), y: mix(T.y) };
}

// adds up [{ name, n }] lists of several games
export function addUp(lists) { const m = new Map(); for (const l of lists) for (const r of l || []) m.set(r.name, (m.get(r.name) || 0) + r.n); return [...m].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n); }
export { same };
