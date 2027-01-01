// Owner dashboard for all four trail games on one page (all-trails.html). Nothing here is secret: every number comes from the games' own
// stats servers, which check the admin key on each request. Exact positions come from the shared trail (`/room`), joined as the silent
// owner-only watcher the games already have (`z`): it is never shown to players and never counted.
import DATA from './data.json';
import { GAMES, MI, parse, nameless, same, placeOf, joinOnline, whereOnline, describePlace, addUp } from './model.js';
import { lookSummary } from '../telemetry.js';
import { packName, tentName, markName, markSaid, mileOf, folded } from '../statwords.js';

const $ = (s) => document.querySelector(s), get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* full */ } };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = (v) => Math.round(Number(v) || 0).toLocaleString(), join = (a) => a.filter(Boolean).join(' · ');
const dur = (ms) => { const m = Math.round((ms || 0) / 6e4); return m < 1 ? (ms > 0 ? '<1 min' : '0 min') : m < 90 ? `${m} min` : `${(m / 60).toFixed(1)} h`; };
const ago = (t) => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 90 ? 'just now' : s < 5400 ? `${Math.round(s / 60)} min ago` : s < 129600 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} days ago`; };
const when = (t) => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const WORD = { peaceful: 'Peaceful Walk', challenge: 'Real Hike', hiker: 'Hiker', fkt: 'Record attempt (FKT)', nobo: 'Northbound', sobo: 'Southbound', flip: 'Flip-flop', m: 'Male', f: 'Female', other: 'Other', phone: 'Phone', tablet: 'Tablet or handheld', desktop: 'Computer', low: 'Low', med: 'Medium', high: 'High', ultra: 'Ultra', young: 'under 26', adult: '26 to 44', middle: '45 to 61', senior: '62 or older', none: 'None' };
// who donated: hiker ids and trail names by game, from the donor list; somebody online shows it themselves (the patch on their pack)
const DON = { ids: new Set(), names: new Set() }, dkey = (g, n) => `${g.id}:${String(n || '').trim().slice(0, 20).toLowerCase()}`;
const gave = (g, name, cid, live) => !!live?.dn || (!!cid && DON.ids.has(`${g.id}:${cid}`)) || (!nameless(name) && DON.names.has(dkey(g, name))), heart = (...a) => (gave(...a) ? ' <span title="Donated" aria-label="donated">💛</span>' : '');
const nice = (k) => WORD[k] || String(k || '').replace(/[_-]/g, ' ');
const bz = (g) => `<i class="bz" style="--c:${g.color}" aria-hidden="true"></i>`;

let key = '', open = null, span = 'today', zoomed = '', shown = 40, stamp = 0;
const G = GAMES.map((g) => ({ ...g, live: g.live || g.api, T: DATA.trails[g.id], d: null, rows: [], error: '', at: 0, boardAt: 0, busy: false, seen: null, ws: null, linked: false, refused: 0, retry: 0, wait: 4000, players: new Map(), looks: new Map(), people: [], extra: [] }));
const byId = (id) => G.find((g) => g.id === id);

/* ---------- loading ---------- */
const call = async (g, path, o = {}, left = 2) => {      // a server that stumbles (its first request after a pause was cut off) is asked again twice before anything is said; only for reading (2026-12-31)
  const again = async () => { await new Promise((r) => setTimeout(r, left > 1 ? 900 : 2500)); return call(g, path, o, left - 1); }, read = !o.method || o.method === 'GET'; let r;
  try { r = await fetch(`${g.api}/api/admin/${path}`, { ...o, headers: { Authorization: `Bearer ${key}` } }); } catch (e) { if (read && left > 0) return again(); throw e; }
  let b = {}; try { b = await r.json(); } catch { /* not json */ } if (r.status >= 500 && read && left > 0) return again(); if (!r.ok) throw new Error(b.error || `error ${r.status}`); return b;
};
async function load(g, board) {
  if (g.busy) return; g.busy = true;
  try {
    g.d = await call(g, `dashboard?tz=${new Date().getTimezoneOffset()}&site=${g.id}`); g.at = Date.now(); g.error = '';
    if (board || Date.now() - g.boardAt > 115000) { g.rows = (await call(g, 'board')).rows.map((r) => ({ ...r, stats: parse(r.stats) })); g.boardAt = Date.now(); }
  } catch (e) { g.error = /fetch|network|load failed/i.test(e.message) ? 'Could not reach this game’s server.' : `The server answered: ${e.message}`; }
  g.busy = false; stamp = Date.now(); paint(); if (g.d) mail(g);
}
async function pulse(g) {
  try {
    const p = await call(g, `pulse?after=${g.seen ?? 0}&site=${g.id}`), fresh = g.seen !== null && p.visits; g.seen = p.latest;
    if (fresh) ding(p.fresh > 0);
    if (!document.hidden && g.d && p.online !== g.d.online.length && Date.now() - g.at > 15000) load(g);
    if (document.hidden) { g.pulseOnline = p.online; title(); }
  } catch { /* the next full load reports it */ }
}

// reports players sent from inside the game. Asked for on their own, so trouble here never hides the numbers
async function mail(g) {
  if (Date.now() - (g.mailAt || 0) < 25000) return; g.mailAt = Date.now();
  try { const m = await call(g, 'reports'), top = m.rows[0]?.id || 0; if (g.mail && top > g.mailTop) ding(true); g.mail = m; g.mailTop = top; g.mailError = ''; } catch (e) { g.mailError = e.message; }
  reports(); title(); fixes();
}

/* ---------- live positions ---------- */
const tell = (g, m) => { if (g.ws?.readyState === 1) g.ws.send(JSON.stringify(m)); };
function link(g) {
  if (g.ws || document.hidden || Date.now() < g.retry) return;
  let ws; try { ws = new WebSocket(g.live.replace(/^http/, 'ws') + '/room'); } catch { return; }
  g.ws = ws;
  ws.onopen = () => tell(g, { t: 'hi', v: 2, z: 'overview', k: key, s: 0 });
  ws.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    const learn = (p) => { if (p[7]) return; g.players.set(p[0], { id: p[0], name: String(p[1]).slice(0, 24), s: +p[2] || 0, d: p[3] < 0 ? -1 : 1, v: +p[4] || 0, st: +p[5] || 0, hm: +p[10] || g.players.get(p[0])?.hm || 0, dn: p[11] === undefined ? g.players.get(p[0])?.dn || 0 : +p[11] || 0, since: g.players.get(p[0])?.since || Date.now() }); };      // p[7]: the owner's animals
    if (m.t === 'w') { g.linked = true; g.wait = 4000; } else if (m.t === 'no') { g.refused = Date.now(); g.retry = Date.now() + 6e5; ws.close(); }
    else if (m.t === 'r') { const keep = new Set(m.p.map((p) => p[0])); for (const id of g.players.keys()) if (!keep.has(id)) g.players.delete(id); m.p.forEach(learn); } else if (m.t === 'p') m.p.forEach(learn); else if (m.t === 'x') g.players.delete(m.id); else if (m.t === 'l' && m.look) g.looks.set(m.id, m.look); else return;
    soon();
  };
  ws.onclose = () => { if (g.ws !== ws) return; g.ws = null; g.linked = false; g.players.clear(); if (Date.now() > g.retry) { g.retry = Date.now() + g.wait; g.wait = Math.min(120000, g.wait * 1.8); } soon(); };
  ws.onerror = () => { try { ws.close(); } catch { /* closing */ } };
}
const unlink = (g) => { const w = g.ws; g.ws = null; g.linked = false; g.players.clear(); if (w) { w.onclose = null; w.close(1000); } };
// asking to follow somebody makes the server send their steps as they happen; otherwise everyone's place comes about every 20 s
function follow(g, p) { tell(g, { t: 'p', f: p?.id || 'overview', s: Math.round(p?.s || 0), d: 1 }); if (p && !g.looks.has(p.id)) tell(g, { t: 'need', id: p.id }); }
let queued = 0; const soon = () => { queued ||= setTimeout(() => { queued = 0; paint(true); }, 400); };

/* ---------- people ---------- */
function sortOut(g) {
  const names = new Map(); for (const e of g.d?.recent || []) { const n = parse(e.data).name; if (n && !nameless(n) && !names.has(e.tag)) names.set(e.tag, n); }
  g.names = names; const { online, extra } = joinOnline(g.d?.online || [], [...g.players.values()], names);
  const make = (o) => { const live = o.live, sess = o.sess, w = whereOnline(o, g.T.total, g.flip), route = sess?.hiker?.route, dir = live ? live.d : route === 'sobo' ? -1 : 1; return { ...o, g, id: sess ? `o:${g.id}:${sess.sid}` : `l:${g.id}:${live.id}`, name: o.name || (live && !nameless(live.name) ? live.name : ''), w, dir, place: w && describePlace(g.T, w.m, dir) }; };
  g.people = online.map(make); g.extra = extra.map((p) => make({ sess: null, live: p, name: '' }));
}
const label = (p) => p.name || `Unnamed #${p.sess?.tag || p.live?.id.slice(0, 4) || '?'}`;
const modeOf = (p) => (p.live?.hm ? { 1: 'Real Hike', 2: 'Peaceful Walk', 3: 'Record attempt (FKT)' }[p.live.hm] : p.sess?.mode ? nice(p.sess.mode) : '');
const doing = (p) => (!p.w ? 'On the title screen' : !p.live ? '' : p.live.st === 2 ? 'At camp or a shelter' : p.live.v > 0.05 ? `Walking ${p.dir > 0 ? 'north' : 'south'} at ${(p.live.v * 2.23694).toFixed(1)} mph` : 'Standing still');
const rowPlace = (g, r) => r.stats?.pos > 0 || r.stats?.sec ? Math.min(g.T.total, r.stats.pos) : placeOf(g.T.total, g.flip, r.route, r.mile);
const boardOf = (g, name, h) => { const c = g.rows.filter((r) => !nameless(name) && same(r.name, name)); return (h && c.find((r) => r.days === h.days && Math.abs(r.mile - h.mile) < 3 && r.mode === h.mode)) || c.sort((a, b) => b.updated_at - a.updated_at)[0] || null; };

