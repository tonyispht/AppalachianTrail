// "Back up or move your hiker", the same file in every trail game. One backup holds the shared hiker and the hike on every trail, as a code to copy or a
// file to keep (the file also has the journal photos). Neither needs a server: everything is inside the code.
// "Short code" (sendParcel / fetchParcel) is for a clipboard that cannot hold the long one: 8 characters to read off one screen and type on the other. The hiker
// waits two days on the appalachian-trail worker (/parcel, one server for all four games), locked with a key made from the code, which never leaves the devices.
// Code = HIKER1 + length (5, base 36) + checksum (7, base 36) + body (deflated JSON in base64 with - and . so that no chat app reads it as formatting).
// A code can come from anyone, so read() trusts nothing: looks go through importBuild, text loses < > and ", photos must be real image data.
// Never put adminKey in a backup. Loading keeps what it replaced in localStorage['trails-undo'].
import { deflateSync, inflateSync, strToU8, strFromU8 } from 'three/examples/jsm/libs/fflate.module.js';
import { TRAILS, progress } from './trails.js';
import { importBuild } from './people/looks.js';

const HEAD = 'HIKER1', UNDO = 'trails-undo', LOADED = 'trails-loaded', LOOK = 'trails-hiker';
const DEVICE = ['quality', 'autoQ', 'nextQ', 'tooMuch', 'gfx'];          // graphics belong to the device, not to the hiker
const raw = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, get = (k) => { try { return JSON.parse(raw(k) || 'null'); } catch { return null; } };
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sum = (s) => { let h = 0x811c9dc5, g = 5381; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; g = (Math.imul(g, 33) + s.charCodeAt(i)) >>> 0; } return ((h ^ (g >>> 3)) >>> 0).toString(36).padStart(7, '0'); };

