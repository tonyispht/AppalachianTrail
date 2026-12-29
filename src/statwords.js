// Words for what the stats servers keep, for both owner dashboards (the same file in all four trail games).
import { ITEMS } from './gear.js';
const NAMES = {}; for (const i of ITEMS) { const id = i.id || i[0], v = i.variants || i[4]; if (id === 'backpack' || id === 'shelter') for (const q of v) NAMES[id + q[0]] = q[1]; }
export const packName = (v) => (v === 'none' ? 'No backpack' : NAMES['backpack' + v] || v), tentName = (v) => (v === 'none' ? 'No shelter' : NAMES['shelter' + v] || v);
const MARK = { hun: 'Another 100 miles', state: 'New state', sec: 'Finished a section', noro: 'Caught norovirus', bear: 'Bear got the food', selfie: 'First selfie', uke: 'First tune on the ukulele', dixie: 'Met Dixie', zero: 'First zero day', chose: 'Chose a spirit animal', trial: 'Spirit trial done', spirit: 'Unlocked a spirit animal' };
export const markName = (k) => MARK[k] || k;
export const markSaid = (d) => ({ hun: `passed ${d.to || 'another 100 miles'} on foot`, state: `walked into a new state${d.to ? ` (${d.to})` : ''}`, sec: 'finished a section', noro: 'caught norovirus', bear: 'lost food to a bear', selfie: 'took a first selfie', uke: 'played the ukulele for the first time', dixie: 'met Dixie', zero: 'took a first zero day', chose: `chose the ${d.to || 'spirit animal'} as spirit animal`, trial: `finished a spirit trial${d.to ? ` (${d.to})` : ''}`, spirit: `unlocked the spirit animal${d.to ? ` ${d.to}` : ''}` }[d.what] || 'reached a milestone');
// The mile of an event. "at" was sent as 0 for everybody who came back to a saved hike until 2026-12-29; "mile" was always right.
export const mileOf = (d) => { const m = d.mile ?? d.at; return m == null || !Number.isFinite(+m) ? null : Math.round(+m); };
// people who reload or switch apps come back many times: one line for each run of the same hiker, with how often
export function folded(list, who) {
  const out = [], last = new Map(); for (const x of list) { const k = who(x), p = last.get(k); if (x.kind === 'resume' && p && p.kind === 'resume' && p.at - x.at < 12 * 36e5) { p.times = (p.times || 1) + 1; p.first = x.at; continue; } const y = { ...x }; out.push(y); last.set(k, y); } return out;
}
