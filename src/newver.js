// "A new version is ready": a game left open asks now and then whether a newer build is out, and offers one tap to get it.
// Same file in all four trail games. sw.js carries the version of the newest build and is tiny, so that is what gets asked.
const RE = /v20\d\d\.\d\d\.\d\d\.\d{4}/, EVERY = 5 * 60e3, SNOOZE = 30 * 60e3;
export function startNewver(skip, save) {
  const mine = document.querySelector('meta[name="game-version"]')?.content.match(RE)?.[0]; if (skip || !mine || !/^http/.test(location.protocol)) return;
  let last = 0, quiet = 0, found = '', box = null, busy = false;
  async function check() {
    if (busy || document.hidden || navigator.onLine === false || Date.now() - last < 50e3) return; last = Date.now();
    try { const r = await fetch('sw.js?t=' + last, { cache: 'no-store' }), v = r.ok && (await r.text()).match(RE)?.[0]; if (v && v > mine) { found = v; show(); } } catch { /* no signal: ask again later */ }
  }
  function show() {
    if (box || busy || Date.now() < quiet) return;
    box = document.createElement('div'); box.id = 'newVer'; box.setAttribute('role', 'status'); box.innerHTML = '<span><b>🎉 New version ready</b><small>Your hike is saved first</small></span><button data-n="go">Refresh</button><button data-n="no" aria-label="Later" title="Later">✕</button>';
    box.onclick = (e) => { const a = e.target.closest('button')?.dataset.n; if (a === 'no') { box.remove(); box = null; quiet = Date.now() + SNOOZE; } if (a === 'go') get(); }; document.body.appendChild(box);
  }
  // the whole new page is fetched before the old one goes, so a slow or lost connection never leaves the player with nothing
  async function get() {
    if (busy) return; busy = true; const small = box.querySelector('small'), b = box.querySelector('[data-n=go]'); b.disabled = true; b.textContent = '…'; small.textContent = 'Getting it…'; let why = 'No connection. Try again soon';
    try {
      const r = await fetch('./', { cache: 'reload' }), copy = r.clone(), v = r.ok && (await r.text()).match(RE)?.[0];
      if (v && v > mine) { try { for (const k of await caches.keys()) { const c = await caches.open(k); if (await c.match('./')) await c.put('./', copy.clone()); } } catch { /* no offline copy to renew */ } save(); location.reload(); return; }
      why = 'Almost there. Try again in a minute';          // the server is still handing out the old page
    } catch { /* said below */ }
    busy = false; b.disabled = false; b.textContent = 'Refresh'; small.textContent = why;
  }
  setTimeout(check, 60e3); setInterval(() => { if (Date.now() - last > EVERY) check(); }, 30e3);
  document.addEventListener('visibilitychange', check); addEventListener('online', check); addEventListener('pageshow', (e) => { if (e.persisted) check(); });
}
