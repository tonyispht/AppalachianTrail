// Service worker of Miles From Home, the same in all four trail folders (trails/deploy.mjs in the BornToLive repo puts it there). The page comes from the network first,
// so an update arrives as soon as there is a connection, and from the phone when there is none. Everything with a stamp in its name or address never changes: the phone first.
const VERSION = 'v2027.01.01.0113', GAME = 'miles-game-1a8d62c49e', KEEP = ["ea168729e8","4f191a1821","b168a20aa3","db482fd995"], HERE = new URL('./', self.location).pathname, PAGE = 'miles-page' + HERE, DATA = 'miles-data';
const put = (e, name, k, r) => { if (r.status === 200) { const c2 = r.clone(); e.waitUntil(caches.open(name).then((c) => c.put(k, c2)).catch(() => {})); } return r; };
self.addEventListener('install', (e) => e.waitUntil((async () => { const c = await caches.open(PAGE); const r = await fetch(HERE, { cache: 'no-cache' }); if (r.ok) await c.put(HERE, r); await self.skipWaiting(); })()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) { const v = k.match(/^(?:miles-v|m-[a-z]+-files)-(.+)$/)?.[1]; if (v ? !KEEP.includes(v) : k.startsWith('miles-game-') && k !== GAME) await caches.delete(k); }
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || e.request.headers.has('range')) return;
  if (e.request.mode === 'navigate') {
    if (u.pathname !== HERE && u.pathname !== HERE + 'index.html') return;                                     // classic/ and the other pages look after themselves
    e.respondWith((async () => { const c = await caches.open(PAGE), old = await c.match(HERE), net = fetch(e.request).then((r) => (u.search ? r : put(e, PAGE, HERE, r))); if (!old) return net; return Promise.race([net.catch(() => old), new Promise((ok) => setTimeout(() => ok(old.clone()), 6000))]); })()); return;
  }
  const first = (name) => e.respondWith((async () => (await caches.match(e.request)) || put(e, name, e.request, await fetch(e.request)))());
  if (u.searchParams.has('v')) return first('miles-v-' + u.searchParams.get('v'));                             // a trail's textures, land and sounds
  if (/\/BornToLive\/miles\/[a-z]+\.(js|html)$/.test(u.pathname) && u.search) return first(GAME);
  if (/\/BornToLive\/data\/.+\.[0-9a-f]{8}\.\w+$/.test(u.pathname)) return first(DATA);
  if (u.search && !/^\/BornToLive\//.test(u.pathname)) return;                                                 // questions about a newer version always go out
  if (/\/BornToLive\/|manifest\.webmanifest$|offline\.json$|assets\/icon\//.test(u.pathname)) e.respondWith(fetch(e.request).then((r) => put(e, DATA, e.request, r)).catch(async () => (await caches.match(e.request)) || Response.error()));
});
