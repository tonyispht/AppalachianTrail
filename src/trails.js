// The "Choose your trail" screen, the same file in every trail game (Appalachian Trail, PCT, CDT, Florida Trail). All four live on one web address, so each
// game can read the others' saved hikes from localStorage: that is how a card knows how far you are, and how your one hiker walks them all (myhiker.js).
import { file } from './util.js';

export const TRAILS = [
  { id: 'at', repo: 'AppalachianTrail', name: 'Appalachian Trail', miles: 2197.9, from: 'Georgia', to: 'Maine', hf: 1026.7, crown: 1, c: '#a9cf7e',
    say: 'The green tunnel. Fourteen states of steep little climbs, misty balds and lean-to shelters, and a trail town every few days.', fx: ['2,197.9 miles', '14 states', 'High point 6,643 ft', '280 shelters'] },
  { id: 'pct', repo: 'PCT', name: 'Pacific Crest Trail', miles: 2655.8, from: 'Mexico', to: 'Canada', hf: 702.7, crown: 1, c: '#f0b45e',
    say: 'Seven hundred miles of desert, then the High Sierra, then every volcano in the Cascades. Long climbs, huge views, cold creeks.', fx: ['2,655.8 miles', 'California, Oregon, Washington', 'High point 13,153 ft'] },
  { id: 'cdt', repo: 'CDT', name: 'Continental Divide Trail', miles: 3040.4, from: 'Mexico', to: 'Canada', hf: 1757.4, crown: 1, c: '#7fc4ea',
    say: 'The wild one. New Mexico mesas, Colorado above the trees, Wyoming’s empty basin, geysers, and grizzly country to the end.', fx: ['3,040.4 miles', '5 states', 'High point 14,278 ft', 'Hardest of all'] },
  { id: 'ft', repo: 'FloridaTrail', name: 'Florida Trail', miles: 1111.9, from: 'Big Cypress', to: 'the Gulf', hf: 0, crown: 0, c: '#ffcf8a',
    say: 'Flat, warm and wet. Wade the cypress swamps, swim the springs, dodge the alligators, and finish on white sand.', fx: ['1,111.9 miles', 'Florida', 'The winter trail'] }
];
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* full or private */ } };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const byId = (id) => TRAILS.find((t) => t.id === id);

// what is saved for a trail: { name, mile, done (miles of the trail behind you), k (0..1), mode, look } or null
export function hikeOn(id) { try { return progress(id, JSON.parse(get(id + '-hike-v1') || 'null')?.S); } catch { return null; } }
export function progress(id, S) {
  const t = byId(id); if (!t || !S || !(S.hiked > 1)) return null;
  if (S.sec && !S.visit && !S.fest) { const c = S.sec, m = Math.max(0, Math.min(t.miles, S.s / 1609.344)), len = Math.max(1, c.b - c.a), done = Math.max(0, Math.min(len, c.done ? len : S.route === 'sobo' ? c.b - m : m - c.a)); return { name: S.name || 'Your hiker', mile: m, done, k: done / len, sec: c.n || 'a section', route: S.route, mode: S.mode, type: S.type, look: S.look, gear: S.gear, day: S.day }; }      // a section hike (section.js)
  const m = Math.max(0, Math.min(t.miles, S.s / 1609.344)), done = S.route === 'sobo' ? t.miles - m : S.route === 'flip' && t.hf ? (S.leg === 2 ? t.miles - t.hf + Math.max(0, t.hf - m) : Math.max(0, m - t.hf)) : m;
  return { name: S.name || 'Your hiker', mile: m, done, k: done / t.miles, route: S.route, mode: S.mode, type: S.type, look: S.look, gear: S.gear, day: S.day };
}
const finished = () => { try { return JSON.parse(get('trails-done') || '{}') || {}; } catch { return {}; } };
export function markDone(id, name) { const d = finished(); d[id] ||= { name, at: Date.now() }; put('trails-done', JSON.stringify(d)); }
const isDone = (id) => { if (finished()[id]) return true; const h = hikeOn(id); return !!h && !h.sec && h.k > 0.9998; };
const ROUTE = { nobo: 'northbound', sobo: 'southbound', flip: 'flip-flop' };
function card(t, here) {
  const h = hikeOn(t.id), on = t.id === here, fin = isDone(t.id), pct = h ? Math.max(1, Math.round(h.k * 100)) : 0;
  const prog = h ? `<div class="pg"><i style="width:${pct}%"></i></div><div class="hk">${fin ? '🏁 Finished' : `<b>${esc(h.name)}</b> is at mile ${h.mile.toFixed(1)}, ${ROUTE[h.route] || 'northbound'} · ${pct}%${h.sec ? ` of a section: ${esc(h.sec)}` : ''}`}</div>` : `<div class="hk" style="opacity:.65">${fin ? '🏁 Finished' : 'No hike yet'}</div>`;
  return `<button class="t${on ? ' on' : ''}" data-t="${t.id}" style="--c:${t.c}" aria-label="${esc(t.name)}${on ? ', the trail you are on' : ''}"><div class="art" style="background:url('${file(`assets/trails/${t.id}.jpg`)}') center/cover,linear-gradient(#5f7f96,#31483a)"><b>${esc(t.name)}</b></div>
    <div class="bd"><p>${t.say}</p><div class="fx">${t.fx.map((f) => `<i>${f}</i>`).join('')}</div>${prog}<span class="go">${on ? 'You are here · keep going' : h ? '▶ Continue this hike' : '▶ Hike this trail'}</span></div></button>`;
}

