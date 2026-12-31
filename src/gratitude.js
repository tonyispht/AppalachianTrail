// A tiny thank-you when somebody donates (owner's wish, 2026-12-31; the same file in all four trail games): a small pill and two soft bell notes, for everybody who is playing.
// Never a name, an amount or a total. The game asks the public count of donations (GET /api/trails/donations, kept for ten minutes on the server) every five minutes and only looks whether it grew
// since this page was opened. ☰ > Donation notices turns it off, and then nothing is asked at all. The choice is shared by the four games on this device (localStorage 'trails-gives').
const KEY = 'trails-gives', URL = 'https://ai-showcase-api.tonyispht.workers.dev/api/trails/donations', EVERY = 3e5, STAYS = 5000;
const get = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
const CSS = `#gavePill{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 176px);transform:translate(-50%,-6px);z-index:11;padding:5px 12px;border-radius:14px;background:rgba(28,28,31,.8);border:1px solid rgba(255,214,120,.35);color:#f6efdc;font:600 12.5px/1.25 system-ui,sans-serif;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .6s,transform .6s}#gavePill.on{opacity:1;transform:translate(-50%,0)}
@media (orientation:landscape) and (max-height:520px){#gavePill{left:68%;top:calc(env(safe-area-inset-top) + 56px)}}body.clean #gavePill,body.uiedit #gavePill{display:none}`;
/** X: sel = the menu's select, skip (tests, trailer), free() = the hiker is out on the trail with nothing open, sound() */
export function startGratitude(X) {
  let on = get(), seen = null, due = 0, last = 0; X.sel.value = on ? '1' : '0';
  X.sel.onchange = () => { on = X.sel.value === '1'; seen = null; due = 0; try { localStorage.setItem(KEY, X.sel.value); } catch { /* private window: until the page closes */ } if (on) ask(true); };
  addEventListener('storage', (e) => { if (e.key === KEY) { on = get(); X.sel.value = on ? '1' : '0'; seen = null; due = 0; } });
  function show() {
    if (!document.getElementById('gaveCss')) { const s = document.createElement('style'); s.id = 'gaveCss'; s.textContent = CSS; document.head.append(s); }
    document.getElementById('gavePill')?.remove(); const el = document.createElement('div'); el.id = 'gavePill'; el.setAttribute('role', 'status'); el.textContent = '💛 Someone donated. Thank you!'; document.body.append(el);
    setTimeout(() => el.classList.add('on'), 40); try { X.sound(); } catch { /* no sound yet */ } setTimeout(() => el.classList.remove('on'), STAYS); setTimeout(() => el.remove(), STAYS + 900);
  }
  async function ask(now) {
    if (!on || X.skip || document.hidden || navigator.onLine === false || !now && Date.now() - last < EVERY - 5000) return; last = Date.now();
    try { const r = await fetch(URL, { signal: AbortSignal.timeout?.(15000) }), n = r.ok ? (await r.json()).count : null; if (!Number.isInteger(n) || !on) return; if (seen !== null && n > seen) due = Date.now(); seen = n; } catch { /* no signal: another time */ }
  }
  setTimeout(() => ask(true), 12000); setInterval(ask, 30000);
  const busy = () => { const m = document.getElementById('toast'); return !!m && !!m.textContent.trim() && +getComputedStyle(m).opacity > 0.05; };      // another message stands there: never on top of it
  setInterval(() => { if (busy()) { document.getElementById('gavePill')?.classList.remove('on'); return; } if (!due) return; if (!on || Date.now() - due > 9e5) { due = 0; return; } if (document.hidden || !X.free()) return; due = 0; show(); }, 1000);      // it waits for a quiet moment, 15 minutes at most
}