/* ---------- drawing ---------- */
const set = (el, html) => { if (el.__h !== html) { el.__h = html; const a = document.activeElement, k = el.contains(a) && a.dataset?.who; el.innerHTML = html; if (k) el.querySelector(`[data-who="${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); } };
function title() { const n = G.reduce((a, g) => a + (document.hidden ? g.pulseOnline ?? g.people.length : g.people.length), 0); document.title = `${n ? `(${n}) ` : ''}${G.some((g) => g.mail?.open) ? '🐞 ' : ''}All trails dashboard`; return n; }

function paint(liveOnly) {
  G.forEach(sortOut); const n = title(), up = G.filter((g) => g.d).length;
  $('#headline').textContent = !up ? 'All trails' : n ? `${n} ${n === 1 ? 'person' : 'people'} on the trails` : 'Nobody on the trails right now';
  $('#stamp').textContent = stamp ? `Updated ${new Date(stamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. Your own play is not counted.` : 'Loading…';
  games(); map(); online(); if (open) detail();
  if (!liveOnly) { totals(); trend(); weights(); hikers(); feed(); mix(); }
}

function games() {
  set($('#games'), G.map((g) => {
    const d = g.d, k = (x) => d?.kinds[x]?.today || 0, on = g.people.length;
    return `<article class="panel game" style="--c:${g.color}"><h3>${esc(g.name)}</h3>
      <div class="count${on ? ' some' : ''}"><b>${d ? on : '–'}</b><span class="dim small">online<br>now</span></div>
      <div class="strip">${g.people.filter((p) => p.w).map((p) => `<button data-who="${esc(p.id)}" style="left:${((p.w.m / g.T.total) * 100).toFixed(1)}%" title="${esc(label(p))}, mile ${p.w.m.toFixed(1)}" aria-label="${esc(label(p))}, mile ${p.w.m.toFixed(1)}"></button>`).join('')}<span style="left:0">${g.ends[0]}</span><span style="right:0">${g.ends[1]}</span></div>
      ${d ? `<p class="facts"><span><b>${n0(d.visits?.today?.visitors)}</b>visitors today</span><span><b>${n0(k('start'))}</b>hikes started</span><span><b>${n0(d.peak)}</b>most at once</span></p>` : ''}
      ${g.error ? `<p class="warn">${esc(g.error)}</p>` : ''}
      <div class="links"><a href="${g.url}">Open game</a><a href="${g.url}dashboard.html">Its own dashboard</a></div></article>`;
  }).join(''));
}

const lines = Object.fromEntries(G.map((g) => { let s = ''; g.T.x.forEach((x, i) => { if (i % 4 === 0 || i === g.T.x.length - 1) s += `${s ? 'L' : 'M'}${x} ${g.T.y[i]}`; }); return [g.id, s]; }));
const box = (g) => { const P = 26, x0 = Math.min(...g.T.x) - P, x1 = Math.max(...g.T.x) + P, y0 = Math.min(...g.T.y) - P, y1 = Math.max(...g.T.y) + P, w = Math.max(x1 - x0, (y1 - y0) * 1.6), h = w / 1.6; return [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h]; };
const LABEL = { appalachian: [1500, 12, 14, 'start'], pct: [1250, 14, 4, 'start'], cdt: [1500, 12, 4, 'start'], florida: [900, 0, 22, 'middle'] };
function map() {
  const v = zoomed ? box(byId(zoomed)) : [0, 0, DATA.map.w, DATA.map.h], el = $('#map'), px = v[2] / Math.max(280, el.clientWidth || 700), week = Date.now() - 7 * 864e5;
  el.setAttribute('viewBox', v.map((q) => q.toFixed(1)).join(' '));
  set($('#zoom'), [['', 'All four'], ...G.map((g) => [g.id, g.short])].map(([id, t]) => `<button data-zoom="${id}" aria-pressed="${zoomed === id}">${id ? bz(byId(id)) : ''}${t}</button>`).join(''));
  const past = [], now = [];
  for (const g of G) {
    const busy = new Set(g.people.map((p) => p.name.toLowerCase()).filter(Boolean));
    for (const r of g.rows) if (!r.removed && r.updated_at > week && !busy.has(r.name.toLowerCase())) { const q = describePlace(g.T, rowPlace(g, r)); past.push(`<circle class="hit" data-who="b:${g.id}:${esc(r.cid)}" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${(4.5 * px).toFixed(2)}" fill="var(--panel)" stroke="${g.color}" stroke-width="${(2 * px).toFixed(2)}"><title>${esc(r.name)}, ${esc(ago(r.updated_at))}</title></circle>`); }
    for (const p of g.people) if (p.place) { const c = now.find((q) => q.g === g && Math.hypot(q.x - p.place.x, q.y - p.place.y) < 17 * px); if (c) c.all.push(p); else now.push({ g, x: p.place.x, y: p.place.y, all: [p] }); }
  }
  const spots = now.map(({ g, x, y, all }) => { const one = all.length === 1, r = one ? 7 : 11, at = `cx="${x.toFixed(1)}" cy="${y.toFixed(1)}"`, t = one ? label(all[0]) : `${all.length} hikers`;
    return `<g class="hit" role="button" tabindex="0" aria-label="${esc(t)}" ${one ? `data-who="${esc(all[0].id)}"` : zoomed ? `data-who="${esc(all[0].id)}"` : `data-zoom="${g.id}"`}><circle ${at} r="${(20 * px).toFixed(2)}" fill="transparent"/><circle class="pulse" ${at} r="${((r + 6) * px).toFixed(2)}" fill="none" stroke="var(--on)" stroke-width="${(2 * px).toFixed(2)}"/><circle ${at} r="${(r * px).toFixed(2)}" fill="var(--on)" stroke="#12181a" stroke-width="${(2 * px).toFixed(2)}"/>${one ? '' : `<text x="${x.toFixed(1)}" y="${(y + 4 * px).toFixed(1)}" font-size="${(12 * px).toFixed(2)}" text-anchor="middle" style="fill:#12181a;stroke:none">${all.length}</text>`}<text x="${x.toFixed(1)}" y="${(y - (r + 8) * px).toFixed(1)}" font-size="${(12.5 * px).toFixed(2)}" stroke-width="${(4 * px).toFixed(2)}" text-anchor="${x > v[0] + v[2] * 0.85 ? 'end' : x < v[0] + v[2] * 0.12 ? 'start' : 'middle'}">${esc(one ? t : all.map(label).slice(0, 2).join(', ') + (all.length > 2 ? '…' : ''))}</text><title>${esc(all.map((p) => `${label(p)}, mile ${p.w.m.toFixed(1)}`).join('\n'))}</title></g>`; });
  set(el, `<path d="${DATA.map.states}" fill="#28333599"/><path d="${DATA.map.lines}" fill="none" stroke="#12181a" stroke-width="${px.toFixed(2)}"/>
    ${G.map((g) => { const [m, dx, dy, an] = LABEL[g.id]; return `<g ${zoomed ? '' : `class="hit" data-zoom="${g.id}"`}><path d="${lines[g.id]}" fill="none" stroke="transparent" stroke-width="${(16 * px).toFixed(2)}"/><path d="${lines[g.id]}" fill="none" stroke="${g.color}" stroke-width="${(3 * px).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"/>${zoomed ? '' : `<text x="${(g.T.x[m] + dx * px).toFixed(1)}" y="${(g.T.y[m] + dy * px).toFixed(1)}" font-size="${(13 * px).toFixed(2)}" stroke-width="${(4 * px).toFixed(2)}" text-anchor="${an}">${g.short}</text>`}</g>`; }).join('')}
    ${zoomed ? byId(zoomed).T.towns.filter((t, i, a) => i % Math.ceil(a.length / 9) === 0).map(([m, n]) => { const q = describePlace(byId(zoomed).T, m); return `<text x="${(q.x + 9 * px).toFixed(1)}" y="${(q.y + 4 * px).toFixed(1)}" font-size="${(11 * px).toFixed(2)}" stroke-width="${(3 * px).toFixed(2)}" style="fill:var(--dim);font-weight:400">${esc(n.replace(/ \(.*/, ''))}</text>`; }).join('') : ''}
    ${past.join('')}${spots.join('')}`);
}

function online() {
  const line = (p) => `<li><button class="person" data-who="${esc(p.id)}">${bz(p.g)}<span><b>${esc(label(p))}</b>${heart(p.g, p.name, p.sess?.hiker?.cid, p.live)} <span class="dim">${esc(p.g.short)}</span><br>${p.place ? `${p.w.exact ? '' : 'About '}${p.w.exact ? 'Mile' : 'mile'} ${p.w.m.toFixed(1)}, ${esc(p.place.area)}<br><span class="dim small">${esc(join([p.place.near, doing(p)]))}</span>` : '<span class="dim">On the title screen</span>'}</span><em>${p.sess ? `${p.sess.mins} min` : ''}</em></button></li>`;
  const all = G.flatMap((g) => g.people).sort((a, b) => (b.w ? 1 : 0) - (a.w ? 1 : 0) || (a.sess?.mins || 0) - (b.sess?.mins || 0)), extra = G.flatMap((g) => g.extra), rough = G.filter((g) => g.d && !g.linked && g.people.some((p) => p.w));
  set($('#online'), `${all.length ? `<ul class="people">${all.map(line).join('')}</ul>` : `<p>${G.some((g) => g.d) ? 'Nobody is playing at the moment.' : 'Loading…'}</p><p class="dim small">Players show up here within half a minute of opening a game, and drop off two minutes after they leave.</p>`}
    ${extra.length ? `<h3 style="margin-top:14px">Also on the trail, not in the counts</h3><p class="dim small" style="margin:0">Probably your own game on another screen, or somebody whose browser blocks the stats.</p><ul class="people">${extra.map(line).join('')}</ul>` : ''}
    ${rough.length ? `<p class="dim small">${esc(rough.map((g) => g.short).join(', '))}: exact positions are not available right now, so places come from the last half-minute report.</p>` : ''}`);
}

const SPANS = [['today', 'Today'], ['week', '7 days'], ['month', '30 days'], ['all', 'All time']];
function totals() {
  set($('#span'), SPANS.map(([k, t]) => `<button data-span="${k}" aria-pressed="${span === k}">${t}</button>`).join(''));
  const kind = (k) => (d) => d.kinds[k]?.[span === 'all' ? 'total' : span] || 0, sum = (a) => a.reduce((x, y) => x + y, 0), sess = (d) => d.spans[span].sessions;
  const rows = [['Visitors', (d) => d.visits?.[span]?.visitors || 0], ['Play sessions', sess], ['Different players', (d) => d.spans[span].players], ['Hikes started', kind('start')], ['Came back to a saved hike', kind('resume')], ['Characters created', kind('char')], ['Finished the whole trail', kind('finish')], ['Milestones reached', kind('milestone')], ['Hospital trips', kind('hospital')], ['Cliff falls', kind('fall')],
    ['Average session', (d) => d.spans[span].avg_ms, dur, (a, ds) => sum(ds.map((d) => d.spans[span].avg_ms * sess(d))) / Math.max(1, sum(ds.map(sess)))], ['Longest session', (d) => d.spans[span].max_ms, dur, (a) => Math.max(0, ...a)]];
  const ds = G.map((g) => g.d).filter(Boolean);
  set($('#totals'), `<table><thead><tr><th></th><th>All four</th>${G.map((g) => `<th>${bz(g)}${g.short}</th>`).join('')}</tr></thead><tbody>${rows.map(([t, f, fmt = n0, all = sum]) => `<tr><td>${t}</td><td class="t">${ds.length ? fmt(all(ds.map(f), ds)) : '–'}</td>${G.map((g) => `<td>${g.d ? fmt(f(g.d)) : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="dim small" style="margin:10px 0 0">Somebody who plays two of the games counts once in each, so “All four” can count them twice.</p>`);
}

const STACK = ['pct', 'florida', 'appalachian', 'cdt'].map(byId);
function trend() {
  const k = $('#metric').value, of = (g, i) => (k === 'visitors' ? g.d?.visits?.days?.[i]?.visits : g.d?.days?.[i]?.[k]) || 0, base = G.find((g) => g.d); if (!base) return set($('#trend'), '<p>Loading…</p>');
  const days = base.d.days.map((x, i) => ({ at: x.at + 432e5, v: STACK.map((g) => of(g, i)) })), top = Math.max(1, ...days.map((d) => d.v.reduce((a, b) => a + b, 0))), narrow = innerWidth < 600, W = narrow ? 420 : 1100, H = 220, L = 34, B = 24, step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((s) => top / s <= 4) || Math.ceil(top / 4), max = Math.ceil(top / step) * step, y = (v) => 10 + (H - B - 10) * (1 - v / max), bw = (W - L) / days.length, w = Math.min(30, bw * 0.62);
  let s = ''; for (let v = 0; v <= max; v += step) s += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#2f3b3e"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="12" style="fill:var(--dim);font-weight:400;stroke:none">${v}</text>`;
  days.forEach((d, i) => { const x = L + bw * i + (bw - w) / 2; let a = 0; d.v.forEach((v, j) => { if (!v) return; const y1 = y(a), y0 = y(a + v); a += v; s += `<rect x="${x.toFixed(1)}" y="${(y0 + 1).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1, y1 - y0 - 2).toFixed(1)}" rx="2" fill="${STACK[j].color}"/>`; });
    if ((days.length - 1 - i) % (narrow ? 3 : 1) === 0) s += `<text x="${(x + w / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="12" style="fill:var(--dim);font-weight:400;stroke:none">${new Date(d.at).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}</text>`;
    s += `<rect x="${(L + bw * i).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H}" fill="transparent" data-tip="${esc(`<b>${new Date(d.at).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}: ${n0(a)}</b>${G.map((g) => `<br>${bz(g)}${g.short} ${n0(d.v[STACK.indexOf(g)])}`).join('')}`)}"/>`; });
  set($('#trend'), `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc($('#metric').selectedOptions[0].text)} per day, stacked by game" style="display:block;width:100%">${s}</svg><div class="key">${G.map((g) => `<span>${bz(g)}${esc(g.name)}</span>`).join('')}</div>`);
}

// body weight, gained and lost, of everybody on a Real Hike whose game has told us
const kg = (s) => { const c = Math.round((s.bw - s.bw0) * 2) / 2; return c ? `${c > 0 ? '+' : '−'}${Math.abs(c)} lb` : 'no change'; };
let weightAll = false;
function weights() {
  const L = G.flatMap((g) => g.rows.map((r) => ({ g, r, s: parse(r.stats) }))).filter(({ r, s }) => !r.removed && s.bw && s.bw0).map((x) => ({ ...x, c: x.s.bw - x.s.bw0 })).sort((a, b) => a.c - b.c), lost = L.filter((x) => x.c <= -1), up = L.filter((x) => x.c >= 1), avg = L.length ? L.reduce((a, x) => a + x.c, 0) / L.length : 0, most = Math.max(1, ...L.map((x) => Math.abs(x.c)));
  const list = weightAll || L.length <= 12 ? L : [...L.slice(0, 6), ...L.slice(-6)];
  set($('#weights'), !L.length ? '<p class="dim" style="margin:0">No weights yet. They come in as Real Hike players get the update of December 29 and walk on.</p>' : `<p class="facts"><span><b>${lost.length}</b>lost weight</span><span><b>${up.length}</b>gained weight</span><span><b>${avg > 0 ? '+' : avg < 0 ? '−' : ''}${Math.abs(avg).toFixed(1)} lb</b>on average</span></p>
    <table><thead><tr><th>Trail name</th><th>Now</th><th class="wide">At the start</th><th>Change</th><th class="wide">Miles walked</th></tr></thead><tbody>${list.map(({ g, r, s, c }) => `<tr><td>${bz(g)}<button class="name" data-who="b:${g.id}:${esc(r.cid)}">${esc(r.name)}</button></td><td>${s.bw} lb</td><td class="wide">${s.bw0} lb</td><td><span class="wbar${c > 0 ? ' up' : ''}"><i style="width:${(Math.abs(c) / most * 100).toFixed(0)}%"></i></span> ${kg(s)}</td><td class="wide">${n0(s.hiked)}</td></tr>`).join('')}</tbody></table>${L.length > 12 ? `<button data-weights style="margin-top:10px">${weightAll ? 'Show fewer' : `Show all ${L.length}`}</button>` : ''}`);
}
function hikers() {
  const q = $('#find').value.trim().toLowerCase(), by = $('#sort').value, all = G.flatMap((g) => g.rows.map((r) => ({ ...r, g }))).filter((r) => !q || r.name.toLowerCase().includes(q));
  all.sort(by === 'mile' ? (a, b) => b.mile - a.mile : by === 'name' ? (a, b) => a.name.localeCompare(b.name) : by === 'don' ? (a, b) => gave(b.g, b.name, b.cid) - gave(a.g, a.name, a.cid) || b.updated_at - a.updated_at : (a, b) => b.updated_at - a.updated_at);
  const on = (r) => r.g.people.some((p) => same(p.name, r.name) && !nameless(r.name));
  set($('#hikers'), !all.length ? `<p>${q ? 'No hiker with that name.' : G.some((g) => g.d) ? 'No hikers yet.' : 'Loading…'}</p>` : `<table><thead><tr><th>Trail name</th><th>Miles made</th><th class="wide">Of the trail</th><th class="wide">Days</th><th class="wide">Hike</th><th>Last seen</th></tr></thead><tbody>${all.slice(0, shown).map((r) => `<tr><td>${bz(r.g)}<button class="name" data-who="b:${r.g.id}:${esc(r.cid)}">${esc(r.name)}</button>${heart(r.g, r.name, r.cid)} <span class="dim small">${r.g.short}${r.removed ? ', removed' : r.hidden ? ', hidden' : ''}</span></td><td>${Number(r.mile).toFixed(1)}</td><td class="wide">${r.finished ? 'Finished' : `${((r.mile / r.g.T.total) * 100).toFixed(1)}%`}</td><td class="wide">${n0(r.days)}</td><td class="wide">${esc(join([nice(r.mode), nice(r.route)]))}</td><td>${on(r) ? '<span class="pill on">playing now</span>' : ago(r.updated_at)}</td></tr>`).join('')}</tbody></table>${all.length > shown ? `<button data-more style="margin-top:10px">Show more (${all.length - shown} left)</button>` : ''}`);
}

function said(e) {
  const d = parse(e.data), at = mileOf(d);
  return { start: `started a hike${d.mode ? `: ${join([nice(d.mode), nice(d.route), d.type === 'fkt' && 'record attempt', d.sec && `section ${d.sec}`, d.pack && packName(d.pack), d.tent && tentName(d.tent)])}` : ''}`, resume: `came back to a hike${at != null ? ` at mile ${at}` : ''}${e.times ? ` (${e.times} times since ${when(e.first)})` : ''}`, milestone: `${markSaid(d)}${at != null ? ` at mile ${at}` : ''}`, char: 'saved a character', preset: `picked the ready-made hiker ${d.id || ''}`, finish: `finished the whole trail${d.days ? ` in ${d.days} days` : ''}`, hospital: `went to hospital${d.why ? ` (${d.why})` : ''}${at != null ? ` at mile ${at}` : ''}`, fall: `fell off a cliff${at != null ? ` at mile ${at}` : ''}`, lowfps: `had graphics lowered to ${nice(d.to)} (slow device)` }[e.kind] || e.kind;
}
const evName = (e, g) => { const d = parse(e.data); return !nameless(d.name) ? d.name : e.hiker && !nameless(e.hiker.name) ? e.hiker.name : g?.names?.get(e.tag) || `Unnamed #${e.tag || '?'}`; };
function feed() {
  const all = G.flatMap((g) => folded(g.d?.recent || [], (e) => parse(e.data).cid || evName(e, g)).map((e, i) => ({ e, g, i }))).sort((a, b) => b.e.at - a.e.at).slice(0, 40);
  set($('#feed'), all.length ? `<ul class="feed">${all.map(({ e, g }) => `<li>${bz(g)}<div><button class="name" data-who="t:${g.id}:${esc(e.tag)}:${esc(parse(e.data).cid || '')}">${esc(evName(e, g))}</button>${heart(g, evName(e, g), parse(e.data).cid)} ${esc(said(e))} <span class="dim">${g.short}</span></div><time title="${esc(when(e.at))}">${ago(e.at)}</time></li>`).join('')}</ul>` : `<p>${G.some((g) => g.d) ? 'Nothing yet.' : 'Loading…'}</p>`);
}

/* ---------- reports ---------- */
const KIND = { stuck: '🪤 Stuck', looks: '👀 Looks wrong', controls: '👆 Controls', lost: '💾 Lost progress', slow: '🐢 Slow or crashed', idea: '💡 Idea', other: '🐞 Other' };
let box2 = 'open', moreReports = 12, opened = null; const pics = new Map();
const who2 = (r) => (!nameless(r.info.name) ? r.info.name : `Unnamed #${r.tag || '?'}`), allReports = () => G.flatMap((g) => (g.mail?.rows || []).map((r) => ({ ...r, g, info: parse(r.info) }))).sort((a, b) => b.at - a.at);
function reports() {
  const all = allReports(), n = { open: G.reduce((a, g) => a + (g.mail?.open || 0), 0), fixed: all.filter((r) => r.state === 'fixed').length }, list = all.filter((r) => box2 === 'all' || r.state === box2), bad = G.filter((g) => g.mailError);
  $('#repCount').hidden = !n.open; $('#repCount').textContent = `🐞 ${n.open} open`;
  set($('#repSpan'), [['open', `Open (${n.open})`], ['fixed', 'Fixed'], ['all', 'All']].map(([k, t]) => `<button data-box="${k}" aria-pressed="${box2 === k}">${t}</button>`).join(''));
  set($('#repList'), `${list.length ? `<ul class="people">${list.slice(0, moreReports).map((r) => `<li><button class="person" data-rep="${r.g.id}:${r.id}">${bz(r.g)}<span><b>${esc(r.text.slice(0, 140) || KIND[r.kind])}</b><br><span class="dim small">${esc(join([KIND[r.kind], who2(r) + (gave(r.g, r.info.name, r.info.cid) ? ' 💛' : ''), r.info.mile != null && `mile ${Number(r.info.mile).toFixed(1)}`, r.pic && '📷']))}</span></span><em>${esc(r.label)}<br>${ago(r.at)}${r.state === 'fixed' ? '<br>✓ fixed' : ''}${r.reply ? r.seen_at ? '<br>💬 read' : '<br>💬 answered' : busyFix(fixOf(r)) ? '<br>⏳ Claude' : fixOf(r)?.state === 'queued' ? '<br>🕒 in line' : fixOf(r)?.state === 'fixed' ? '<br>🛠️ look' : fixOf(r)?.state === 'ask' ? '<br>❓ Claude' : ''}</em></button></li>`).join('')}</ul>${list.length > moreReports ? `<button data-morerep style="margin-top:10px">Show more (${list.length - moreReports} left)</button>` : ''}`
    : `<p class="dim" style="margin:0">${!G.some((g) => g.mail) ? 'Loading…' : box2 === 'open' ? 'Nothing open. Reports that players send with “Report a problem” show up here.' : 'Nothing here yet.'}</p>`}${bad.length ? `<p class="warn" style="margin-top:8px">Could not load reports from ${esc(bad.map((g) => g.short).join(', '))}. Trying again soon.</p>` : ''}`);
}
// ready-made beginnings of an answer: a tap puts one in the box, to be changed as you like
/* ---------- a report goes to Claude with one tap, the result comes back here (owner, 2027-01-01). Nothing is asked of Claude until he taps ---------- */
let FIX = null, fixAt = 0; const opens = new Map(), ROOM = (ask) => `https://claude.ai/code/new?repo=${encodeURIComponent('tonyispht/BornToLive')}&branch=main&q=${encodeURIComponent(ask)}`;      // the official link that opens Claude with a message filled in
 const extra = new Map(), fixOf = (r) => FIX?.rows.find((x) => x.label === r.label), busyFix = (x) => x?.state === 'sent' && Date.now() - Math.max(x.at, x.ping || 0) < 3 * 3600e3, inLine = () => (FIX?.rows || []).filter((x) => x.state === 'queued').sort((a, b) => a.id - b.id);
async function fixes(now) {
  if (!now && Date.now() - fixAt < 25000) return; fixAt = Date.now(); try { FIX = await call(showcase, 'fix'); } catch { return; }
  for (const r of allReports()) { const x = fixOf(r), k = `${r.g.id}:${r.id}`; if (x?.draft && !r.reply && !drafts.has(k) && x.state !== 'sent') drafts.set(k, x.draft); }      // Claude's answer waits in the box, for the owner to change and send
  $('#fixLink').textContent = FIX.linked ? 'Claude starts by itself: on' : 'Let Claude start by itself (set up once)'; $('#fixOff').hidden = !FIX.linked; reports(); report();
}
const ONCE = () => FIX.linked ? '<p class="dim small">One tap is enough: Claude tests it, puts it live and tells you when it is done. Tap as many reports as you like: they are done one after the other.</p>' : '<p class="dim small">Claude does not start by itself yet. <button data-setfix>Set that up once</button></p>';
const fixBox = (r) => { const x = fixOf(r), k = `${r.g.id}:${r.id}`, watch = x?.url ? ` <a target="_blank" rel="noopener" href="${esc(x.url)}">Open the chat</a>` : '', send = (t) => `<label class="small" for="fixSay">Anything Claude should know? <span class="dim">You can leave this empty</span></label><input type="text" id="fixSay" maxlength="1000" value="${esc(extra.get(k) || '')}" placeholder="For example: same as AT-32"><div class="acts"><button data-fix="1">🛠️ ${t}</button></div>${ONCE()}`;
  if (!FIX) return ''; const go = opens.get(r.label);
  if (x?.state === 'queued') { const n = inLine().findIndex((y) => y.id === x.id) + 1, now = FIX.rows.find(busyFix); return `<h3>Fix with Claude</h3><p>🕒 In line${n > 1 ? `, number ${n}` : ', next up'}. ${now ? now.url ? `Claude works on ${esc(now.label)} now and starts this one by itself when that is done.` : `It waits for ${esc(now.label)}, which you opened in Claude yourself. Never sent it? Open that report and let it go.` : 'Claude starts this one by itself.'}</p>${FIX.error ? `<p class="warn">${esc(FIX.error)}</p>` : ''}<div class="acts"><button data-unline>Take it out of the line</button></div>`; }
  if (busyFix(x) && !x.url) return `<h3>Fix with Claude</h3>${go ? `<p>Everything is filled in. Open Claude and press send.</p><div class="acts"><a class="btn" target="_blank" rel="noopener" href="${esc(go)}">▶ Open Claude</a><button data-copyfix>📋 Copy the message</button></div>` : `<p>Given to Claude ${esc(when(x.at))}.</p>`}<p class="dim small">You get an alert when it is done, and the suggested answer shows up here.</p><div class="acts"><button data-unline>Not sent: let it go</button></div><details><summary>Start over</summary>${send(FIX.linked ? 'Start again' : 'Make a new message')}</details>`;
  if (busyFix(x)) return `<h3>Fix with Claude</h3><p>⏳ Claude has been on it since ${esc(when(x.at))}. You get an alert when it is done.${watch}</p>`;
  if (!x || x.state === 'sent') return `<h3>Fix with Claude</h3>${x ? `<p class="warn">No result came back.${watch}</p>` : ''}${send(x ? 'Try again' : 'Fix with Claude')}`;
  return `<h3>${x.state === 'fixed' ? '✓ Claude fixed it' : x.state === 'ask' ? '❓ Claude has a question' : 'Claude did not change anything'}</h3><p class="mine">${esc(x.note)}</p><p class="dim small">${esc(join([when(x.done_at), x.version && `live in ${x.version}`]))}${watch}</p>${x.draft && !r.reply ? '<p class="small">Claude’s answer to the player is in the box below. Change it as you like, then send it.</p>' : ''}<details><summary>Send it to Claude again</summary>${send('Send again')}</details>`; };
const READY = [['🙏 Thanks', 'Thank you for writing! '], ['✓ Fixed', 'Thank you for the report! This is fixed now. Refresh the game to get the new version. '], ['💡 Good idea', 'Thank you, that is a good idea. I put it on my list. '], ['❓ Tell me more', 'Thank you for the report! Could you tell me a little more? What did you tap just before it happened? ']], drafts = new Map();
function report() {
  const el = $('#rep'), r = opened && allReports().find((x) => x.g.id === opened.g && x.id === opened.id); if (!r) { if (el.open) el.close(); return; }
  const f = r.info, id = `${r.g.id}:${r.id}`, img = pics.get(id), dd = (rows) => `<dl>${rows.filter(([, v]) => v !== undefined && v !== null && v !== '').map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`, go = f.mile != null;
  set(el, `<header><div><h2 id="repName">${esc(r.label)} ${KIND[r.kind]}</h2><p style="margin:6px 0 0">${bz(r.g)}${esc(r.g.name)} <span class="pill${r.state === 'fixed' ? ' on' : ''}">${r.state === 'fixed' ? '✓ fixed' : `open, ${esc(ago(r.at))}`}</span></p></div><button data-close2>Close</button></header>
    <p class="said">${esc(r.text) || '<span class="dim">No words, only the kind of problem.</span>'}</p>
    ${r.pic ? (img === undefined ? '<p class="dim">Loading the picture…</p>' : img ? `<a href="#" data-big aria-label="Make the picture bigger or smaller"><img class="shot" alt="Picture sent with the report" src="${img}"></a>` : '<p class="dim">The picture is no longer kept.</p>') : ''}
    <div class="acts">${go ? `<a class="btn" target="_blank" rel="noopener" href="${r.g.url}#report=${Number(f.mile).toFixed(2)},${f.hour ?? ''},${esc(f.wx || '')},${esc(r.label)}">🥾 Go there</a>` : ''}<button data-set="${r.state === 'fixed' ? 'open' : 'fixed'}">${r.state === 'fixed' ? '↩ Open again' : '✓ Mark fixed'}</button><button data-set="delete">🗑 Delete</button></div>
    ${fixBox(r)}
    <h3>Your answer</h3>${r.reply ? `<p class="mine">${esc(r.reply)}</p><p class="dim small">Sent ${esc(when(r.reply_at))}. ${r.seen_at ? `✓ Read by the player ${esc(when(r.seen_at))}.` : 'Not read yet: it shows the next time they open this game on the same device.'}</p>` : ''}
    <div class="seg ready" role="group" aria-label="Ready-made beginnings">${READY.map(([t], i) => `<button data-ready="${i}">${t}</button>`).join('')}</div>
    <textarea id="repText" maxlength="1500" aria-label="Your answer" placeholder="${r.reply ? 'Write a new answer. It takes the place of the one above.' : 'The player reads this inside the game.'}"></textarea>
    <div class="acts"><button data-answer="1">Send and mark fixed</button><button data-answer="0">Send, keep ${r.state === 'fixed' ? 'as it is' : 'open'}</button>${r.reply && !r.seen_at ? '<button data-answer="x">Take it back</button>' : ''}</div>
    ${go ? '<p class="dim small">Go there opens the game at this mile, hour and weather. Start or continue your hike, and use ↩ My hike to come back.</p>' : ''}
    <h3>Who and where</h3>${dd([['Player', who2(r) + (f.owner ? ' (you)' : '') + (gave(r.g, f.name, f.cid) ? ' 💛 donated' : '')], ['Reports sent', r.sent ? `${r.sent} on this trail${r.sent >= 20 ? ' · 🛠️ Badge of Honor' : ''}` : ''], ['Answer to', r.contact], ['Mile', f.mile != null ? Number(f.mile).toFixed(2) : ''], ['Area', f.place], ['Game time', f.clock], ['Weather', f.wx], ['Hike', f.hike], ['Miles walked', f.hiked], ['Body weight', f.weight], ['Doing', f.doing], ['Sent', when(r.at)]])}
    <h3>Their device</h3>${dd([['Game version', f.v], ['Graphics', f.q], ['Frames a second', f.fps || ''], ['Screen', f.screen], ['Installed as an app', f.app === true ? 'yes' : ''], ['Game open for', f.open != null ? `${f.open} min` : ''], ['Browser', f.ua]])}
    <h3>Errors the game noted</h3>${Array.isArray(f.errors) && f.errors.length ? `<pre>${esc(f.errors.join('\n'))}</pre>` : '<p class="dim">None.</p>'}`); { const T = $('#repText'); if (T && T.value !== (drafts.get(id) || '')) T.value = drafts.get(id) || ''; if (T) T.oninput = () => drafts.set(id, T.value); const Y = $('#fixSay'); if (Y) { if (Y.value !== (extra.get(id) || '')) Y.value = extra.get(id) || ''; Y.oninput = () => extra.set(id, Y.value); } }
}
async function openReport(gid, id) {
  opened = { g: gid, id }; $('#rep').__h = ''; report(); if (!$('#rep').open) $('#rep').showModal(); $('#rep').scrollTop = 0; const k = `${gid}:${id}`, r = allReports().find((x) => x.g.id === gid && x.id === id);
  if (r?.pic && !pics.get(k)) { try { const { img } = await call(r.g, `reports/image?id=${id}`); pics.set(k, /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) ? img : ''); } catch { pics.set(k, ''); setTimeout(() => pics.delete(k), 5000); } if (opened?.id === id) report(); }
}
$('#rep').addEventListener('close', () => { opened = null; });
document.addEventListener('click', async (e) => {
  if (e.target === $('#rep')) return $('#rep').close(); const b = e.target.closest?.('[data-rep],[data-box],[data-morerep],[data-close2],[data-set],[data-big],[data-ready],[data-answer],[data-fix],[data-copyfix],[data-setfix],[data-unline]'); if (!b) return; const d = b.dataset;
  if (d.rep) { const [g, id] = d.rep.split(':'); openReport(g, +id); } else if (d.box) { box2 = d.box; moreReports = 12; reports(); } else if (d.morerep !== undefined) { moreReports += 30; reports(); } else if (d.close2 !== undefined) $('#rep').close(); else if (d.big !== undefined) { e.preventDefault(); b.classList.toggle('big'); }
  else if (d.ready !== undefined) { const T = $('#repText'); T.value = READY[d.ready][1] + T.value; T.dispatchEvent(new Event('input')); T.focus(); T.setSelectionRange(T.value.length, T.value.length); }
  else if (d.answer !== undefined && opened) { const g = byId(opened.g), id = opened.id, T = $('#repText'), text = d.answer === 'x' ? '' : T.value.trim(); if (!text && d.answer !== 'x') return T.focus(); b.disabled = true;
    try { await call(g, 'reports/reply', { method: 'POST', body: JSON.stringify({ id, text, fixed: d.answer === '1' }) }); drafts.delete(`${opened.g}:${id}`); g.mailAt = 0; await mail(g); report(); } catch (x) { alert(`That did not work: ${x.message}`); } b.disabled = false; }
  else if (d.unline !== undefined && opened) { const r = allReports().find((x) => x.g.id === opened.g && x.id === opened.id); if (!r) return; b.disabled = true; try { await call(showcase, 'fix/cancel', { method: 'POST', body: JSON.stringify({ label: r.label }) }); } catch (x) { alert(`That did not work: ${x.message}`); } $('#rep').__h = ''; await fixes(true); report(); }
  else if (d.setfix !== undefined) { $('#rep').close(); $('#donSetup2').open = true; $('#donSetup2').scrollIntoView({ block: 'center' }); }
  else if (d.copyfix !== undefined && opened) { const r = allReports().find((x) => x.g.id === opened.g && x.id === opened.id), u = r && opens.get(r.label); if (u) try { await navigator.clipboard.writeText(new URL(u).searchParams.get('q')); b.textContent = '✓ Copied'; } catch { b.textContent = 'Could not copy'; } }
  else if (d.fix && opened) { const r = allReports().find((x) => x.g.id === opened.g && x.id === opened.id), k = `${opened.g}:${opened.id}`; if (!r) return; b.disabled = true; b.textContent = 'Starting Claude…';
    const { cid, contact, ...info } = r.info, img = pics.get(k) || '';      // no address or hiker number goes along: Claude does not need them
    try { const a = await call(showcase, 'fix/send', { method: 'POST', body: JSON.stringify({ label: r.label, again: busyFix(fixOf(r)) && !fixOf(r).url, say: extra.get(k) || '', img, report: { trail: r.g.name, kind: KIND[r.kind], text: r.text, sent: new Date(r.at).toISOString(), ...info } }) }); if (a.ask) opens.set(r.label, ROOM(a.ask.replace(', and spend as few tokens as you can.', '.\n\nDo it right, however long it takes: find the real cause, make the problem happen in a test first, prove that the fix cures it, and check all four games before anything goes live. If you are not sure, do not publish: ask me instead.'))); extra.delete(k); drafts.delete(k); } catch (x) { alert(`That did not work: ${x.message}`); } $('#rep').__h = ''; await fixes(true); report(); }
  else if (d.set && opened) { const g = byId(opened.g), id = opened.id, wait = fixOf(allReports().find((x) => x.g.id === opened.g && x.id === opened.id) || {}); if (d.set === 'delete' && !confirm('Delete this report and its picture? This cannot be undone.')) return; b.disabled = true;
    try { if (wait?.state === 'queued' && d.set !== 'open') { await call(showcase, 'fix/cancel', { method: 'POST', body: JSON.stringify({ label: wait.label }) }).catch(() => {}); fixes(true); }      // nobody works on what is gone or done
      await call(g, 'reports/set', { method: 'POST', body: JSON.stringify({ id, state: d.set }) }); g.mailAt = 0; await mail(g); if (d.set === 'open') report(); else $('#rep').close(); } catch (x) { alert(`That did not work: ${x.message}`); b.disabled = false; } }
});
const fixSay = (s) => { $('#fixMsg').textContent = s; };
$('#fixForm').onsubmit = async (e) => { e.preventDefault(); try { await call(showcase, 'fix/link', { method: 'POST', body: JSON.stringify({ url: $('#fixUrl').value.trim(), token: $('#fixTok').value.trim() }) }); $('#fixTok').value = ''; $('#donSetup2').open = false; fixSay('Connected. From now on one tap on “Fix with Claude” starts it.'); await fixes(true); } catch (x) { fixSay(`That did not work: ${x.message}`); } };
$('#fixOff').onclick = async () => { if (!confirm('Disconnect Claude from your reports?')) return; try { await call(showcase, 'fix/link', { method: 'POST', body: '{}' }); fixSay('Disconnected.'); await fixes(true); } catch (x) { fixSay(`That did not work: ${x.message}`); } };
$('#repCount').onclick = () => { box2 = 'open'; reports(); $('#reports').scrollIntoView({ block: 'start' }); };

/* ---------- donors (all four games, kept by the AI Showcase server) ---------- */
let don = null, donAt = 0, donT = 0; const donSay = (t) => { $('#donSay').textContent = t; }, showcase = G[0];
async function donors(now) {
  if (!now && Date.now() - donAt < 55000) return; donAt = Date.now(); let no = ''; try { don = await call(showcase, 'donors'); } catch (e) { no = e.message; }
  if (no) { clearTimeout(donT); donT = setTimeout(() => donors(true), 10000); }      // and the next look comes in ten seconds, not a minute
  if (!don) { set($('#donList'), `<p class="warn">Could not load donors (${esc(no)}). Trying again soon.</p>`); return; } const seen = Math.max(don.test, don.live);
  $('#donLink').textContent = !don.linked ? 'Buy Me a Coffee: not connected yet' : seen ? `Buy Me a Coffee: connected, last heard ${ago(seen)}` : 'Buy Me a Coffee: secret saved, waiting for the first event'; const hk = don.rows.filter((r) => r.state === 'on').flatMap((r) => r.hikes || []); DON.ids = new Set(hk.map((h) => `${h.site}:${h.cid}`)); DON.names = new Set(hk.filter((h) => !nameless(h.name)).map((h) => dkey({ id: h.site }, h.name))); paint(); reports(); if (!donors.once) { donors.once = 1; $('#donSetup').open = !don.linked; }
  set($('#donList'), don.rows.length ? don.rows.map((r) => `<div class="don${r.state === 'on' ? '' : ' off'}"><span><b>${esc(r.name || 'No name')}</b> <span class="dim">${esc(r.hint)}</span><br><span class="dim small">${esc(join([r.amount > 0 && `${Number(r.amount).toFixed(2)} ${r.cur}`, r.hand && 'added by you', when(r.at), r.used ? `unlocked in ${r.used} browser${r.used > 1 ? 's' : ''}` : 'not unlocked yet', r.state !== 'on' && 'reward off']))}</span>${(r.hikes || []).length ? `<br><span class="small">Plays as ${r.hikes.slice(0, 8).map((h) => { const g = byId(h.site); return g ? `${bz(g)}<button class="name" data-who="b:${g.id}:${esc(h.cid)}">${esc(h.name)}</button> <span class="dim">${g.short}</span>` : ''; }).filter(Boolean).join(', ')}</span>` : r.used ? '<br><span class="dim small">Hiker not known yet: it shows up the next time they play.</span>' : ''}</span><button data-don="${r.id}:${r.state === 'on' ? 'off' : 'on'}">${r.state === 'on' ? 'Turn off' : 'Turn on'}</button><button data-don="${r.id}:delete" aria-label="Delete ${esc(r.name || 'this donor')}">🗑</button></div>`).join('') : '<p class="dim" style="margin:0">No donors yet. Donations show up here by themselves once Buy Me a Coffee is connected.</p>');
}
const donSet = async (b, done) => { try { const r = await call(showcase, 'donors/set', { method: 'POST', body: JSON.stringify(b) }); donSay(done(r)); } catch (e) { donSay(`That did not work: ${e.message}`); return false; } await donors(true); return true; };
$('#donMail').onsubmit = async (e) => { e.preventDefault(); const v = $('#donEmail').value.trim(); if (v && await donSet({ email: v }, () => `Added. ${v} can unlock the reward in the game now.`)) $('#donEmail').value = ''; };
$('#donCode').onsubmit = async (e) => { e.preventDefault(); if (await donSet({ code: true, name: $('#donName').value }, (r) => `Donor code: ${r.code}. Copy it now, it is shown only once.`)) $('#donName').value = ''; };
$('#donSecret').onsubmit = async (e) => { e.preventDefault(); const v = $('#donSec').value.trim(); if (v && await donSet({ secret: v }, () => 'Secret saved. Now send a test event from Buy Me a Coffee, then refresh.')) $('#donSec').value = ''; };
$('#donCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#donUrl').textContent); $('#donCopy').textContent = 'Copied'; } catch { getSelection().selectAllChildren($('#donUrl')); } };
$('#donList').onclick = (e) => { const b = e.target.closest('[data-don]'); if (!b) return; const [id, state] = b.dataset.don.split(':'); if (state === 'delete' && !confirm('Delete this donor? They lose the patch and the birds.')) return; donSet({ id: +id, state }, () => (state === 'delete' ? 'Deleted.' : state === 'on' ? 'Reward turned on.' : 'Reward turned off.')); };

const named = (l, f) => (l || []).map((x) => ({ ...x, name: f(x.name) })), BANDS = [[0, 'under 100 miles'], [100, '100 to 300'], [300, '300 to 600'], [600, '600 to 1,000'], [1000, '1,000 to 2,000'], [2000, 'over 2,000']];
const miles = (p) => BANDS.map(([a, name], i) => ({ name, n: (p || []).filter((x) => x.from >= a && x.from < (BANDS[i + 1]?.[0] ?? 1e9)).reduce((s, x) => s + x.n, 0) }));
function mix() {
  const ds = G.map((g) => g.d).filter(Boolean), bars = (t, f, other, keep) => { const a0 = addUp(ds.map(f)), r = keep ? BANDS.map(([, n]) => a0.find((x) => x.name === n) || { name: n, n: 0 }) : a0.slice(0, 7), max = Math.max(1, ...r.map((x) => x.n)), all = r.reduce((a, x) => a + x.n, 0); return `<div class="panel"><h3>${t}</h3>${r.length ? r.map((x) => `<div class="row"><span>${esc(x.name ? nice(x.name) : other || 'Unknown')}</span><div><i style="width:${(x.n / max) * 100}%"></i></div><span class="dim">${n0(x.n)}, ${Math.round((x.n / all) * 100)}%</span></div>`).join('') : '<p class="dim">Nothing yet.</p>'}</div>`; };
  set($('#mix'), [bars('Device', (d) => d.devices), bars('Hike type', (d) => d.starts.mode), bars('Direction', (d) => d.starts.route), bars('Trail companion', (d) => d.starts.dog), bars('Backpack', (d) => named(d.starts.pack, packName)), bars('Tent, hammock or tarp', (d) => named(d.starts.tent, tentName)), bars('Section hikes started', (d) => d.starts.sec), bars('Milestones reached', (d) => named(d.marks?.what, markName)), bars('Miles made so far, per hiker', (d) => miles(d.progress), '', 1), bars('Graphics level', (d) => d.quality), bars('Where visitors came from', (d) => d.visits?.sources.map((s) => ({ ...s, name: s.name || 'Direct or unknown' })))].join(''));
}

/* ---------- one person ---------- */
// ids: o = online session, l = on the shared trail only, b = leaderboard row, t = somebody in the activity list
function person(id) {
  const [k, gid, a, cid] = id.split(':'), g = byId(gid); if (!g) return null;
  let p = null, row = null, tag = '';
  if (k === 'o') p = g.people.find((q) => q.sess.sid === a); if (k === 'l') p = g.extra.find((q) => q.live.id === a) || g.people.find((q) => q.live?.id === a);
  if (k === 'b') row = g.rows.find((r) => r.cid === a); if (k === 't') { tag = a; p = g.people.find((q) => q.sess.tag === a); row = cid ? g.rows.find((r) => r.cid === cid) : null; }
  if (p) tag = p.sess?.tag || ''; if (k === 'b' && row) p = g.people.find((q) => !nameless(row.name) && same(q.name, row.name)) || null;
  const evs = (g.d?.recent || []), first = evs.find((e) => e.tag === tag), name = row?.name || p?.name || (first && !/^Unnamed/.test(evName(first, g)) ? evName(first, g) : '');
  row ||= boardOf(g, name, p?.sess?.hiker || first?.hiker); if (k === 'b' && p?.sess) tag = p.sess.tag;
  const mine = evs.filter((e) => { const d = parse(e.data); return (tag && e.tag === tag) || (row && d.cid === row.cid) || (!nameless(name) && same(d.name, name)); });
  return p || row || mine.length ? { g, p, row, tag, name, mine } : null;
}
function lookWords(p, mine) {
  const live = p?.live && p.g.looks.get(p.live.id), e = mine.find((x) => x.kind === 'char'); let d = null;
  try { d = live ? lookSummary(live) : e ? parse(e.data) : null; } catch { /* an odd look */ } if (!d) return '';
  return join([d.sex && nice(d.sex), d.age && `age ${nice(d.age)}`, d.size && `${{ big: 'larger' }[d.size] || nice(d.size)} build`, d.hair && `${nice(d.hair)} hair`, d.beard && d.beard !== 'none' && `${nice(d.beard)} beard`, d.top && `${nice(d.top)} top`, d.hat && d.hat !== 'none' && `${nice(d.hat)} hat`]);
}
function detail() {
  const w = person(open), box = $('#who'); if (!w) { if (!box.__h) return; set(box, `<header><div><h2 id="whoName">They have left</h2></div><button data-close>Close</button></header><p>This player is offline now and has not walked far enough to be listed.</p>`); return; }
  const { g, p, row, tag, name, mine } = w, h = row || p?.sess?.hiker || mine.find((e) => e.hiker)?.hiker, s = h ? parse(h.stats) : {}, at = p?.w || (row && !p ? { m: rowPlace(g, row), exact: false } : null), dir = p ? p.dir : h?.route === 'sobo' ? -1 : 1, q = at && describePlace(g.T, at.m, dir), sess = p?.sess;
  const dd = (rows) => `<dl>${rows.filter((r) => r[1]).map(([a, b, raw]) => `<dt>${a}</dt><dd>${raw ? b : esc(b)}</dd>`).join('')}</dl>`, num = (v, t) => (v ? `<div><b>${n0(v)}</b>${t}</div>` : '');
  const others = nameless(name) ? [] : G.filter((x) => x !== g).flatMap((x) => x.rows.filter((r) => same(r.name, name)).map((r) => ({ x, r })));
  set(box, `<header><div><h2 id="whoName">${esc(name || `Unnamed #${tag || '?'}`)}</h2><p style="margin:6px 0 0">${bz(g)}${esc(g.name)} ${p ? '<span class="pill on">playing now</span>' : row ? `<span class="pill">last seen ${esc(ago(row.updated_at))}</span>` : ''}${gave(g, name, row?.cid || p?.sess?.hiker?.cid, p?.live) ? ' <span class="pill">💛 donated</span>' : ''}</p></div><button data-close>Close</button></header>
    <h3>${p ? 'Where they are' : 'Where they left off'}</h3>
    ${q ? dd([['Mile', `${at.exact ? '' : 'about '}${at.m.toFixed(1)} of ${n0(g.T.total)}`], ['Area', q.area], ['Closest place', q.near], ['Next town', q.next], ['Height', `${n0(q.ft)} ft`], ['Doing', p ? doing(p) : ''], ['Real spot', `<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${q.lat.toFixed(4)}&mlon=${q.lon.toFixed(4)}#map=13/${q.lat.toFixed(4)}/${q.lon.toFixed(4)}">${q.lat.toFixed(4)}, ${q.lon.toFixed(4)}</a>`, 1]]) + `<button data-show="${g.id}" style="margin-top:10px">Show on the map</button>` : `<p class="dim">${p ? 'On the title screen, not hiking yet.' : 'No position known.'}</p>`}
    ${h ? `<h3>Their hike</h3>${dd([['Progress', h.finished ? 'Finished the whole trail' : `${Number(h.mile).toFixed(1)} miles, ${((h.mile / g.T.total) * 100).toFixed(1)}%`], ['Day', n0(h.days)], ['Kind of hike', join([nice(h.mode), s.sec && 'section hike'])], ['Direction', nice(h.route)], ['Hiker type', nice(h.type)], ['Body weight', s.bw && s.bw0 ? `${s.bw} lb now, ${s.bw0} lb at the start (${kg(s)})` : ''], ['Lightest and heaviest', s.bwLo && s.bwHi - s.bwLo > 1 ? `${s.bwLo} lb and ${s.bwHi} lb` : ''], ['Started', row ? when(row.first_at) : ''], ['Last update', row ? when(row.updated_at) : '']])}
      <h3>Everything counted</h3><div class="nums">${[num(s.hiked, 'miles walked'), num(s.up, 'feet climbed'), num(s.down, 'feet descended'), num(s.walkH, 'hours walking'), num(s.nights, 'nights out'), num(s.shelters, 'shelters'), num(s.meals, 'meals'), num(s.drinks, 'drinks'), num(s.falls, 'cliff falls'), num(s.hospital, 'hospital trips'), num(s.privies, 'privies'), num(s.catholes, 'catholes'), num(s.yellow, 'miles by car'), num(s.aqua, 'miles by canoe'), num(s.offMi, 'miles off trail'), num(s.noRush, 'No Rush visits'), num(s.zero, 'zero days'), num(s.selfies, 'selfies'), num(s.tunes, 'ukulele tunes'), num(s.hangs, 'good bear hangs'), num(s.raids, 'bear raids'), num(s.noro, 'times norovirus')].join('') || '<p class="dim">Nothing yet.</p>'}</div>` : `<h3>Their hike</h3><p class="dim">${p?.w ? `${esc(modeOf(p) || 'Hiking')}. ` : ''}Not on the leaderboard yet: that starts after the first half mile, for hikers with a trail name.</p>`}
    ${sess || lookWords(p, mine) ? `<h3>This visit</h3>${dd([['Playing for', sess && `${sess.mins} min, since ${when(sess.first_at)}`], ['Kind of hike', !h && p ? modeOf(p) : ''], ['Device', sess && nice(sess.device)], ['Graphics', sess && nice(sess.q)], ['Game version', mine.map((e) => parse(e.data).v).find(Boolean)], ['Character', lookWords(p, mine)]])}` : ''}
    ${others.length ? `<h3>Same trail name in other games</h3><ul class="people">${others.map(({ x, r }) => `<li><button class="person" data-who="b:${x.id}:${esc(r.cid)}">${bz(x)}<span><b>${esc(x.name)}</b><br><span class="dim">${Number(r.mile).toFixed(1)} miles, day ${n0(r.days)}</span></span><em>${esc(ago(r.updated_at))}</em></button></li>`).join('')}</ul>` : ''}
    <h3>Recent activity</h3>${mine.length ? `<ul class="feed">${folded(mine, () => 1).slice(0, 20).map((e) => `<li><span></span><div>${esc(said(e).replace(/^./, (c) => c.toUpperCase()))}</div><time>${esc(when(e.at))}</time></li>`).join('')}</ul>` : '<p class="dim">Nothing among this game’s latest 60 events.</p>'}
    ${row ? `<h3>Leaderboard</h3><p class="dim small">${row.removed ? 'You removed this hiker from the public leaderboard.' : row.hidden ? 'This player hides themselves from the public leaderboard.' : 'Listed on the public leaderboard.'}</p><button data-rm="${esc(row.cid)}" data-game="${g.id}" data-undo="${row.removed ? 1 : 0}">${row.removed ? 'Put back on the leaderboard' : 'Remove from the leaderboard'}</button>` : ''}`);
}
function show(id) { const first = open === null; open = id; $('#who').__h = ''; detail(); $('#who').scrollTop = 0; if (first) $('#who').showModal(); const w = person(id); G.forEach((g) => { if (g.following && g !== w?.g) { follow(g, null); g.following = ''; } }); if (w?.p?.live) { w.g.following = w.p.live.id; follow(w.g, w.p.live); } }
$('#who').addEventListener('close', () => { open = null; G.forEach((g) => { if (g.following) { g.following = ''; follow(g, null); } }); });

/* ---------- input ---------- */
document.addEventListener('click', async (e) => {
  const b = e.target.closest?.('[data-who],[data-zoom],[data-span],[data-more],[data-close],[data-show],[data-rm],[data-weights]'); if (!b) { if (e.target === $('#who')) $('#who').close(); return; } const d = b.dataset;
  if (d.weights !== undefined) { weightAll = !weightAll; weights(); } else if (d.who) show(d.who); else if (d.zoom !== undefined) { zoomed = d.zoom; map(); } else if (d.span) { span = d.span; totals(); } else if (d.more !== undefined) { shown += 60; hikers(); } else if (d.close !== undefined) $('#who').close();
  else if (d.show) { zoomed = d.show; $('#who').close(); map(); $('#map').scrollIntoView({ block: 'center' }); }
  else if (d.rm) { const undo = d.undo === '1', g = byId(d.game); if (!undo && !confirm('Remove this hiker from the public leaderboard? You can put them back later.')) return; b.disabled = true; try { await call(g, 'board/remove', { method: 'POST', body: JSON.stringify({ cid: d.rm, undo }) }); await load(g, true); } catch (x) { alert(`That did not work: ${x.message}`); } $('#who').__h = ''; if (open) detail(); }
});
$('#map').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const b = e.target.closest('[data-who],[data-zoom]'); if (b) { e.preventDefault(); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); } } });
$('#find').oninput = () => { shown = 40; hikers(); }; $('#sort').onchange = hikers; $('#metric').onchange = trend;
const tip = $('#tip'); $('#trend').addEventListener('pointermove', (e) => { const t = e.target.dataset?.tip; tip.hidden = !t; if (t) { tip.innerHTML = t; tip.style.left = `${Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 14)}px`; tip.style.top = `${Math.max(8, e.clientY - tip.offsetHeight - 12)}px`; } }); $('#trend').addEventListener('pointerdown', (e) => $('#trend').dispatchEvent(new PointerEvent('pointermove', e))); $('#trend').addEventListener('pointerleave', () => { tip.hidden = true; });
let size = 0; addEventListener('resize', () => { clearTimeout(size); size = setTimeout(() => { if (key) { map(); trend(); } }, 200); });

/* ---------- chime (the same switch as in the Appalachian Trail game) ---------- */
let chime = get('at-owner-chime') !== '0', audio = null; const wake = () => { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* no sound */ } };
function ding(fresh) { if (!chime) return; wake(); try { (fresh ? [659, 880, 1319] : [659, 880]).forEach((f, i) => { const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + i * 0.14; o.frequency.value = f; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.3, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(v); v.connect(audio.destination); o.start(t); o.stop(t + 0.55); }); } catch { /* no sound */ } }
addEventListener('pointerdown', wake, { once: true }); addEventListener('keydown', wake, { once: true });
const bell = () => { $('#chime').textContent = chime ? '🔔 Chime on' : '🔕 Chime off'; }; $('#chime').onclick = () => { chime = !chime; put('at-owner-chime', chime ? '1' : '0'); bell(); if (chime) ding(false); };
$('#refresh').onclick = () => { donors(true); G.forEach((g) => { g.mailAt = 0; load(g, true); }); };
$('#out').onclick = () => { if (!confirm('Sign out on this browser? The games and AI Showcase will also count it as a regular visitor again.')) return; try { localStorage.removeItem('adminKey'); } catch { /* blocked */ } location.reload(); };

/* ---------- start ---------- */
async function check(k) { try { const r = await fetch(`${G[0].api}/api/admin/pulse?after=0&site=appalachian`, { headers: { Authorization: `Bearer ${k}` } }); return r.ok ? '' : r.status === 401 || r.status === 403 ? 'That admin key was not accepted.' : `The server answered with an error (${r.status}). Try again in a moment.`; } catch { return 'Could not reach the server. Check your connection and try again.'; } }
function begin(k) {
  key = k; $('#gate').hidden = true; $('#app').hidden = false; bell(); paint(); reports(); donors(true); if (/^#(reports|donors)$/.test(location.hash)) setTimeout(() => $(location.hash).scrollIntoView({ block: 'start' }), 300); G.forEach((g) => { load(g, true); pulse(g); link(g); });
  setInterval(() => G.forEach(pulse), 20000); setInterval(() => { if (!document.hidden) { G.forEach(mail); donors(); } }, 60000);
  setInterval(() => { if (document.hidden) return; for (const g of G) { if (Date.now() - g.at > (g.people.length ? 30000 : 60000)) load(g); link(g); } }, 5000);
  setInterval(() => { if (!document.hidden) for (const g of G) if (g.linked) follow(g, g.following && g.players.get(g.following)); }, 20500);
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.forEach(unlink); else G.forEach((g) => { g.retry = g.refused ? g.retry : 0; link(g); if (Date.now() - g.at > 20000) load(g); }); });
}
$('#gate').onsubmit = async (e) => { e.preventDefault(); const k = $('#gateKey').value.trim(); if (!k) return; $('#gateErr').textContent = 'Checking…'; const no = await check(k); $('#gateErr').textContent = no; if (no) return; put('adminKey', k); $('#gateKey').value = ''; begin(k); };
(async () => { const k = get('adminKey'); if (k) { const no = await check(k); if (!no) return begin(k); $('#gateErr').textContent = no; } $('#gate').hidden = false; })();
