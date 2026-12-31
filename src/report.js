// "Report a problem": one tap, a picture of the game, a sentence, send. Same file in all four trail games (2026-12-25).
// The picture is taken when the menu opens (snap), so it shows what the player was looking at. Reports go to this game's own stats server
// (POST /api/report) and show in the inbox of the all-trails dashboard; the owner's phone gets an alert.
// Without a signal, or when the server is down, a report waits in IndexedDB (never localStorage: a picture is too big for it) and goes out by itself later.
// Everything that is sent is listed for the player under "What gets sent". Never add adminKey, the save or anything about where they really are.
import { startReplies } from './replies.js';
import { paintUi } from './uishot.js';
const KINDS = [['stuck', '🪤 I’m stuck'], ['looks', '👀 Looks wrong'], ['controls', '👆 Buttons or controls'], ['lost', '💾 Lost progress'], ['slow', '🐢 Slow or crashes'], ['idea', '💡 Idea'], ['other', 'Something else']];
const SAY = { stuck: 'Where are you stuck, and what have you tried?', looks: 'What looks wrong? Circle it on the picture if that helps.', controls: 'Which button, and what did it do?', lost: 'What went missing, and when did you last see it?', slow: 'When does it get slow or stop?', idea: 'What would you love to see?', other: 'Tell us what happened.' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- errors, noted from the first moment ---------- */
const errors = [];
const note = (m) => { const t = String(m || '').replace(/\s+/g, ' ').slice(0, 300); if (!t) return; const e = errors.find((x) => x.t === t); if (e) e.n++; else { errors.push({ t, n: 1, at: Math.round(performance.now() / 1000) }); if (errors.length > 6) errors.shift(); } };
addEventListener('error', (e) => { if (e.message) note(`${e.message} ${(e.error?.stack || '').split('\n').slice(1, 3).join(' ')}`); });
addEventListener('unhandledrejection', (e) => note(`promise: ${e.reason?.message || e.reason} ${(e.reason?.stack || '').split('\n').slice(1, 3).join(' ')}`));
document.addEventListener('webglcontextlost', () => note('the graphics were lost (webglcontextlost)'), true);

/* ---------- reports waiting for a signal ---------- */
const db = () => new Promise((ok, no) => { const r = indexedDB.open('trails-reports', 1); r.onupgradeneeded = () => r.result.createObjectStore('wait', { keyPath: 'key' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('wait', mode), q = f(t.objectStore('wait')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
// { id } = arrived, { error } = the server said no, null = could not reach it (try again later)
async function post(api, b) {
  try {
    const r = await fetch(`${api}/api/report`, { method: 'POST', body: JSON.stringify(b), signal: AbortSignal.timeout?.(30000) }); let a = {}; try { a = await r.json(); } catch { /* not ours */ }
    return r.ok && a.id ? { id: a.id } : r.status >= 500 || !a.error ? null : { error: a.error, later: r.status === 429 };
  } catch { return null; }
}
let flushing = false;
async function flush(done) {
  if (flushing || navigator.onLine === false) return; flushing = true;
  try { for (const w of await store('readonly', (s) => s.getAll())) { if (Date.now() - w.at > 14 * 864e5) { await store('readwrite', (s) => s.delete(w.key)); continue; } const a = await post(w.api, w.body); if (!a || a.later) break; await store('readwrite', (s) => s.delete(w.key)); if (a.id) done(a.id); } } catch { /* private window: nothing was kept */ }
  flushing = false;
}

/* ---------- pictures ---------- */
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const fit = (src, w, h, max) => { const k = Math.min(1, max / Math.max(w, h)), c = canvas(w * k, h * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; };
function pack(c) { let q = 0.74, s = c, u = ''; for (let i = 0; i < 7; i++) { u = s.toDataURL('image/jpeg', q); if (u.length < 330000) return u; if (q > 0.5) q -= 0.12; else s = fit(s, s.width, s.height, Math.max(s.width, s.height) * 0.8); } return u.length < 400000 ? u : ''; }
const fromFile = (f) => new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { ok(fit(i, i.naturalWidth, i.naturalHeight, 1600)); URL.revokeObjectURL(u); }; i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u; });

const CSS = `#reportBox{position:fixed;inset:0;z-index:22;overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(#16251c,#0b130e);padding:max(14px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));box-sizing:border-box;color:#f4efdc;text-align:left;touch-action:pan-y}
#reportBox .in{max-width:620px;margin:0 auto}#reportBox header{display:flex;align-items:center;gap:12px;margin-bottom:10px}#reportBox h2{font:700 clamp(22px,6vw,30px)/1.1 Georgia,serif;margin:0;flex:1}#reportBox p{margin:8px 0;font-size:14px;line-height:1.45;opacity:.9}#reportBox button{min-height:46px;min-width:46px}
#reportBox .pic{position:relative;display:flex;justify-content:center;background:#000;border-radius:14px;overflow:hidden}#reportBox .pic canvas{display:block;max-width:100%;max-height:min(27vh,300px)}#reportBox .pic.pen{outline:3px solid #ffcf3f;outline-offset:-3px}#reportBox .pic.pen canvas{touch-action:none;cursor:crosshair}#reportBox .none{padding:16px;margin:0;opacity:.75}
#reportBox .row{display:flex;flex-wrap:wrap;gap:7px;margin:7px 0;border:0;padding:0}#reportBox .row button{flex:1 1 auto;font-size:14px;padding:8px 10px}#reportBox [aria-pressed=true]{background:#f1d98c;color:#1d2417;font-weight:700}
#reportBox label{display:block;font:600 14.5px system-ui,sans-serif;margin:12px 0 5px}#reportBox textarea,#reportBox input[type=text]{width:100%;box-sizing:border-box;border-radius:12px;border:1px solid rgba(240,232,200,.4);background:#0c140f;color:#f4efdc;font:16px/1.4 system-ui,sans-serif;padding:11px 12px;user-select:text;-webkit-user-select:text}#reportBox textarea{height:96px;resize:vertical}
#reportBox details{margin:12px 0;font-size:13.5px}#reportBox summary{cursor:pointer;min-height:36px;display:flex;align-items:center;text-decoration:underline;text-underline-offset:3px}#reportBox dl{display:grid;grid-template-columns:auto 1fr;gap:3px 14px;margin:4px 0;opacity:.85}#reportBox dt{opacity:.75}#reportBox dd{margin:0;overflow-wrap:anywhere}
#reportBox .send{position:sticky;bottom:0;padding:10px 0;background:linear-gradient(rgba(12,20,15,0),#0d1610 30%)}#reportBox .main{width:100%;background:#a9cf7e;color:#10180f;font-weight:700;font-size:17px;min-height:54px}#reportBox .say{min-height:20px;margin:0 0 6px;font-weight:600;color:#ffb39c;opacity:1}#reportBox .done{text-align:center;padding:14vh 0}#reportBox .done b{display:block;font:700 28px/1.2 Georgia,serif;margin-bottom:10px}`;

// X: api, site, skip (never send), shot() = canvas of the 3D view, info() = plain facts, toast, close(), owner(), ready(), go(mile, label, hour, weather)
export function startReport(X) {
  let last = null, lastAt = 0;
  const snap = () => { if (X.skip) return; try { last = X.shot(); lastAt = Date.now(); } catch { last = null; } if (last) try { last = paintUi(last); } catch (e) { note(`report picture: ${e.message}`); } };
  const facts = () => { let f = {}; try { f = X.info() || {}; } catch (e) { note(`report info: ${e.message}`); } let v = ''; try { v = document.querySelector('meta[name="game-version"]')?.content || ''; } catch { /* none */ }
    return { ...f, v, screen: `${innerWidth}x${innerHeight} @${Math.round((devicePixelRatio || 1) * 100) / 100}`, ua: navigator.userAgent.slice(0, 200), app: matchMedia('(display-mode: standalone)').matches, open: Math.round(performance.now() / 60000), errors: errors.map((e) => `${e.t}${e.n > 1 ? ` (x${e.n})` : ''} at ${e.at}s`) }; };
  const replies = startReplies({ api: X.api, site: X.site, visitor: X.visitor, skip: X.skip, soon: X.soon, write: (label) => { last = null; open(`About ${label}: `); } });
  function open(first = '') {
    const pic0 = last && Date.now() - lastAt < 10 * 60e3 ? last : null, info = facts(), key = crypto.randomUUID ? crypto.randomUUID() : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 14);
    let pic = pic0, strokes = [], pen = false, kind = '', busy = false, fps = 0;
    if (!document.getElementById('reportCss')) { const s = document.createElement('style'); s.id = 'reportCss'; s.textContent = CSS; document.head.appendChild(s); }
    document.getElementById('reportBox')?.remove(); const el = document.createElement('div'); el.id = 'reportBox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Report a problem');
    el.innerHTML = `<div class="in"><header><h2>🐞 Report a problem</h2><button data-r="x" aria-label="Close">✕</button></header><div class="old"></div><div class="stw"></div>
      <div class="pic"></div><div class="row"><button data-r="pen" aria-pressed="false">✏️ Circle it</button><button data-r="undo" hidden>↩ Undo</button><button data-r="file">🖼️ Use my own picture</button><button data-r="no">No picture</button></div><input type="file" accept="image/*" hidden>
      <label id="rk">What is it about?</label><div class="row" role="group" aria-labelledby="rk">${KINDS.map(([k, t]) => `<button data-k="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
      <label for="rt">What went wrong?</label><textarea id="rt" maxlength="1000" placeholder="${SAY.other}"></textarea>
      <p>If we can answer, you’ll read it here in the game, on this device.</p><label for="rc">Your email, if you’d rather get it there (optional)</label><input type="text" id="rc" maxlength="80" autocomplete="email" autocapitalize="off" inputmode="email">
      <details><summary>What gets sent</summary><p>Your message, the picture above and these facts about the game. They go only to the person who makes it, with a random number for this browser, so an answer finds its way back.</p><dl>${Object.entries({ 'Trail name': info.name, Trail: info.trail, Mile: info.mile, 'Game day and time': info.clock, 'Kind of hike': info.hike, 'Your hiker’s weight': info.weight, 'Doing': info.doing, Weather: info.wx, 'Graphics level': info.q, 'Game version': info.v, Screen: info.screen, 'Phone and browser': info.ua, 'Errors noted': info.errors.length ? info.errors.join(' | ') : 'none' }).filter(([, v]) => v !== undefined && v !== '').map(([a, b]) => `<dt>${a}</dt><dd data-raw>${esc(b)}</dd>`).join('')}</dl></details>
      <div class="send"><p class="say" role="alert"></p><button class="main" data-r="send">Send report</button></div></div>`;
    const $ = (q) => el.querySelector(q), say = (m) => { $('.say').textContent = m; }, view = $('.pic');
    const shut = () => { el.remove(); removeEventListener('keydown', keys, true); last = null; X.close?.(); }, keys = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); if (!busy) shut(); } }; addEventListener('keydown', keys, true);
    const ink = (g, w) => { g.lineCap = g.lineJoin = 'round'; for (const [c, k] of [['#000', 1.7], ['#ffcf3f', 1]]) { g.strokeStyle = c; g.lineWidth = Math.max(3, w * 0.009) * k; for (const s of strokes) { g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (s.length === 1) g.lineTo(s[0][0] + 0.1, s[0][1]); g.stroke(); } } };
    let show = null; const draw = () => { if (!show) return; const g = show.getContext('2d'); g.drawImage(pic, 0, 0); ink(g, show.width); };
    function paint() {
      view.innerHTML = ''; show = null; strokes = []; const has = !!pic; for (const k of ['pen', 'no']) $(`[data-r=${k}]`).hidden = !has; $('[data-r=undo]').hidden = true; setPen(false);
      if (!has) { view.innerHTML = '<p class="none">No picture. You can add a screenshot of your own.</p>'; return; }
      show = canvas(pic.width, pic.height); draw(); view.appendChild(show); let on = null; const at = (e) => { const r = show.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * show.width, (e.clientY - r.top) / r.height * show.height]; };
      show.onpointerdown = (e) => { if (!pen) return; e.preventDefault(); try { show.setPointerCapture(e.pointerId); } catch { /* fine */ } on = [at(e)]; strokes.push(on); draw(); $('[data-r=undo]').hidden = false; };
      show.onpointermove = (e) => { if (on) { on.push(at(e)); draw(); } }; show.onpointerup = show.onpointercancel = () => { on = null; };
    }
    const setPen = (v) => { pen = v; view.classList.toggle('pen', v); const b = $('[data-r=pen]'); b.setAttribute('aria-pressed', v); b.textContent = v ? '✏️ Draw on the picture' : '✏️ Circle it'; };
    async function send() {
      const text = $('#rt').value.trim(); if (busy) return; if (text.length < 3 && !kind) { say('Say what it is about, or type a few words.'); return; } if (text.length < 3 && kind !== 'slow') { say('Add a few words so we know what to look for.'); $('#rt').focus(); return; }
      busy = true; const b = $('[data-r=send]'); b.disabled = true; b.textContent = 'Sending…'; say('');
      let img = ''; if (show) { try { img = pack(show); } catch { /* sent without it */ } }
      let visitor = ''; try { visitor = localStorage.getItem(X.visitor) || ''; } catch { /* blocked */ }
      const body = { key, site: X.site, visitor, kind: kind || 'other', text, contact: $('#rc').value.trim(), img, info: { ...info, fps } }, a = X.skip ? { id: 'TEST' } : await post(X.api, body);
      if (a?.error) { busy = false; b.disabled = false; b.textContent = 'Send report'; say(a.error); return; }
      let kept = false; if (!a) { try { await store('readwrite', (s) => s.put({ key, at: Date.now(), api: X.api, body })); kept = true; } catch { /* private window */ } if (!kept) { busy = false; b.disabled = false; b.textContent = 'Try again'; say('That did not go through. Check your connection and try again.'); return; } }
      if (a) replies.sent(); busy = false; $('.in').innerHTML = `<div class="done" role="status"><b>${a ? 'Thank you!' : 'Saved for later'}</b><p>${a ? `Your report arrived. Its number is <strong data-raw>${esc(a.id)}</strong>.` : 'The server can’t be reached right now. Your report will send itself when you’re back online and playing.'}</p><button class="main" data-r="x">Back to the trail</button></div>`; $('[data-r=x]').focus({ preventScroll: true });
    }
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const r = b.dataset.r, k = b.dataset.k;
      if (k) { kind = kind === k ? '' : k; el.querySelectorAll('[data-k]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === kind)); $('#rt').placeholder = SAY[kind || 'other']; say(''); }
      if (r === 'x' && !busy) shut(); else if (r === 'pen') setPen(!pen); else if (r === 'undo') { strokes.pop(); draw(); b.hidden = !strokes.length; } else if (r === 'no') { pic = null; paint(); } else if (r === 'file') $('input[type=file]').click(); else if (r === 'send') send();
    });
    $('input[type=file]').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { pic = await fromFile(f); paint(); say(''); } catch { say('That picture could not be opened.'); } };
    document.body.appendChild(el); paint(); replies.fill(el.querySelector('.old'), el.querySelector('.stw')); if (typeof first === 'string' && first) $('#rt').value = first; $('[data-r=x]').focus({ preventScroll: true });
    { let n = 0, t0 = 0; const tick = (t) => { t0 ||= t; n++; if (t - t0 < 1500) requestAnimationFrame(tick); else fps = Math.round((n - 1) * 1000 / (t - t0)); }; requestAnimationFrame(tick); }
  }
  if (!X.skip) { const tell = (id) => X.toast('🐞 Your report arrived', `number ${id}, thank you`, 5); setTimeout(() => flush(tell), 9000); addEventListener('online', () => setTimeout(() => flush(tell), 1500)); }
  // the owner's "Go there" link from the dashboard: #report=mile,hour,weather,label. It is a look around: the owner's own hike waits
  const go = decodeURIComponent(location.hash).match(/^#report=([\d.]+),([\d.]*),([a-z]*),([A-Z]{2,3}-\d+)$/);
  if (go && X.owner()) { history.replaceState(null, '', location.pathname + location.search); X.toast('🐞 ' + go[4], 'start your hike and you’ll be taken there', 8); const t = setInterval(() => { if (!X.ready()) return; clearInterval(t); setTimeout(() => X.go(+go[1], go[4], go[2] === '' ? null : +go[2], go[3]), 1200); }, 500); }
  return { snap, open: () => open(), replies };
}
