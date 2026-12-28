// The itinerary planner remembers its settings (report PCT-4: they went back to the hike's own every time it was opened). The same file in all four trail games.
// S.plan = { route, start, mpd, zeroEvery }, saved with the hike and gone with a new one. It is a plan on paper: it never changes the hike itself.
import { ROUTES } from './journey.js';
const day = (t) => /^\d{4}-\d\d-\d\d$/.test(t) && !Number.isNaN(Date.parse(t));
export function planOf(S, max) {
  const own = { route: S.route, start: S.start, mpd: S.mpd, zeroEvery: 7 }, p = S.plan; if (!p) return own;
  return { route: ROUTES[p.route] ? p.route : own.route, start: day(p.start) ? p.start : own.start, mpd: p.mpd >= 6 && p.mpd <= max ? +p.mpd : own.mpd, zeroEvery: [0, 7, 10, 14].includes(p.zeroEvery) ? p.zeroEvery : own.zeroEvery };
}
