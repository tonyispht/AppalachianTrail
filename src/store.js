// Keeping the hike safe when the browser's storage is full (all of github.io/~tonyispht shares about 5 MB: four games, map copies, journal photos).
// December 2026: map copies piled up as players walked, the storage filled, and every later save failed without a word: a player at mile 125 kept waking up at mile 113.3.
const keys = (re) => { const o = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (re.test(k)) o.push(k); } return o; };
const MAPS = /^osm\d*:/, ROOM = 600000;                              // characters all the map copies together may use
// map copies are only a convenience: throw away the first ones found until they fit (keep = 0 throws away all of them)
export function trimMaps(keep = ROOM) { try { const l = keys(MAPS); let n = l.reduce((a, k) => a + k.length + (localStorage.getItem(k) || '').length, 0); for (const k of l) { if (n <= keep) break; n -= k.length + (localStorage.getItem(k) || '').length; localStorage.removeItem(k); } } catch { /* no storage */ } }
// write something that matters. When there is no room, make some: map copies first, then the undo copy of a backup, then this trail's oldest photos. false = it could not be kept
export function keep(k, text, photos) {
  const put = () => { try { localStorage.setItem(k, text); return true; } catch { return false; } };
  if (put()) return true; trimMaps(0); if (put()) return true;
  try { localStorage.removeItem('trails-undo'); if (put()) return true; } catch { return false; }
  for (let i = 0; photos && i < 6; i++) { try { const p = JSON.parse(localStorage.getItem(photos) || '{}'), ids = Object.keys(p); if (!ids.length) break; for (const id of ids.slice(0, Math.ceil(ids.length / 2))) delete p[id]; localStorage.setItem(photos, JSON.stringify(p)); } catch { break; } if (put()) return true; }
  return false;
}
