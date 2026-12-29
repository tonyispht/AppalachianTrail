// The shared trail: other players appear beside you when you are close, wave, and sign the same registers. Worker: worker/trail.js.
// Never connects under ?test (unless ?net=<address>), ?trailer, or while you are visiting somewhere (Trail Days, a followed hiker).
import { PREVIEW } from './util.js';
import { donorKey, patchOn } from './donor.js';
const q = new URLSearchParams(location.search);
export const API = (/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(q.get('net') || '') && q.get('net')) || 'https://appalachian-trail.tonyispht.workers.dev';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* full */ } };
export const EMOTES = [['👋', 'waves'], ['😂', 'laughs'], ['👍', 'gives a thumbs up'], ['🎉', 'cheers'], ['❤️', 'sends some trail love'], ['🥾', 'says “happy trails”'], ['🍫', 'offers you a snack'], ['🐻', 'saw a bear ahead'], ['💧', 'says the next water is good'], ['⛺', 'is heading for the shelter'], ['😴', 'is worn out'], ['🌄', 'points at the view']];
export const wanted = () => get('at-net') !== '0'; export const setWanted = (v) => { put('at-net', v ? '1' : '0'); v ? kick() : stop(); };
export const group = () => get('at-group') || ''; export function setGroup(g) { const c = String(g || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); put('at-group', c.length >= 4 ? c : ''); away = []; send({ t: 'g', g: group() }); return group(); }
export const newGroup = () => setGroup(Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 30]).join(''));
const visitor = () => { let id = get('at-visitor'); if (!/^[A-Za-z0-9-]{16,64}$/.test(id || '')) { id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2); put('at-visitor', id); } return id; };

let ws = null, H = null, wait = 3000, retry = 0, last = 0, sent = '', lookKey = '', myId = '';
export const players = new Map(); export let online = false, down = false, away = [];      // id -> { id, name, s, d, v, st, mate, look, at }; away: friends of your group who are not on now, [{ name, s, d, at }]
// The server drops messages over 9,000 letters, and then the player could see nobody and be seen by nobody. A look that is too long goes out without its finest shapes.
const trim = (look) => { const big = (l) => JSON.stringify(l || 0).length > 7000; if (!big(look)) return look; const { sculpt, ...l } = look; return big(l) ? { ...l, tattoos: [] } : l; };
// who somebody hikes together with travels beside the look (pair.js); older games pass over it
const dress = (m) => (m.pal || m.spirit ? { ...trim(m.look), ...(m.pal ? { pal: m.pal } : {}), ...(m.spirit ? { spirit: m.spirit } : {}) } : trim(m.look)), palOf = (v) => (Array.isArray(v) && /^-?[a-z0-9]{8}$/.test(v[0]) ? [v[0], String(v[1] || '').slice(0, 8)] : null);
const send = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const learn = ([id, name, s, d, v, st, mate, b, o, y, hm, dn], near) => { const p = players.get(id) || { id }; Object.assign(p, { name: String(name).slice(0, 24), s: +s || 0, d: d < 0 ? -1 : 1, v: +v || 0, st: +st || 0, mate: !!mate, dn: !!dn, at: Date.now() }); if (b) Object.assign(p, { b: String(b), o: +o || 0, y: +y || 0 }); if (hm) p.hm = +hm; if (near) p.near = Date.now(); players.set(id, p); return p; };
// H: { ok() may we be online, me() -> { name, look, s, d, v, st }, look(p) -> cleaned look, onEmote(p, k), onChange() }
export function startNet(h) { H = h; if (PREVIEW) document.documentElement.dataset.preview = '1'; kick(); setInterval(tick, 450); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(true); else kick(); }); }
const allowed = () => H && wanted() && !document.hidden && H.ok() && typeof WebSocket !== 'undefined' && (!navigator.webdriver || !!q.get('net'));
function kick() { clearTimeout(retry); retry = 0; if (ws || !allowed()) return; try { ws = new WebSocket(API.replace(/^http/, 'ws') + '/room'); } catch { return again(); }
  ws.onopen = () => { const m = H.me(); wait = 3000; lookKey = JSON.stringify([m.look, m.pal, m.spirit]); if (m.z) return send({ t: 'hi', v: 2, z: m.z, k: get('adminKey') || '', s: Math.round(m.s) }); if (m.b) return send({ t: 'hi', v: 2, b: m.b, k: get('adminKey') || '', dk: donorKey(), name: m.name, s: +m.s.toFixed(1), o: m.o, y: m.y }); send({ t: 'hi', v: 2, name: m.name, look: dress(m), s: Math.round(m.s), d: m.d, g: group(), q: m.q, ...(patchOn() ? { dk: donorKey() } : {}) }); };
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'w') { myId = m.id; online = true; down = false; H.onChange(); } else if (m.t === 'r') { const keep = new Set(m.p.map((p) => p[0])); for (const id of players.keys()) if (!keep.has(id)) players.delete(id); m.p.forEach((p) => learn(p)); H.onChange(); }
    else if (m.t === 'p') m.p.forEach((p) => learn(p, true)); else if (m.t === 'x') { players.delete(m.id); H.onChange(); } else if (m.t === 'm') { away = m.p.map(([name, s, d, ago]) => ({ name: String(name).slice(0, 24), s: +s || 0, d: d < 0 ? -1 : 1, at: Date.now() - (+ago || 0) * 1000 })); H.onChange(); } else if (m.t === 'l') { const p = players.get(m.id); if (p) { p.look = H.look(m.look); p.pal = palOf(m.look?.pal); p.spirit = /^[a-z]{2,12}$/.test(m.look?.spirit || '') ? m.look.spirit : ''; } } else if (m.t === 'a') { const p = players.get(m.id); if (p?.b) H.onAct(p, m.k); } else if (m.t === 'no') H.onNo(); else if (m.t === 'nozoo') H.onNoZoo(); else if (m.t === 'sx') H.onSay(null, String(m.x).slice(0, 200)); else if (m.t === 's') { const p = players.get(m.id); H.onSay(p || { me: true, id: m.id }, Array.from(String(m.x)).slice(0, 80).join(''), m.m, p ? false : m.id === myId); } else if (m.t === 'e') { const p = players.get(m.id); if (p && EMOTES[m.k]) H.onEmote(p, m.k); } };
  ws.onclose = () => { ws = null; down = !online; online = false; players.clear(); H.onChange(); again(); }; ws.onerror = () => { try { ws?.close(); } catch { /* closing */ } }; }