/* ---------- making one ---------- */
export function gather(photos) {
  const b = { app: 'trail-games', kind: 'backup', v: 1, at: Date.now(), hiker: get(LOOK), done: get('trails-done') || {}, hikes: {} };
  for (const t of TRAILS) {
    const h = get(t.id + '-hike-v1'); if (!isObj(h?.S) || !(h.S.hiked > 0.05 || h.S.name)) continue;
    const cfg = { ...h.cfg }; for (const k of DEVICE) delete cfg[k];
    const o = b.hikes[t.id] = { S: h.S, cfg }; if (raw(t.id + '-visitor')) o.id = raw(t.id + '-visitor'); if (raw(t.id + '-board-hide') === '1') o.hide = 1;      // id: the leaderboard only listens to the browser a hiker came from
    if (photos) { const p = get(t.id + '-hike-photos'); if (p) o.photos = p; }
    if (!b.hiker && isObj(h.S.look)) b.hiker = { look: h.S.look, name: h.S.name || '', from: t.id, t: 2 };
  }
  return b.hiker || Object.keys(b.hikes).length ? b : null;
}
export function toCode(b) {
  const u = deflateSync(strToU8(JSON.stringify(b)), { level: 9 }); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  const body = btoa(s).replace(/\+/g, '-').replace(/\//g, '.').replace(/=+$/, ''); return HEAD + body.length.toString(36).padStart(5, '0') + sum(body) + body;
}

/* ---------- reading one ---------- */
const text = (s) => s.slice(0, 4000).replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”');
function clean(v, d = 0) {
  if (typeof v === 'string') return text(v); if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (typeof v === 'boolean' || v === null) return v; if (d > 12 || v === undefined) return null;
  if (Array.isArray(v)) return v.slice(0, 5000).map((x) => clean(x, d + 1));
  const o = {}; for (const [k, x] of Object.entries(v)) { if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue; if (k === 'back' && typeof x === 'string') { try { o[k] = JSON.stringify(clean(JSON.parse(x), d + 1)); } catch { /* a side trip that cannot be read */ } continue; } o[text(k)] = clean(x, d + 1); } return o;
}
const look = (l) => { try { const src = JSON.parse(JSON.stringify(l)), L = importBuild(JSON.stringify(l)).look; if (Number.isFinite(src.pack?.style)) L.pack.style = src.pack.style; return clean(L); } catch { return null; } };
const real = (S) => { const v = S.visit?.back || S.fest?.back; if (!v) return S; try { return { ...S, ...JSON.parse(v) }; } catch { return S; } };      // the hike behind a scouting trip or a festival visit
function hike(h) {
  if (!isObj(h) || !isObj(h.S) || !Number.isFinite(h.S.s) || h.S.s < 0 || h.S.s > 6e6) return null; const S = clean(h.S);
  for (const k of ['visit', 'fest']) if (S[k]?.visit !== false && isObj(S[k]) && k === 'visit' && !S[k].back) delete S[k];
  for (const k of ['s', 'hiked', 'hour', 'water', 'food', 'energy', 'cash']) if (k in S && typeof S[k] !== 'number') delete S[k];
  for (const k of ['journal', 'custom', 'visited', 'skips']) if (k in S && !Array.isArray(S[k])) delete S[k]; for (const k of ['done', 'met', 'past', 'logs', 'boxes']) if (k in S && !isObj(S[k])) delete S[k];
  if (S.look) { S.look = look(h.S.look); if (!S.look) delete S.look; }
  const cfg = clean(isObj(h.cfg) ? h.cfg : {}); for (const k of DEVICE) delete cfg[k];
  const o = { S, cfg }; if (/^[A-Za-z0-9-]{16,64}$/.test(h.id || '')) o.id = h.id; if (h.hide) o.hide = 1;
  if (isObj(h.photos)) o.photos = Object.fromEntries(Object.entries(h.photos).filter(([k, v]) => /^p[a-z0-9]{4,24}$/.test(k) && typeof v === 'string' && v.length < 3e6 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)).slice(-30));
  return o;
}
// the text of a code, of a backup file, or of an exported hiker build. Throws an Error a player can read
export function read(input) {
  let j, s = String(input || '').trim(); if (!s) throw new Error('Paste your code first.');
  if (s[0] === '{') { try { j = JSON.parse(s); } catch { throw new Error('That file is damaged or not complete.'); } } else {
    s = s.replace(/[\s\u200b-\u200d\u2060\ufeff]/g, ''); const at = s.indexOf(HEAD); if (at < 0) throw new Error(`That is not a hiker code. It should start with ${HEAD}.`);
    s = s.slice(at + HEAD.length); const n = parseInt(s.slice(0, 5), 36), body = s.slice(12, 12 + n);
    if (!(n > 0) || body.length < n) throw new Error('Part of that code is missing. Copy the whole code again, right to the end.'); if (sum(body) !== s.slice(5, 12)) throw new Error('That code was changed on the way. Copy it again, or use the backup file.');
    try { const b = atob(body.replace(/-/g, '+').replace(/\./g, '/')); j = JSON.parse(strFromU8(inflateSync(Uint8Array.from(b, (c) => c.charCodeAt(0))))); } catch { throw new Error('That code could not be read.'); }
  }
  if (j?.kind === 'hiker-build') { const L = look(j.look); if (!L) throw new Error('That file has no hiker in it.'); return { at: 0, hiker: { look: L, name: '', from: '', t: 2 }, done: {}, hikes: {} }; }
  if (j?.app !== 'trail-games' || j.kind !== 'backup') throw new Error('That is not a backup from the trail games.'); if (j.v > 1) throw new Error('That backup is from a newer version of the game. Reload this page, then try again.');
  const out = { at: +j.at || 0, hiker: null, done: {}, hikes: {} }, L = isObj(j.hiker) && look(j.hiker.look);
  if (L) out.hiker = { look: L, name: text(String(j.hiker.name || '')).slice(0, 24), from: TRAILS.some((t) => t.id === j.hiker.from) ? j.hiker.from : '', t: +j.hiker.t || 2 };
  for (const t of TRAILS) { const h = isObj(j.hikes) && hike(j.hikes[t.id]); if (h) out.hikes[t.id] = h; const d = isObj(j.done) && j.done[t.id]; if (isObj(d)) out.done[t.id] = { name: text(String(d.name || '')).slice(0, 24), at: +d.at || 0 }; }
  if (!out.hiker && !Object.keys(out.hikes).length) throw new Error('That backup is empty.'); return out;
}

