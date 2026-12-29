// "Linked devices", the same file in every trail game. Optional: nothing here runs until the player links. One copy of the hiker and of the hike on every trail
// waits online and follows the player from phone to computer; every device keeps its own full save, so the games still work without a signal.
// localStorage['trails-link'] = { k: the key (also the recovery code), rev: online version this device last matched, base: what each trail looked like then,
// sent: fingerprint of what was last sent, at: when, pend: the last thing sent without an answer yet }.
// Server: /link of the appalachian-trail worker, for all four games. It takes a save only when it builds on the newest one (rev), so an old tab can never write
// over newer miles. What it stores is locked with the key, which it never sees. Photos stay on the device they were taken on (too big).
// Trails are compared one by one: changed on one side only = that side wins; walked on both = the player is asked. Never pick for them.
import { TRAILS } from './trails.js';
import { ABC, ask, esc, gather, get, line, read, real, dropParcel, seal, sendText, sum, swap, unseal, LOADED, LOOK, DEVICE, style } from './backup.js';
import { readSpirit, mergeSpirit, writeSpirit } from './spirits.js';

const KEY = 'trails-link', LEN = 25, EVERY = 5 * 60e3, BIG = 1.1e6, box = {};
const put = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };
const kind = () => (/iPad|Tablet/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)) ? 'tablet' : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'phone' : 'computer');
const DEV = ['phone', 'tablet', 'computer'];
export const isKey = (s) => { const c = String(s || '').toUpperCase().replace(/[\s-]/g, ''); return c.length === LEN && [...c].every((x) => ABC.includes(x)) ? c : ''; };
const pretty = (k) => k.match(/.{5}/g).join('-');
function newKey() { let k = ''; while (k.length < LEN) { const n = crypto.getRandomValues(new Uint8Array(1))[0]; if (n < 240) k += ABC[n % 30]; } return k; }
async function keys(k) {                                   // the player's key gives the name of the copy online and the key to it. It is random and long, so no slow hashing
  if (box.k === k) return box; const m = await crypto.subtle.importKey('raw', new TextEncoder().encode(k), 'HKDF', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new TextEncoder().encode('trail-games-link-1'), info: new Uint8Array() }, m, 384));
  box.id = [...b.subarray(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join(''); box.key = await crypto.subtle.importKey('raw', b.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']); box.k = k; return box;
}

/* ---------- comparing ---------- */
// what counts as having played: not the clock, which moves by itself. S.hiked and S.s are metres; compared in miles, a hair off is the same
const mark = (S0) => { const S = real(S0); return [(+S.hiked || 0) / 1609.344, (+S.s || 0) / 1609.344, (+S.nights || 0) + (+S.zeros || 0), (+S.cash || 0) / 20, +S.food || 0, (S.journal || []).length, `${S.mode}|${S.name}|${S.route}|${S.leg}|${sum(JSON.stringify(S.gear || 0))}`]; };
const alike = (a, b) => !!a && !!b && a.every((v, i) => (typeof v === 'number' ? Math.abs(v - b[i]) < 0.06 : v === b[i]));
function mine() {                                          // this device's side: to send, and as the other device will read it
  const b = gather(false); if (!b) return null; const { at, ...rest } = b, seen = read(JSON.stringify(b)); return { b, seen, hash: sum(JSON.stringify(rest)), base: Object.fromEntries(Object.entries(seen.hikes).map(([id, h]) => [id, mark(h.S)])) };
}
function plan(them, base, me) {
  const p = { take: [], ask: [] };
  for (const { id } of TRAILS) {
    const r = them.hikes[id], l = me?.seen.hikes[id]; if (!r) continue; if (!l) { p.take.push(id); continue; } const a = mark(l.S), b = mark(r.S); if (alike(a, b)) continue;
    const old = base[id]; if (old && alike(b, old)) continue; if ((old && alike(a, old)) || (!old && !(real(l.S).hiked > 80))) p.take.push(id); else p.ask.push(id);
  }
  return p;
}
function take(them, ids) {                                 // write the online side of these trails here. Returns how many trails changed
  const set = {}; for (const id of ids) { const h = them.hikes[id], own = get(id + '-hike-v1')?.cfg || {}, cfg = { ...h.cfg }; for (const k of DEVICE) if (k in own) cfg[k] = own[k]; set[id + '-hike-v1'] = JSON.stringify({ S: h.S, cfg }); if (h.id) { set[id + '-visitor'] = h.id; set[id + '-board-hide'] = h.hide ? '1' : '0'; } }
  if (ids.length) swap(set);
  const L = get(LOOK); if (them.hiker && (them.hiker.t || 0) > (L?.t || 0)) try { localStorage.setItem(LOOK, JSON.stringify({ ...them.hiker, from: them.hiker.from || TRAILS[0].id })); } catch { /* next time */ }
  const done = { ...(get('trails-done') || {}) }; let d = 0; for (const id in them.done) if (!done[id]) { done[id] = them.done[id]; d = 1; } if (d) try { localStorage.setItem('trails-done', JSON.stringify(done)); } catch { /* next time */ }
  if (them.spirit) writeSpirit(mergeSpirit(readSpirit(), them.spirit));
  if (ids.length) try { localStorage.setItem(LOADED, String(Date.now())); } catch { /* other tabs find out later */ }
  return ids.length;
}

/* ---------- the server ---------- */
class Gone extends Error {}
async function pull(k, rev) {                              // null = nothing newer
  const { id, key } = await keys(k), r = await ask(id, {}, 'link', '&rev=' + rev); if (r.status === 204) return null; if (r.status === 404) throw new Gone('Nothing is saved online under that code. Check each letter and number.');
  if (!r.ok) throw new Error(r.status === 429 ? 'Too many tries. Wait a few minutes, then try again.' : 'The server could not answer just now. Your hike is still saved on this device.');
  const n = +r.headers.get('x-rev'), t = await unseal(key, new Uint8Array(await r.arrayBuffer())), j = JSON.parse(t); if (!(n > 0)) throw new Error('The server could not answer just now. Try again later.');
  return { rev: n, them: read(t), n: String(j.n || ''), at: +j.at || 0, dev: DEV.includes(j.dev) ? j.dev : 'other device' };
}
async function push(L, me, last) {                         // 'ok', or 'old' when another device was here first
  const { id, key } = await keys(L.k), n = newKey().slice(0, 10), body = await seal(key, JSON.stringify({ ...me.b, n, dev: kind() })); if (body.length > BIG) throw new Error('Your hikes are too big to save online.');
  put({ ...L, pend: { n, base: me.base, sent: me.hash } });
  const r = await ask(id, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body, keepalive: !!last && body.length < 60000 }, 'link', '&rev=' + (L.rev || 0)); if (r.status === 409) return 'old'; if (r.status === 404) throw new Gone('');
  if (!r.ok) throw new Error(r.status === 429 || r.status === 503 ? 'Online saving is busy right now. Your hike is still saved on this device.' : 'The server could not save just now. Your hike is still saved on this device.');
  const v = await r.json(), now = get(KEY); if (now?.k === L.k || !now) { if (now || L.fresh) put({ k: L.k, rev: v.rev, base: me.base, sent: me.hash, at: Date.now() }); } return 'ok';
}

/* ---------- asking the player ---------- */
const NAME = (id) => TRAILS.find((t) => t.id === id).name;
const choices = (ids, me, r) => ids.map((id) => { const a = me.seen.hikes[id].S, b = r.them.hikes[id].S, far = (real(b).hiked || 0) > (real(a).hiked || 0), one = (v, t, S, on) => `<label class="pk"><input type="radio" name="lk-${id}" value="${v}"${on ? ' checked' : ''}><span><b>${t}</b><small>${esc(line(id, S))}, day ${+S.day || 1}, ${((+real(S).hiked || 0) / 1609.344).toFixed(1)} miles walked</small></span></label>`; return `<h3 class="lkh">🥾 ${NAME(id)}</h3>${one('here', `This ${kind()}`, a, !far)}${one('there', `Your ${r.dev === kind() ? 'other ' + r.dev : r.dev}`, b, far)}`; }).join('');
const picked = (el, ids) => ids.filter((id) => el.querySelector(`[name="lk-${id}"]:checked`)?.value === 'there');
function question(ids, me, r) {
  return new Promise((ok) => {
    style(); document.getElementById('linkAsk')?.remove(); const el = document.createElement('div'); el.id = 'linkAsk'; el.className = 'backupBox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Which hike do you want to keep?');
    el.innerHTML = `<div class="in"><h2>Which hike do you want to keep?</h2><section><p>You hiked on two devices since they last matched. Pick the one to go on with. The other one is replaced.</p>${choices(ids, me, r)}<div class="row"><button class="main">▶ Go on with this</button></div></section></div>`;
    const stop = (e) => e.stopPropagation(); addEventListener('keydown', stop, true); el.querySelector('.main').onclick = () => { const p = picked(el, ids); removeEventListener('keydown', stop, true); el.remove(); ok(p); }; document.body.appendChild(el);
  });
}

