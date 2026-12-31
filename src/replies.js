// Answers from the game's maker to problem reports, read inside the game (owner's wish, 2026-12-29; the same file in all four trail games).
// The owner writes them in the all-trails dashboard. The server finds a player's reports by the same hashed browser ID the report was sent with
// (POST /api/report/answers { visitor, seen: [ids] }), so nothing about the player is needed. Asked once at the start, and every 10 minutes while a report waits.
import { counted, countAll, stewardLine } from './steward.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CSS = `#replyPill{position:fixed;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 100px);transform:translateX(-50%);z-index:21;width:min(420px,calc(100vw - 24px));box-sizing:border-box;display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:16px;background:rgba(18,30,22,.96);color:#f4efdc;border:1px solid #a9cf7e;box-shadow:0 8px 30px rgba(0,0,0,.5);font:14px/1.35 system-ui,sans-serif;text-align:left}
#replyPill div{flex:1;min-width:0}#replyPill b{display:block}#replyPill span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.8}#replyPill button{min-height:44px;min-width:44px;flex:none}#replyPill .go{background:#a9cf7e;color:#10180f;font-weight:700;padding:0 16px}
@media (orientation:landscape) and (max-height:520px){#replyPill{top:max(6px,env(safe-area-inset-top))}}
#replyBox{position:fixed;inset:0;z-index:23;display:grid;place-items:center;background:rgba(5,9,7,.72);padding:14px;box-sizing:border-box}#replyBox .in{width:min(520px,100%);max-height:100%;overflow:auto;box-sizing:border-box;background:linear-gradient(#1b2d22,#0f1a13);border:1px solid rgba(240,232,200,.25);border-radius:20px;padding:18px;color:#f4efdc;text-align:left;font:16px/1.5 system-ui,sans-serif;touch-action:pan-y}
#replyBox h2{font:700 24px/1.15 Georgia,serif;margin:0 0 4px}#replyBox small{opacity:.7}#replyBox blockquote{margin:12px 0;padding:2px 0 2px 12px;border-left:3px solid rgba(240,232,200,.35);opacity:.8;font-size:14px;max-height:120px;overflow:auto;overflow-wrap:anywhere;white-space:pre-wrap}#replyBox .say{white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0 16px;user-select:text;-webkit-user-select:text}#replyBox .row{display:flex;flex-wrap:wrap;gap:8px}#replyBox .row button{flex:1 1 auto;min-height:48px}#replyBox .main{background:#a9cf7e;color:#10180f;font-weight:700}
.repOld{list-style:none;margin:0;padding:0}.repOld li{padding:10px 0;border-top:1px solid rgba(240,232,200,.18);overflow-wrap:anywhere;white-space:pre-wrap}.repOld q{display:block;opacity:.75;quotes:none}.repOld p{margin:4px 0 0}`;
const style = () => { if (document.getElementById('replyCss')) return; const s = document.createElement('style'); s.id = 'replyCss'; s.textContent = CSS; document.head.appendChild(s); };

// X: api, visitor (storage key), skip, write(label) = open a new report about this one
export function startReplies(X) {
  let rows = [], seen = [], at = 0, busy = false, total = 0;
  const id = () => { try { return localStorage.getItem(X.visitor) || ''; } catch { return ''; } };
  async function ask() {
    if (X.skip || busy || document.hidden || navigator.onLine === false || !id()) return rows; busy = true; const mark = seen;
    try { const r = await fetch(`${X.api}/api/report/answers`, { method: 'POST', body: JSON.stringify({ visitor: id(), seen: mark }), signal: AbortSignal.timeout?.(20000) }); if (r.ok) { const a = await r.json(); if (Array.isArray(a.rows)) { rows = a.rows; if (Number.isInteger(a.total)) { total = a.total; counted(X.site, total); } at = Date.now(); seen = seen.filter((x) => !mark.includes(x)); } } } catch { /* asked again later */ }
    busy = false; show(); return rows;
  }
  const news = () => rows.find((r) => r.reply && !r.seen);
  function show() {
    const r = news(); document.getElementById('replyPill')?.remove(); if (!r || document.getElementById('replyBox')) return; style();
    const el = document.createElement('div'); el.id = 'replyPill'; el.setAttribute('role', 'status'); el.innerHTML = `<div><b>💬 An answer to your report</b><span data-raw>${esc(r.reply)}</span></div><button class="go">Read</button>`; el.querySelector('.go').onclick = (e) => { e.stopPropagation(); read(r); }; document.body.appendChild(el);
  }
  function read(r) {
    style(); document.getElementById('replyPill')?.remove(); const el = document.createElement('div'); el.id = 'replyBox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'An answer to your report');
    el.innerHTML = `<div class="in" data-raw><h2>💬 An answer to your report</h2><small>${esc(r.label)}, from the person who makes this game</small>${r.text ? `<blockquote>${esc(r.text)}</blockquote>` : ''}<p class="say">${esc(r.reply)}</p><div class="row"><button data-p="back">✏️ Write back</button><button class="main" data-p="ok">Thanks!</button></div></div>`;
    const shut = () => { el.remove(); removeEventListener('keydown', keys, true); show(); }, keys = (e) => { e.stopPropagation(); if (e.key === 'Escape') shut(); }; addEventListener('keydown', keys, true);
    el.addEventListener('click', (e) => { e.stopPropagation(); const k = e.target.dataset?.p; if (k || e.target === el) shut(); if (k === 'back') X.write(r.label); }); document.body.appendChild(el); el.querySelector('.main').focus({ preventScroll: true });
    r.seen = 1; seen.push(r.id); ask();
  }
  /** what this player reported before, for the report page */
  async function fill(box, badge) {
    const line = () => { if (badge?.isConnected) stewardLine(badge); }; line(); if (X.skip) return; countAll(X.site).then(line); const list = at && Date.now() - at < 60000 ? rows : await ask(); line(); if (!box.isConnected || !list.length) return; style();
    box.innerHTML = `<details><summary>Your earlier reports (${total > list.length ? `the last ${list.length} of ${total}` : list.length})</summary><ul class="repOld" data-raw>${list.map((r) => `<li><b>${esc(r.label)}</b>${r.state === 'fixed' ? ' ✓ fixed' : ''}<q>${esc(r.text)}</q>${r.reply ? `<p>💬 ${esc(r.reply)}</p>` : ''}</li>`).join('')}</ul></details>`; for (const r of list) if (r.reply && !r.seen) { r.seen = 1; seen.push(r.id); } document.getElementById('replyPill')?.remove(); if (seen.length) ask();
  }
  if (!X.skip) { setTimeout(ask, X.soon || 7000); setInterval(() => { if (rows.some((r) => r.state === 'open' && !r.reply && Date.now() - r.at < 14 * 864e5) || seen.length) ask(); }, 600000); }
  return { ask, fill, sent: () => setTimeout(ask, 3000) };
}