/* ---------- by short code ---------- */
const POST = (() => { try { const n = new URLSearchParams(location.search).get('net') || ''; return /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(n) ? n : ''; } catch { return ''; } })() || 'https://appalachian-trail.tonyispht.workers.dev';
const ABC = '23456789ABCDEFGHJKMNPQRSTVWXYZ', ROOM = 1.75e6;      // no 0 O, 1 I L or U. ROOM: bytes the server takes
const shortCode = (s) => { const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 8 && String(s).length < 24 && [...c].every((x) => ABC.includes(x)) ? c : ''; };
async function lock(code) {          // the code gives the name on the parcel and the key to it
  const k = await crypto.subtle.importKey('raw', strToU8(code), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: strToU8('trail-games-parcel-1'), iterations: 200000 }, k, 384));
  return { id: [...b.subarray(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join(''), key: await crypto.subtle.importKey('raw', b.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
const ask = async (id, o) => { try { return await fetch(`${POST}/parcel?id=${id}`, { cache: 'no-store', signal: AbortSignal.timeout(60000), ...o }); } catch { throw new Error('The game’s server could not be reached. Check your connection and try again.'); } };
export async function sendParcel() {
  if (!globalThis.crypto?.subtle) throw new Error('This browser cannot make a short code. Use the long code or the file.');
  const pack = (photos) => deflateSync(strToU8(JSON.stringify(gather(photos))), { level: 6 }); let u = pack(true), photos = true; if (u.length > ROOM) { u = pack(false); photos = false; } if (u.length > ROOM) throw new Error('This hiker is too big for a short code. Use the file.');
  for (let go = 0; go < 3; go++) {
    let code = ''; while (code.length < 8) { const n = crypto.getRandomValues(new Uint8Array(1))[0]; if (n < 240) code += ABC[n % 30]; }
    const { id, key } = await lock(code), iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, u)), body = new Uint8Array(12 + c.length); body.set(iv); body.set(c, 12);
    const r = await ask(id, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body }); if (r.ok) return { code, photos }; if (r.status === 409) continue;
    throw new Error(r.status === 429 ? 'That is a lot of codes in one hour. Try again later, or use the long code or the file.' : 'The server could not take it just now. Try again later, or use the long code or the file.');
  }
  throw new Error('That did not work. Please try again.');
}
export async function fetchParcel(code) {
  if (!globalThis.crypto?.subtle) throw new Error('This browser cannot open a short code. Use the long code or the file.');
  const { id, key } = await lock(code), r = await ask(id); if (r.status === 404) throw new Error('No hiker is waiting under that code. Check each letter and number. A code stops working after 2 days.'); if (r.status === 429) throw new Error('Too many tries. Wait a minute, then try again.'); if (!r.ok) throw new Error('The server could not answer just now. Try again in a moment.');
  try { const b = new Uint8Array(await r.arrayBuffer()); return strFromU8(inflateSync(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12))))); } catch { throw new Error('That hiker did not arrive in one piece. Try again, or make a new code.'); }
}