function again() { clearTimeout(retry); wait = Math.min(120000, wait * 1.8); retry = setTimeout(kick, wait); }
function stop() { clearTimeout(retry); retry = 0; const w = ws; ws = null; online = false; players.clear(); if (w) { w.onclose = null; w.close(1000); } H?.onChange(); }
function tick() {
  if (ws && !allowed()) return stop(); if (!ws) { if (allowed() && !retry) kick(); return; } if (!online) return; const m = H.me(), k = JSON.stringify([m.look, m.pal, m.spirit]), now = Date.now();
  if (m.z) { const p = m.z + '|' + Math.round(m.s / 20); if ((p !== sent && now - last > 900) || now - last > 18000) { sent = p; last = now; send({ t: 'p', f: m.z, s: Math.round(m.s), d: 1 }); } return; }
  if (m.b) { const p = `${m.s.toFixed(1)}|${m.o.toFixed(1)}|${m.y.toFixed(1)}|${m.air ? m.v.toFixed(1) : m.v > 0.1 ? 1 : 0}|${m.st}`; if ((p !== sent && now - last > (players.size ? 420 : 4000)) || now - last > 18000) { sent = p; last = now; send({ t: 'p', s: +m.s.toFixed(1), d: 1, v: +m.v.toFixed(2), st: m.st, o: +m.o.toFixed(1), y: +m.y.toFixed(2) }); } return; }
  if (k !== lookKey) { lookKey = k; send({ t: 'look', name: m.name, look: dress(m) }); }
  const p = `${Math.round(m.s / 2)}|${m.d}|${m.v > 0 ? 1 : 0}|${m.st}|${m.q}`; if ((p !== sent && now - last > (m.pal ? 1100 : players.size ? 2500 : 10000)) || now - last > 25000) { sent = p; last = now; send({ t: 'p', s: Math.round(m.s), d: m.d, v: +m.v.toFixed(2), st: m.st, q: m.q }); }
}
export const askLook = (id) => send({ t: 'need', id }), emote = (k) => send({ t: 'e', k }), poke = () => { retry = 0; kick(); }, act = (k) => send({ t: 'a', k }), me = () => myId, pets = (l) => send({ t: 'zoo', k: get('adminKey') || '', l }), petAct = (n, k) => send({ t: 'za', n, k }), say = (x) => send({ t: 's', x }), report = (m) => send({ t: 'rep', m }), rejoin = () => { stop(); wait = 3000; kick(); };      // rejoin: come back as somebody else, so nobody can link the hiker with the animal

/* ---------- the registers ---------- */
const call = async (o, qs = '') => { const r = await fetch(`${API}/log${qs}`, o); return r.json(); };
export const readLog = (m) => call({}, `?m=${m}`), signLog = (m, name, text) => call({ method: 'POST', body: JSON.stringify({ m, name, text, who: visitor() }) }), reportLog = (id) => call({ method: 'POST', body: JSON.stringify({ report: id, who: visitor() }) }), eraseLog = (id) => call({ method: 'DELETE', headers: { Authorization: 'Bearer ' + (get('adminKey') || '') }, body: JSON.stringify({ id }) });
export const chatReports = async (body) => { const r = await fetch(`${API}/chat`, { headers: { Authorization: 'Bearer ' + (get('adminKey') || '') }, ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}) }); return r.json(); };      // owner only
export const hearing = () => get('at-chat') !== '0', setHearing = (v) => put('at-chat', v ? '1' : '0');
export const isOwner = () => !!get('adminKey');