/* ---------- keeping in step ---------- */
// X: { here: this trail's id, save() store the running hike, freeze(v) stop saving, pause() stop walking, note(text) }
export function startLink(X, off) {
  let busy = null, asked = 0, sent = 0, input = Date.now(), booting = !off && !!get(KEY)?.k, trouble = '', behind = false; const L0 = () => { const L = get(KEY); return L?.k ? L : null; };
  if (off) booting = false;
  const story = (r, ids) => { const h = r.them.hikes[ids.includes(X.here) ? X.here : ids[0]]; return `✓ Picked up from your ${r.dev === kind() ? 'other ' + r.dev : r.dev}${h ? `: ${ids.includes(X.here) ? '' : NAME(ids[0]) + ', '}mile ${(real(h.S).s / 1609.344).toFixed(1)}` : ''}`; };
  function again(m) { X.freeze(true); try { sessionStorage.setItem(LOADED, m); } catch { /* no note then */ } location.reload(); }
  // one round. early = still loading, so nothing has read the hike yet and nobody can be asked
  async function round(look, o) {
    let L = L0(); if (!L) return; if (!o.early) X.save();
    if (look) {
      asked = Date.now(); const r = await pull(L.k, L.rev || 0); L = L0(); if (!L) return; behind = false;
      if (r) {
        if (o.early && !o.early.open) { behind = true; return; } if (!o.early) X.save(); const me = mine(); if (L.pend && r.n === L.pend.n) L = { ...L, base: L.pend.base, sent: L.pend.sent };      // our own last save, whose answer never came back
        const p = plan(r.them, L.base || {}, me); if (p.ask.length && (o.early || document.hidden)) { behind = true; return; }
        let ids = p.take; if (p.ask.length) { X.pause(); X.freeze(true); try { ids = ids.concat(await question(p.ask, me, r)); } finally { X.freeze(false); } }
        const here = ids.includes(X.here); if (here && !o.early) X.freeze(true); try { take(r.them, ids); } catch (e) { X.freeze(false); throw e; }
        const base = Object.fromEntries(Object.entries(r.them.hikes).map(([id, h]) => [id, mark(h.S)])), now = mine(); L = { k: L.k, rev: r.rev, base, sent: '', at: r.at || Date.now() };
        if (!put(L)) throw new Error('This browser has no room to save.');
        if (now && !p.ask.length && Object.keys(now.base).every((id) => alike(now.base[id], base[id]))) { L.sent = now.hash; put(L); }
        if (here) { const m = story(r, ids); if (o.early) { o.early.took = true; try { sessionStorage.setItem(LOADED, m); } catch { /* quiet */ } } else return again(m); } else if (ids.length && !o.early) X.note(story(r, ids));
      }
    }
    if (o.early) return; const me = mine(); if (!me || me.hash === L.sent) return; sent = Date.now();
    if ((await push(L, me, o.last)) === 'old') { behind = true; if (!o.last && !o.twice) return round(true, { ...o, twice: 1 }); }
  }
  async function sync(look, o = {}) {
    if (off || !L0()) return; while (busy) await busy;          // one at a time, and never skipped: what is waiting may be newer than what is on its way
    if (!L0() || !globalThis.crypto?.subtle) return;
    busy = round(look, o).then(() => { trouble = ''; }, (e) => { if (e instanceof Gone) { localStorage.removeItem(KEY); X.note('Your devices are no longer linked. Your hike is still saved here'); } else trouble = e?.message || 'No connection.'; }).finally(() => { busy = null; }); return busy;
  }
  if (!off) {
    document.addEventListener('visibilitychange', () => { if (booting) return; if (document.hidden) sync(false, { last: 1 }); else if (behind || Date.now() - asked > 15e3) sync(true); });
    addEventListener('pageshow', (e) => { if (e.persisted) sync(true); }); addEventListener('online', () => { if (!booting) sync(true); });
    addEventListener('pointerdown', () => { const n = Date.now(); if (n - input > 18e4 && n - asked > 6e4 && !booting) sync(true); input = n; }, true);      // back at a screen that was left on
    document.addEventListener('click', (e) => { if (e.target.closest?.('#menuBtn') && Date.now() - sent > 6e4) sync(false); });
    setInterval(() => { if (!booting && !document.hidden && Date.now() - Math.max(sent, asked) > EVERY) sync(behind); }, 30e3);
  }
  const early = { open: true, took: false }, first = booting ? sync(true, { early }) : null;
  return {
    // while the game loads: wait a moment for the newest hike. True = the save on this device was renewed, read it again
    async early() { if (!first) return false; await Promise.race([first, new Promise((r) => setTimeout(r, 4000))]); early.open = false; return early.took; },
    // the title page is up. What could not be settled while loading is settled now
    ready() { if (!booting) return; booting = false; if (behind || trouble || busy) (busy || Promise.resolve()).then(() => sync(true)); },
    on: () => !!L0(), isKey, sync,
    status() { const L = L0(); if (!L) return ''; if (trouble) return trouble; const m = Math.round((Date.now() - (L.at || 0)) / 60e3); return L.at ? `Last saved online ${m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(L.at).toLocaleDateString()}.` : 'Not saved online yet.'; },
    key: () => pretty(L0()?.k || ''),
    // a code for the next device. The first time it also starts the online copy
    async code() {
      if (!globalThis.crypto?.subtle) throw new Error('This browser cannot link devices.'); let L = L0(); if (!L) { X.save(); const me = mine(); if (!me) throw new Error('Start a hike first, then link your devices.'); const k = newKey(); try { await push({ k, rev: 0, fresh: 1 }, me); } catch (e) { localStorage.removeItem(KEY); throw e; } L = L0(); if (!L) throw new Error('This browser has no room to save.'); }
      return sendText(JSON.stringify({ app: 'trail-games', kind: 'link', k: L.k }));
    },
    // the other end: look first, join when the player says so
    async peek(k) { X.save(); const r = await pull(k, 0), me = mine(), p = plan(r.them, {}, me), all = Object.keys(r.them.hikes); return { ask: p.ask, html: `<p>Links this ${kind()} with your ${r.dev === kind() ? 'other ' + r.dev : r.dev}. From then on your hiker${all.length ? ` and your hike on the ${all.map(NAME).join(', ').replace(/, ([^,]*)$/, ' and the $1')}` : ''} follow you to both.</p>${p.ask.length ? '<p>You have a hike on both devices. Pick the one to go on with. The other one is replaced.</p>' + choices(p.ask, me, r) : ''}`,
      async join(el, code) {
        X.save(); const ids = p.take.concat(picked(el, p.ask)); X.freeze(true); try { take(r.them, ids); if (!put({ k, rev: r.rev, base: Object.fromEntries(Object.entries(r.them.hikes).map(([id, h]) => [id, mark(h.S)])), sent: '', at: r.at })) throw new Error('This browser has no room to save.'); const me2 = mine(); if (me2) await push(L0(), me2).catch(() => {}); } catch (e) { X.freeze(false); throw e; }
        if (code) await dropParcel(code); again('🔗 Your devices are linked');
      } }; },
    leave() { localStorage.removeItem(KEY); trouble = ''; },
    async wipe() { const L = L0(); if (!L) return; const { id } = await keys(L.k), r = await ask(id, { method: 'DELETE' }, 'link'); if (!r.ok) throw new Error('The server could not delete it just now. Try again later.'); localStorage.removeItem(KEY); trouble = ''; }
  };
}
