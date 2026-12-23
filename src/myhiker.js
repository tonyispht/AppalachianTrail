// One hiker for all four trails, the same file in every trail game. The games live on one web address, so the hiker you make in one is kept in
// localStorage['trails-hiker'] = { look, name, from (trail id), t (when) } and every other game puts it on when it opens.
// A hike remembers which version it wears (S.lookT). S.ownHiker = 1 means the player asked for a different hiker on this trail only.
import { TRAILS } from './trails.js';
import { modernise, defaultLook } from './people/looks.js';

const KEY = 'trails-hiker', get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const put = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* full or private */ } };
const clean = (l) => { const L = modernise(JSON.parse(JSON.stringify(l))); L.pack ||= {}; L.tattoos ||= []; return L; };
const whole = (l) => !!(l && l.top && l.bottom && l.hair && l.shoes);
// what makes a hiker yours. Size is left out: it follows the miles in a Real Hike
const mark = (l) => { const { size, pack, tattoos, fx, ...r } = clean(l); return JSON.stringify([Object.keys(r).sort().map((k) => [k, r[k]]), tattoos, fx || {}, pack]); };
const FACE = (l) => [l.sex, l.age, l.skin, l.hair.style, l.hair.color, l.top.kind, l.top.color, l.bottom.kind].join();
const plain = (l) => { try { return FACE(clean(l)) === FACE(clean(defaultLook())); } catch { return true; } };
export const sameLook = (a, b) => { try { return mark(a) === mark(b); } catch { return false; } };

export function sharedHiker() { const r = get(KEY); return r && whole(r.look) ? { ...r, trail: TRAILS.find((t) => t.id === r.from)?.name || 'other trail' } : null; }
// the first time: the hiker people already made, from the hike with the most miles
function seed(S, here) {
  let b = null; for (const t of TRAILS) { const h = t.id === here ? S : get(t.id + '-hike-v1')?.S; if (whole(h?.look) && !plain(h.look) && (!b || (h.hiked || 0) > b.hiked)) b = { look: clean(h.look), name: h.name || '', from: t.id, hiked: h.hiked || 0 }; }
  if (!b) return null; delete b.hiked; b.t = 1; put(b); return b;
}
// keep this hiker for every trail
export function shareHiker(S, here) { if (S.ownHiker || !whole(S.look)) return; S.lookT = Math.max(Date.now(), (S.lookT || 0) + 1); put({ look: clean(S.look), name: S.name || sharedHiker()?.name || '', from: here, t: S.lookT }); }
export function shareName(S) { const r = get(KEY); if (r && !S.ownHiker && S.name) put({ ...r, name: S.name }); }
// put on the newest hiker, if there is one. True when the look changed
export function wearHiker(S, here) {
  const r = sharedHiker() || seed(S, here); if (!r || S.ownHiker || r.t <= (S.lookT || 0)) return false;
  S.lookT = r.t; if (S.look && sameLook(S.look, r.look)) return false;
  if (r.t === 1 && S.hiked > 1 && whole(S.look) && !plain(S.look)) return false;      // two different hikers from before they were shared: each keeps its own until you make a change
  S.look = clean(r.look); if (S.bw) S.bwShown = S.bw; return true;
}
