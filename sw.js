// Service worker: lets the game open with no signal. The page itself is asked from the network first (so updates arrive as soon as there is a
// connection) and falls back to the last copy; textures, models and sounds come from the phone, one cache per version of the set.
const PAGE = 'at-page', FILES = 'at-files-0a568b7906', VERSION = 'v2026.12.25.0134', HERE = new URL('./', self.location).pathname, PRE = HERE.includes('/preview-hikers/') ? 'q-' : HERE.includes('/preview/') ? 'p-' : 'm-';
const page = PRE + PAGE, files = PRE + FILES;
self.addEventListener('install', (e) => e.waitUntil((async () => { const c = await caches.open(page); await Promise.all(['./', 'manifest.webmanifest', 'offline.json'].map(async (u) => { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await c.put(u, r); })); await self.skipWaiting(); })()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { const c = await caches.open(page), r = await c.match('offline.json'), v = r ? (await r.json()).v : ''; for (const k of await caches.keys()) if (k.startsWith(PRE + 'at-files-') && k !== files && !k.endsWith(v)) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;                      // other servers (maps, trackers, players) are never cached
  if (e.request.mode === 'navigate') {
    if (!/\/(index\.html)?$/.test(u.pathname) || u.pathname.replace('index.html', '') !== new URL('./', self.location).pathname) return;
    e.respondWith((async () => { const c = await caches.open(page), old = await c.match('./'), net = fetch(e.request).then((r) => { if (r.ok && !u.search) e.waitUntil(c.put('./', r.clone())); return r; }); if (!old) return net; return Promise.race([net.catch(() => old), new Promise((ok) => setTimeout(() => ok(old.clone()), 6000))]); })()); return;
  }
  if (u.searchParams.has('v')) e.respondWith((async () => { const c = await caches.open(PRE + 'at-files-' + u.searchParams.get('v')), hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.status === 200) e.waitUntil(c.put(e.request, r.clone()).catch(() => {})); return r; })());
  else if (/manifest\.webmanifest$|offline\.json$|assets\/icon\//.test(u.pathname)) e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(page).then((c) => c.put(e.request, k))); } return r; }).catch(async () => (await caches.match(e.request)) || Response.error()));
});