// here: this game's id. save(): store the current hike before leaving. close(): called when the screen closes without leaving.
export function trailMenu({ here, save, close }) {
  document.getElementById('trailsBox')?.remove();
  const el = document.createElement('div'), crown = TRAILS.filter((t) => t.crown), got = crown.filter((t) => isDone(t.id)), walked = crown.reduce((s, t) => s + (hikeOn(t.id)?.done || (isDone(t.id) ? t.miles : 0)), 0), all = crown.reduce((s, t) => s + t.miles, 0);
  el.id = 'trailsBox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Choose your trail');
  el.innerHTML = `<div class="in"><header><h2>Choose your trail</h2><button data-x aria-label="Close">✕</button></header><p class="sub">Your hiker comes with you, and each trail keeps its own hike. Switch whenever you like and pick up exactly where you left off.</p>
    <div class="grid">${TRAILS.map((t) => card(t, here)).join('')}</div>
    <div class="crown">👑 <b>The Triple Crown:</b> finish the Appalachian Trail, the Pacific Crest Trail and the Continental Divide Trail, ${Math.round(all).toLocaleString()} miles in all. ${got.length === 3 ? '<b>You have done it. You are a Triple Crowner.</b>' : `You have finished ${got.length} of 3 and walked ${Math.round(walked).toLocaleString()} of those miles.`}</div></div>`;
  const shut = () => { el.remove(); removeEventListener('keydown', key, true); close?.(); };
  const key = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); shut(); } };
  addEventListener('keydown', key, true);
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-x]')) return shut();
    const b = e.target.closest('[data-t]'); if (!b) return; const id = b.dataset.t; if (id === here) return shut();
    const t = byId(id); try { save?.(); } catch { /* it saves itself every few seconds too */ }
const go = b.querySelector('.go'), url = `${location.hostname === 'tonyispht.github.io' ? '' : 'https://tonyispht.github.io'}/${t.repo}/`; go.textContent = `Off to the ${t.name}…`;
    // a trail whose page is not switched on yet says so instead of leading to an error page; offline, the saved copy opens as usual
    const leave = () => { location.href = url; }; if (!url.startsWith('/')) return leave();
    const c = new AbortController(), slow = setTimeout(() => c.abort(), 4000); fetch(url, { method: 'HEAD', signal: c.signal }).then((r) => { if (r.status === 404) go.textContent = '🚧 Opening soon'; else leave(); }).catch(leave).finally(() => clearTimeout(slow));
  });
  document.body.appendChild(el); el.querySelector('.t.on')?.focus({ preventScroll: true });
}