/* ---------- putting one back ---------- */
// pick = { hiker: true, at: true, ... }. Returns '' or a note about something that did not fit
export function load(b, pick) {
  const set = {}, t = Date.now(), old = b.hiker?.t || 0; let note = '';
  if (pick.hiker && b.hiker) set[LOOK] = JSON.stringify({ ...b.hiker, from: b.hiker.from || TRAILS[0].id, t });
  for (const T of TRAILS) {
    const h = b.hikes[T.id]; if (!h || !pick[T.id]) continue; const S = { ...h.S }, mine = get(T.id + '-hike-v1')?.cfg || {}, cfg = { ...h.cfg }; for (const k of DEVICE) if (k in mine) cfg[k] = mine[k];
    if (pick.hiker && b.hiker && (old === 1 || (S.lookT || 0) >= old)) S.lookT = t;                  // it already wore this hiker (or keeps its own from before hikers were shared)
    set[T.id + '-hike-v1'] = JSON.stringify({ S, cfg }); if (h.id) { set[T.id + '-visitor'] = h.id; set[T.id + '-board-hide'] = h.hide ? '1' : '0'; }
  }
  const done = { ...(get('trails-done') || {}) }; let d = 0; for (const id in b.done) if (!done[id] && (pick[id] || !b.hikes[id])) { done[id] = b.done[id]; d = 1; } if (d) set['trails-done'] = JSON.stringify(done);
  swap(set);
  for (const T of TRAILS) { const p = pick[T.id] && b.hikes[T.id]?.photos; if (!p || !Object.keys(p).length) continue; const have = { ...(get(T.id + '-hike-photos') || {}), ...p }, ids = Object.keys(have); while (ids.length > 30) delete have[ids.shift()]; try { localStorage.setItem(T.id + '-hike-photos', JSON.stringify(have)); } catch { note = 'Some photos did not fit on this device.'; } }
  return note;
}
function swap(set) {          // all of it or none of it, and what was there waits in UNDO
  const was = {}; for (const k in set) was[k] = raw(k);
  try { localStorage.removeItem(UNDO); for (const k in set) if (set[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, set[k]); } catch { for (const k in was) try { if (was[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, was[k]); } catch { /* as it was */ } throw new Error('This browser has no room to save it, or saving is switched off (a private window?).'); }
  try { localStorage.setItem(UNDO, JSON.stringify({ at: Date.now(), was })); } catch { /* no room for an undo */ }
}

/* ---------- the screen ---------- */
const CSS = `#backupBox{position:fixed;inset:0;z-index:17;overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(#16251c,#0b130e);padding:max(14px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));box-sizing:border-box;color:#f4efdc;text-align:left}
#backupBox .in{max-width:620px;margin:0 auto}#backupBox header{display:flex;align-items:center;gap:12px}#backupBox h2{font:700 clamp(22px,6vw,32px)/1.1 Georgia,serif;margin:0;flex:1}#backupBox h3{font:700 18px/1.2 Georgia,serif;margin:0 0 6px}#backupBox p{margin:4px 0 10px;font-size:14px;line-height:1.45;opacity:.9}
#backupBox section{margin:14px 0 0;padding:14px;border-radius:16px;background:rgba(240,232,200,.07);border:1px solid rgba(240,232,200,.16)}#backupBox button{min-height:48px;min-width:48px}#backupBox .row{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#backupBox .row button{flex:1 1 140px;font-size:15px}
#backupBox textarea{width:100%;box-sizing:border-box;height:84px;resize:vertical;border-radius:12px;border:1px solid rgba(240,232,200,.35);background:#0c140f;color:#f4efdc;font:13px/1.4 ui-monospace,monospace;padding:10px;word-break:break-all;user-select:text;-webkit-user-select:text}
#backupBox .short{font:700 clamp(30px,10vw,44px)/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;text-align:center;padding:12px 4px;margin:8px 0;border-radius:12px;background:#0c140f;color:#d8f0b4;white-space:nowrap;user-select:all;-webkit-user-select:all}#backupBox .short:empty{display:none}#backupBox .pk{display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 10px;margin:6px 0;border-radius:12px;background:rgba(0,0,0,.25);cursor:pointer}#backupBox .pk input{width:26px;height:26px;flex:none;accent-color:#a9cf7e}#backupBox .pk b{display:block;font-size:15px}#backupBox .pk small{display:block;font-size:13px;line-height:1.35;opacity:.85}#backupBox .pk small.w{color:#ffcf8a;opacity:1}
#backupBox .main{background:#a9cf7e;color:#10180f;font-weight:700}#backupBox .say{min-height:20px;font-size:14px;font-weight:600;margin:6px 0 0}#backupBox .say.bad{color:#ffb39c}#backupBox .say.ok{color:#bfe39a}#backupBox .fine{font-size:12.5px;opacity:.75;margin:6px 0 0}
#backupNote{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);z-index:18;width:max-content;max-width:88vw;box-sizing:border-box;padding:11px 18px;border-radius:22px;background:#a9cf7e;color:#10180f;font:600 14.5px/1.35 system-ui,sans-serif;text-align:center;pointer-events:none}`;
const style = () => { if (!document.getElementById('backupCss')) { const s = document.createElement('style'); s.id = 'backupCss'; s.textContent = CSS; document.head.appendChild(s); } };
const where = (id, S) => { const h = progress(id, real(S)); return h ? `mile ${h.mile.toFixed(1)}, day ${S.day || h.day || 1}` : 'not started yet'; }, WAY = { peaceful: 'Peaceful Walk', challenge: 'Real Hike' };
const line = (id, S) => { const h = progress(id, real(S)); return h ? `${WAY[h.mode] || 'Hike'}, mile ${h.mile.toFixed(1)} (${Math.max(1, Math.round(h.k * 100))}%)` : 'Just setting out'; };
const when = (at) => (at ? new Date(at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');

// X: { save() store the running hike first, freeze() stop saving because this page is about to reload, close() }
export function openBackup(X) {
  document.getElementById('backupBox')?.remove(); style(); try { X.save(); } catch { /* it saves itself every few seconds too */ }
  const el = document.createElement('div'), mine = gather(false), undo = get(UNDO); let got = null, code = ''; try { if (mine) code = toCode(mine); } catch { /* shown as nothing to copy */ }
  const who = mine?.hiker?.name || Object.values(mine?.hikes || {}).map((h) => h.S.name).find(Boolean) || 'Your hiker', hikes = mine ? TRAILS.filter((t) => mine.hikes[t.id]) : [];
  el.id = 'backupBox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Back up or move your hiker');
  const saveIt = code ? `<section><h3>💾 Save ${esc(who)}</h3><p>Your hiker${hikes.length ? ` and ${hikes.length === 1 ? 'your hike' : 'your hikes'} on the ${hikes.map((t) => t.name).join(', ').replace(/, ([^,]*)$/, ' and the $1')}` : ''}. </p>
    <div class="row"><button class="main" data-b="short">📱 Move to another device</button></div><div class="short" data-short data-raw></div><div class="say" data-say="short" role="status"></div><p class="fine">Gives you 8 letters and numbers to type on your phone or computer. Nothing to copy or send. It needs the internet and works for 2 days.</p>
    <p>Or keep a backup yourself: paste the long code, or open the file, in any of the four trail games.</p><div class="row"><button data-b="copy">📋 Copy long code</button><button data-b="file">💾 Save file</button><button data-b="share" hidden>📤 Send file</button></div><textarea readonly aria-label="Your long hiker code" data-code>${code}</textarea><div class="say" data-say="out" role="status"></div>
    <p class="fine">The file also keeps your journal photos. A backup is a snapshot, so make a new one after you hike on. Keep it to yourself: anyone who has it can load your hiker.</p></section>` : '';
  const loadIt = `<section><h3>📥 Load a hiker</h3><p>Type your 8-character code, paste a long one, or open your backup file. You will see what is in it before anything changes.</p><textarea aria-label="Your hiker code" placeholder="Code from your other device" autocapitalize="characters" autocomplete="off" spellcheck="false" data-in></textarea>
    <div class="row"><button class="main" data-b="find">🔎 Find my hiker</button><button data-b="paste">📋 Paste</button><button data-b="open">📂 Open file</button></div><input type="file" hidden data-file><div class="say" data-say="in" role="status"></div><div data-pick></div>${undo?.was ? `<div class="row"><button data-b="undo">↩ Undo the last load (${esc(when(undo.at))})</button></div>` : ''}</section>`;
  el.innerHTML = `<div class="in"><header><h2>Back up or move your hiker</h2><button data-b="x" aria-label="Close">✕</button></header>${saveIt + loadIt}</div>`;
  const $ = (q) => el.querySelector(q), say = (w, m, bad) => { const s = $(`[data-say=${w}]`); s.textContent = m; s.className = 'say ' + (bad ? 'bad' : 'ok'); };
  const shut = () => { el.remove(); removeEventListener('keydown', key, true); X.close?.(); }, key = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); shut(); } }; addEventListener('keydown', key, true);
  const file = () => new File([JSON.stringify(gather(true))], `hiker-backup-${(who.normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hiker')}-${new Date().toLocaleDateString('en-CA')}.txt`, { type: 'text/plain' });
  try { if (code && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [new File(['x'], 'x.txt', { type: 'text/plain' })] })) $('[data-b=share]').hidden = false; } catch { /* no sharing here */ }
  const leave = (m) => { X.freeze(); try { sessionStorage.setItem(LOADED, m); localStorage.setItem(LOADED, String(Date.now())); } catch { /* no note then */ } location.reload(); };
  let turn = 0;
  async function find(txt) {          // a short code is fetched first, anything else is read as it is
    const c = shortCode(txt), me = ++turn; if (!c) return show(txt); got = null; $('[data-pick]').innerHTML = ''; say('in', 'Looking for your hiker…');
    try { const t = await fetchParcel(c); if (me === turn) show(t); } catch (e) { if (me === turn) say('in', e.message, true); }
  }
  function show(txt) {
    got = null; $('[data-pick]').innerHTML = ''; try { got = read(txt); } catch (e) { return say('in', e.message, true); }
    say('in', `✓ Backup${got.hiker?.name ? ' of ' + got.hiker.name : ''}${got.at ? ', saved ' + when(got.at) : ''}`); let h = got.hiker ? `<label class="pk"><input type="checkbox" checked data-p="hiker"><span><b>🙂 The hiker${got.hiker.name ? ': ' + esc(got.hiker.name) : ''}</b><small>Looks and clothes, worn on every trail</small></span></label>` : '';
    for (const t of TRAILS) { const b = got.hikes[t.id]; if (!b) continue; const S = get(t.id + '-hike-v1')?.S, here = S && S.hiked > 1 && S, ahead = here && (real(here).hiked || 0) > (real(b.S).hiked || 0) + 0.1, np = Object.keys(b.photos || {}).length;
      h += `<label class="pk"><input type="checkbox"${ahead ? '' : ' checked'} data-p="${t.id}"><span><b>🥾 ${t.name}</b><small>${esc(line(t.id, b.S))}${np ? `, ${np} photo${np > 1 ? 's' : ''}` : ''}</small>${here ? `<small class="w">Replaces your hike here (${esc(where(t.id, here))})${ahead ? '. That one has walked further, so this is switched off' : ''}</small>` : ''}</span></label>`; }
    $('[data-pick]').innerHTML = h + '<div class="row"><button class="main" data-b="load">▶ Load my hiker</button></div>'; $('[data-b=load]').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  const copied = () => say('out', '✓ Code copied. Now paste it somewhere safe, like an email or a note to yourself.');
  const byHand = () => { const c = $('[data-code]'); c.focus(); c.select(); try { if (document.execCommand('copy')) return copied(); } catch { /* by hand then */ } say('out', 'The code is selected. Press and hold it, then choose Copy.', true); };
  const down = () => { const f = file(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('out', `✓ Saved ${f.name}`); };
  $('[data-in]').addEventListener('input', (e) => { const v = e.target.value; if (shortCode(v) || v.trim().length > 20) find(v); else { turn++; got = null; $('[data-pick]').innerHTML = ''; say('in', ''); } });
  $('[data-file]').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 60e6) return say('in', 'That file is too big to be a hiker backup.', true); $('[data-in]').value = ''; turn++; try { show(await f.text()); } catch { say('in', 'That file could not be opened.', true); } });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-b]')?.dataset.b; if (e.target.matches('[data-code]')) e.target.select(); if (!b) return;
    if (b === 'x') shut(); else if (b === 'copy') { if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(copied, byHand); else byHand(); } else if (b === 'file') down();
    else if (b === 'find') { const v = $('[data-in]').value; if (!shortCode(v) && v.trim() && v.trim().length < 20) say('in', 'A short code has 8 letters and numbers, like K7MP-4RTX. It never has 0, O, 1, I, L or U.', true); else find(v); }
    else if (b === 'short') { const k = $('[data-b=short]'); k.disabled = true; $('[data-short]').textContent = ''; say('short', 'Getting your hiker ready…'); sendParcel().then((r) => { $('[data-short]').textContent = r.code.slice(0, 4) + '-' + r.code.slice(4); say('short', `✓ On your other device open any of the trail games, choose 💾 Back up, and type this code under “Load a hiker”.${r.photos ? '' : ' Your journal photos were too big to come along: use the file to move those.'}`); }, (er) => say('short', er.message, true)).finally(() => { k.disabled = false; }); }
    else if (b === 'share') navigator.share({ files: [file()], title: 'Hiker backup' }).catch((er) => { if (er?.name !== 'AbortError') down(); });
    else if (b === 'open') $('[data-file]').click(); else if (b === 'paste') { const no = () => { $('[data-in]').focus(); say('in', 'Press and hold in the box, then choose Paste.', true); }; if (navigator.clipboard?.readText) navigator.clipboard.readText().then((v) => { $('[data-in]').value = v.length < 4e5 ? v : ''; find(v); }, no); else no(); }
    else if (b === 'load' && got) { const pick = {}; el.querySelectorAll('[data-p]').forEach((c) => { pick[c.dataset.p] = c.checked; }); if (!Object.values(pick).some(Boolean)) return say('in', 'Tick something to load first.', true); try { X.freeze(); const n = load(got, pick); leave(`✓ ${got.hiker?.name || 'Your hiker'} is ready to hike. ${n}`); } catch (er) { X.freeze(false); say('in', er.message, true); } }
    else if (b === 'undo') { try { X.freeze(); swap(undo.was); leave('↩ Back to how it was before'); } catch (er) { X.freeze(false); say('in', er.message, true); } }
  });
  document.body.appendChild(el); $('[data-b=x]').focus({ preventScroll: true });
}
// after the reload: say that it worked
export function backupNote() { let m = ''; try { m = sessionStorage.getItem(LOADED); sessionStorage.removeItem(LOADED); } catch { /* private */ } if (!m) return; style(); const n = document.createElement('div'); n.id = 'backupNote'; n.setAttribute('role', 'status'); n.textContent = m; document.body.appendChild(n); setTimeout(() => n.remove(), 7000); }
export const BACKUP_KEY = LOADED;      // another tab loaded a backup: this one must reload instead of saving its old hike over it
