// "A new version is ready": a game left open asks now and then whether a newer build is out, and offers one tap to get it.
// It says what is new first: news.json (in the game's folder, written by hand) lists it, and everything newer than the player's own build is shown.
// Only what players can use goes in there, never the owner's tools. No news.json = the notice comes without a list.
// Same file in all four trail games. sw.js carries the version of the newest build and is tiny, so that is what gets asked.
const RE = /v20\d\d\.\d\d\.\d\d\.\d{4}/, EVERY = 5 * 60e3, SNOOZE = 30 * 60e3;
export function startNewver(skip, save) {
  const mine = document.querySelector('meta[name="game-version"]')?.content.match(RE)?.[0]; if (skip || !mine || !/^http/.test(location.protocol)) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let last = 0, quiet = 0, news = [], found = '', box = null, busy = false;
  async function check() {
    if (busy || document.hidden || navigator.onLine === false || Date.now() - last < 50e3) return; last = Date.now();
    try { const r = await fetch('sw.js?t=' + last, { cache: 'no-store' }), v = r.ok && (await r.text()).match(RE)?.[0]; if (v && v > mine) { if (v !== found) { found = v; news = await whatsNew(); } show(); } } catch { /* no signal: ask again later */ }
  }
  async function whatsNew() { try { const r = await fetch('news.json?t=' + last, { cache: 'no-store' }), L = r.ok ? await r.json() : []; const read = new Set(L.filter((x) => x.at <= mine).flatMap((x) => x.items)); return [...new Set(L.filter((x) => x.at > mine).sort((a, b) => (a.at < b.at ? 1 : -1)).flatMap((x) => x.items).filter((t) => typeof t === 'string' && !read.has(t)))].slice(0, 30); } catch { return []; } }
  const list = (all) => { const n = all ? news.length : news.length > 4 ? 3 : 4, more = news.length - n; return news.length ? `<ul>${news.slice(0, n).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${more > 0 ? `<button data-n="more">＋ ${more} more</button>` : ''}` : ''; };
  function show() {
    if (box || busy || Date.now() < quiet) return;
    box = document.createElement('div'); box.id = 'newVer'; box.setAttribute('role', 'status'); box.innerHTML = `<div class="nvNews">${list(false)}</div>` + '<span><b>🎉 New version ready</b><small>Your hike is saved first</small></span><button data-n="go">Refresh</button><button data-n="no" aria-label="Later" title="Later">✕</button>';
    box.onclick = (e) => { const a = e.target.closest('button')?.dataset.n; if (a === 'more') box.querySelector('.nvNews').innerHTML = list(true); if (a === 'no') { box.remove(); box = null; quiet = Date.now() + SNOOZE; } if (a === 'go') get(); }; document.body.appendChild(box);
  }
  // the whole new page is fetched before the old one goes, so a slow or lost connection never leaves the player with nothing
  async function get() {
    if (busy) return; busy = true; const small = box.querySelector('small'), b = box.querySelector('[data-n=go]'); b.disabled = true; b.textContent = '…'; small.textContent = 'Getting it…'; let why = 'No connection. Try again soon';
    try {
      const r = await fetch('./', { cache: 'reload' }), copy = r.clone(), v = r.ok && (await r.text()).match(RE)?.[0];
      if (v && v > mine) { try { for (const k of await caches.keys()) { const c = await caches.open(k); if (await c.match('./')) await c.put('./', copy.clone()); } } catch { /* no offline copy to renew */ } try { localStorage.setItem('mfh-seen', v); } catch { /* private window */ } save(); location.reload(); return; }          // they just read the list: not again after the refresh
      why = 'Almost there. Try again in a minute';          // the server is still handing out the old page
    } catch { /* said below */ }
    busy = false; b.disabled = false; b.textContent = 'Refresh'; small.textContent = why;
  }
  setTimeout(check, 60e3); setInterval(() => { if (Date.now() - last > EVERY) check(); }, 30e3);
  document.addEventListener('visibilitychange', check); addEventListener('online', check); addEventListener('pageshow', (e) => { if (e.persisted) check(); });
}
