// The owner can put animals in the woods near where they are (or near the hiker they are watching). Players close by see and hear them; they are only for show and never hurt anyone.
import { KINDS, POSES } from './menagerie.js';
export const MAX = 6;
const rnd = (a, b) => a + Math.random() * (b - a), PLACES = { near: ['🥾 Close by', 8, 3.2], path: ['🛤 On the trail', 24, 0.3], woods: ['🌲 In the woods', 22, 11] }, MODES = { roam: '🌿 Wander', stay: '✋ Stay put', follow: '👣 Follow hikers' };
const pace = (k) => (KINDS[k].g === 'snake' ? 0.45 : KINDS[k].g ? 0.3 : KINDS[k].h < 0.3 ? 0.5 : KINDS[k].h < 0.7 ? 0.8 : 1.05);

// X: { D, S(), dir(), toast, closeAll, show, close, noise(kind, dist, pan), targets() -> [{ s, o }] hikers it may follow, at(id) -> what is drawn, camera }; N = net.js
export function makeSpawn(X, N) {
  const pets = [], box = document.getElementById('spawnBox'); let seq = 0, where = 'near', how = 'roam', sent = '', last = 0, gone = false;
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), nm = (k) => KINDS[k].n.replace(/ \(.*/, '');
  function add(kind, w, h) {
    if (PLACES[w]) where = w; if (MODES[h]) how = h;
    if (!N.isOwner() || !KINDS[kind]) return; if (pets.length >= MAX) return X.toast(`${MAX} animals at most`, 'send one away first', 4);
    const [, ahead, side] = PLACES[where], s = Math.max(5, Math.min(X.D.TOTAL_M - 5, X.S().s + X.dir() * (ahead + rnd(-2, 3)))), o = side < 1 ? side : side * (Math.random() < 0.5 ? -1 : 1) * rnd(0.85, 1.2);
    pets.push({ n: ++seq, beast: kind, s, o, hs: s, ho: o, y: rnd(-3, 3), v: 0, pose: 0, how, wait: rnd(1, 4), call: rnd(12, 40), to: null }); last = 0; X.toast(`${KINDS[kind].e} ${esc(nm(kind))} is here`, where === 'woods' ? 'look among the trees ahead' : 'just ahead of you', 4);
  }
  function sound(p) { const o = X.at('w:' + p.n); if (o?.c) { o.c.act('call'); X.noise(p.beast, o.dist ?? 20, 0); } N.petAct(p.n, 0); }
  function step(p, dt) {
    if ((p.call -= dt) < 0) { p.call = rnd(25, 70); sound(p); }
    let to = p.to, stop = 0.3;
    if (KINDS[p.beast].g === 'bird') {                              // birds circle overhead (over a hiker, if they follow one), or stand where they were put. v = height / 10, see others.js
      if (p.how === 'stay') { p.v = Math.max(0, p.v - dt * 0.4); p.pose = p.v > 0.03 ? 5 : 0; return; }
      const R = 7 + KINDS[p.beast].h * 22, w = 3 + KINDS[p.beast].h * 14; let c = { s: p.hs, o: p.ho }; if (p.how === 'follow') { const b = X.targets().sort((a, q) => Math.abs(a.s - p.s) - Math.abs(q.s - p.s))[0]; if (b && Math.abs(b.s - p.s) < 160) c = b; } p.cs = (p.cs ?? c.s) + (c.s - (p.cs ?? c.s)) * Math.min(1, dt * 0.5); p.co = (p.co ?? c.o) + (c.o - (p.co ?? c.o)) * Math.min(1, dt * 0.5);
      p.ang = (p.ang ?? rnd(0, 6)) + dt * w / R; p.s = Math.max(1, Math.min(X.D.TOTAL_M - 1, p.cs + Math.cos(p.ang) * R)); p.o = p.co + Math.sin(p.ang) * R; p.y = -Math.atan2(Math.cos(p.ang), -Math.sin(p.ang)); p.v += ((1.1 + KINDS[p.beast].h * 2.2) - p.v) * Math.min(1, dt * 0.4); p.pose = Math.sin(p.ang * 1.3) > -0.2 && KINDS[p.beast].h > 0.3 ? 6 : 5; return;
    }
    if (p.how === 'follow') { let b = null; for (const q of X.targets()) { const d = Math.hypot(q.s - p.s, q.o - p.o); if (d < 90 && (!b || d < b.d)) b = { ...q, d }; } to = b; stop = Math.max(2.6, KINDS[p.beast].h * 3); }
    else if (p.how === 'stay') to = null;
    else if (!to && (p.wait -= dt) < 0) { const a = rnd(0, 6.28), r = rnd(3, 10); to = p.to = { s: p.hs + Math.cos(a) * r, o: Math.max(-16, Math.min(16, p.ho + Math.sin(a) * r)) }; }
    const ds = to ? to.s - p.s : 0, dq = to ? to.o - p.o : 0, d = Math.hypot(ds, dq);
    if (to && d > stop + (p.v ? 0 : 0.8)) { const v = pace(p.beast) * (p.how === 'follow' ? Math.min(2.2, 1 + d / 14) : 1), k = Math.min(1, v * dt / d); p.s = Math.max(1, Math.min(X.D.TOTAL_M - 1, p.s + ds * k)); p.o += dq * k; p.v = v; p.pose = 0; p.y = -Math.atan2(dq, ds); }
    else { if (p.v || (p.how !== 'follow' && p.wait < 0)) { const c = KINDS[p.beast].poses.filter((q) => q !== 'rear'); p.pose = p.how !== 'follow' && c.length && Math.random() < 0.7 ? POSES.indexOf(c[Math.floor(Math.random() * c.length)]) : 0; p.wait = rnd(5, 14); } p.v = 0; p.to = null; if (p.how === 'stay') p.wait -= dt; if (p.how === 'follow' && to) p.y = -Math.atan2(dq, ds); }
  }
  const pack = () => pets.map((p) => [p.n, p.beast, +p.s.toFixed(1), +p.o.toFixed(1), +p.y.toFixed(2), +p.v.toFixed(2), p.pose]);
  function draw() {
    const row = (o, on, a) => `<div class="trio">${Object.entries(o).map(([k, q]) => `<button data-${a}="${k}" class="${k === on ? 'on' : ''}">${Array.isArray(q) ? q[0] : q}</button>`).join('')}</div>`, grid = (f) => `<div class="zoo">${Object.entries(KINDS).filter(f).map(([k, q]) => `<button data-add="${k}">${q.e} ${esc(q.n)}</button>`).join('')}</div>`;
    box.innerHTML = `<h2>🐾 Spawn animals nearby</h2><p>Players close by see and hear them too. They are only for show: nobody gets hurt. They leave when you close the game.</p>
      ${pets.length ? `<h3>Out there now (${pets.length} of ${MAX})</h3>${pets.map((p) => `<div class="hkp"><b>${KINDS[p.beast].e} ${esc(nm(p.beast))}</b> <span>${Math.round(Math.abs(p.s - X.S().s))} m away</span><button data-how="${p.n}">${MODES[p.how]}</button><button data-say="${p.n}" aria-label="Make a noise">🔊</button><button data-off="${p.n}" aria-label="Send away">✕</button></div>`).join('')}<div class="choices"><button data-off="all">🧹 Send them all away</button></div>` : ''}
      <h3>Where</h3>${row(PLACES, where, 'where')}<h3>What it does</h3>${row(MODES, how, 'mode')}
      <h3>Birds</h3>${grid(([, q]) => q.g === 'bird')}<h3>Wild</h3>${grid(([, q]) => !q.pet && !q.g)}<h3>Snakes</h3>${grid(([, q]) => q.g === 'snake')}<h3>Frogs and lizards</h3>${grid(([, q]) => q.g === 'cold')}<h3>Dogs and cats</h3>${grid(([, q]) => q.pet)}<div class="choices"><button data-close>Close</button></div>`;
  }
  box?.addEventListener('click', (e) => { const b = e.target.closest('button'), d = b?.dataset; if (!d || d.close !== undefined) return; const p = pets.find((q) => q.n === +(d.how || d.say || d.off)), y = box.scrollTop;
    if (d.add) { const n = pets.length; add(d.add); if (pets.length > n) X.closeAll(); return; } if (d.where) where = d.where; if (d.mode) how = d.mode;
    if (d.how && p) { const k = Object.keys(MODES); p.how = k[(k.indexOf(p.how) + 1) % k.length]; p.hs = p.s; p.ho = p.o; p.to = null; } if (d.say && p) return sound(p); if (d.off) { if (d.off === 'all') pets.length = 0; else pets.splice(pets.indexOf(p), 1); last = 0; }
    draw(); box.scrollTop = y; });
  return {
    pets, add, sound, off(n) { const i = pets.findIndex((p) => p.n === n); if (n === 'all') pets.length = 0; else if (i >= 0) pets.splice(i, 1); last = 0; }, turn(n) { const p = pets.find((q) => q.n === n), k = Object.keys(MODES); if (!p) return; p.how = k[(k.indexOf(p.how) + 1) % k.length]; p.hs = p.s; p.ho = p.o; p.to = null; },
    kit: () => ({ places: Object.entries(PLACES).map(([k, q]) => [k, q[0]]), modes: Object.entries(MODES), kinds: Object.entries(KINDS).map(([k, q]) => [k, q.e, q.n, q.pet ? 'pet' : q.g || 'wild']) }), open() { if (!N.isOwner()) return; X.closeAll(); draw(); X.show('spawnBox'); box.scrollTop = 0; },
    list: () => pets.map((p) => ({ id: 'w:' + p.n, kind: 'beast', beast: p.beast, name: '', sub: '', s: p.s, d: 1, o: p.o, y: p.y, v: p.v, pose: p.pose })),
    refused() { if (!pets.length) return; gone = true; },
    tick(dt) { if (dt <= 0) return; for (let i = pets.length; i--;) { step(pets[i], Math.min(dt, 0.2)); if (Math.abs(pets[i].s - X.S().s) > 1500) pets.splice(i, 1); }      // left far behind: it goes home
      const now = Date.now(); if (gone || now - last < 550 || !N.online) return; const l = pack(), k = JSON.stringify(l) + N.me(); if (k !== sent || (l.length && now - last > 9000)) { if (l.length || !/^\[\]/.test(sent || '[]')) N.pets(l); sent = k; last = now; } }
  };
}
