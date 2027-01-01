// The owner watches a player without being seen: the camera goes along behind them, nobody is told, and jumps and odd speeds are written down.
const MPH = 2.23694, clock = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }), KIND = { 1: '🥾 Real Hike', 2: '🌿 Peaceful Walk', 3: '⏱ Record attempt' };
// four hikers at once: a page of its own, so this game gives its memory back
export const four = () => { location.href = '/AppalachianTrail/four/'; };
export const FAST = 45;          // m/s along the trail line: running downhill at 4x stays under 24 on real ground, and squeezed bits of the line pass quicker (D.stretchAt)

// X: hikers.js' X plus { esc, others, start(p) puts you in the sandbox, home() }; N = net.js
export function makeWatch(X, N) {
  const $ = (id) => document.getElementById(id), bar = $('watchBar'), box = $('watchBox'), MI = 1609.344; let wish = '', wait = 0; try { wish = sessionStorage.getItem('mfh-watch') || ''; } catch { /* no storage */ } let w = null, text = '', lost = 0, shown = false;
  const id = () => X.S().visit?.watch || '', esc = X.esc, fresh = (p) => ({ id: p.id, name: p.name, since: Date.now(), at: p.at, s: p.s, top: 0, go: 0, gone: 0, flags: 0, log: [], hm: p.hm || 0, idle: p.at });
  const put = (e, t, bad) => { w.log.unshift({ t: Date.now(), e, x: t, bad }); if (w.log.length > 60) w.log.pop(); if (bad) w.flags++; if (!box.classList.contains('hidden')) draw(); };
  function start(p) { if (!N.isOwner() || !p || p.b) return; const was = id(); if (!X.start(p, was)) return; w = fresh(p); lost = 0; text = ''; put('👁', `Started watching at mile ${(p.s / MI).toFixed(1)}`); paint(); X.toast(`👁 Watching ${esc(p.name)}`, 'they are not told, and nobody can see you', 5); }
  const ring = () => [...N.players.values()].filter((p) => !p.b).sort((a, b) => a.s - b.s);
  function next(k) { const r = ring(), i = r.findIndex((p) => p.id === id()); if (r.length < 2) return X.toast('Nobody else is on right now', '', 3); start(r[(i + k + r.length) % r.length]); }
  // compare each report with the one before it
  function check(p) {
    if (p.at === w.at) return; const dt = Math.max(0.3, (p.at - w.at) / 1000), ds = p.s - w.s, d = Math.abs(ds), v = Math.max(p.v, dt > 1.5 ? d / dt : 0), real = p.hm === 1 || p.hm === 3;
    if (p.hm && w.hm && p.hm !== w.hm) put('🔁', `Switched to ${KIND[p.hm]}`); w.hm = p.hm || w.hm;
    if (d > 80 + FAST * dt * 1.3) { put(real ? '⚠️' : '⏩', `Jumped ${(d / MI).toFixed(d < 1609 ? 2 : 1)} mi ${ds > 0 ? 'north' : 'south'} in ${dt.toFixed(0)} s, to mile ${(p.s / MI).toFixed(1)}${real ? ' on a Real Hike. A town ride, a hospital stay or going back to their own hike can also do this' : p.hm === 2 ? ' (allowed in Peaceful Walk)' : ''}`, real); }
    else { w.gone += d; if (v > FAST) put('⚠️', `Moving at ${(v * MPH).toFixed(0)} mph, faster than the game allows`, true); if (v > w.top) w.top = v; }
    if (d > 3) { if (p.at - w.idle > 3e5) put('🚶', `Moving again after ${Math.round((p.at - w.idle) / 6e4)} min in one place`); w.idle = p.at; } w.at = p.at; w.s = p.s;
  }
  function paint() {
    const on = !!id(); if (on !== shown) { shown = on; document.body.classList.toggle('watch', on); bar.classList.toggle('hidden', !on); } if (!on) { text = ''; return; } const p = N.players.get(id()), n = w?.name || X.S().visit.who, h = `<span>👁 <b>${esc(n)}</b><small>${p ? `${p.st === 2 ? '⛺ at camp' : p.st >= 3 ? '🕺 dancing' : p.v > 0.05 ? `${(p.v * MPH).toFixed(1)} mph` : 'standing'} · ${{ 1: 'Real', 2: 'Peaceful', 3: 'Record' }[p.hm] || 'old version'}` : N.online ? 'looking for them…' : 'connecting…'}</small></span>
      <button data-w="next" aria-label="Next hiker" title="Next hiker">⏭</button><button data-w="log" aria-label="What they did" class="${w?.flags ? 'bad' : ''}">📋${w?.flags ? ' ' + w.flags : ''}</button><button data-w="four" aria-label="Watch four hikers at once" title="Watch four at once">▦</button><button data-w="pet" aria-label="Spawn an animal">🐾</button><button data-w="stop">✕ Stop</button>`; if (h !== text) { text = h; bar.innerHTML = h; }
  }
  function draw() {
    const p = N.players.get(w.id), min = Math.max(0, Math.round((Date.now() - w.since) / 6e4));
    box.innerHTML = `<h2>👁 ${esc(w.name)}</h2><p>${KIND[w.hm] || 'Playing an older version, so the kind of hike is not known'} · mile <b>${((p?.s ?? w.s) / MI).toFixed(2)}</b> · watched for ${min} min</p><p>Walked ${(w.gone / MI).toFixed(2)} mi while you watched · top speed ${(w.top * MPH).toFixed(1)} mph</p><p class="note">2× and 4× viewing and running are part of the game, so up to about ${Math.round(FAST * MPH)} mph is fine.</p>
      ${w.log.map((q) => `<div class="hkp${q.bad ? ' flag' : ''}"><b>${q.e}</b> <span>${esc(q.x)}</span><small>${clock(q.t)}</small></div>`).join('')}<div class="choices"><button data-close>Close</button></div>`;
  }
  bar.onclick = (e) => { const a = e.target.closest('button')?.dataset.w; if (a === 'next') next(1); if (a === 'stop') X.home(); if (a === 'four') { X.home(); four(); } if (a === 'pet') X.spawn(); if (a === 'log' && w) { X.closeAll(); draw(); X.show('watchBox'); } };
  // tapping a hiker in the woods asks first, so a stray tap never moves you
  function ask(p) { X.closeAll(); box.innerHTML = `<h2>🥾 ${esc(p.name)}</h2><p>Mile ${(p.s / MI).toFixed(1)} · ${KIND[p.hm] || 'another player'}</p><p class="note">They are not told that you are watching. Your own hike waits until you stop.</p><div class="choices"><button data-ask="${esc(p.id)}">👁 Watch silently</button><button data-close>Close</button></div>`; X.show('watchBox'); }
  box.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.ask; if (k) { X.closeAll(); start(N.players.get(k)); } });
  window.__watchName = (n) => { const p = [...N.players.values()].find((q) => !q.b && q.name === n); if (p) start(p); else X.toast(`${esc(n)} is not on the shared trail`, 'they may be on the title screen or hiking offline', 5); };
  // one of the owner's four views (four/): the page around it says whom to follow
  if (window.__pane) window.__pane.api = { pets: () => X.pets(), S: () => X.S(), go: (k) => { const p = N.players.get(k); if (p) start(p); return !!p; }, who: () => { const p = N.players.get(id()); return p && { id: p.id, name: p.name, s: p.s, v: p.v, st: p.st, hm: p.hm || 0, shown: !!X.others.at('p:' + p.id), ...(w?.id === p.id ? { since: w.since, gone: w.gone, top: w.top, flags: w.flags, log: w.log } : {}) }; } };
  return { start, ask, paint, id, heard(p, x) { if (w && p?.id === id()) put('💬', `“${x}”`); }, get info() { return w; },
    // keep up with them; true while watching
    tick(dt) {
      if (wish && N.online && N.isOwner() && !window.__pane) { const p = [...N.players.values()].find((q) => !q.b && q.name === wish); if (p || (wait += dt) > 20) { wish = ''; try { sessionStorage.removeItem('mfh-watch'); } catch { /* fine */ } p ? start(p) : X.toast('They have left the trail', '', 4); } }
      if (!id()) { if (shown) paint(); if (w) w = null; return false; } const p = N.players.get(id()), st = X.S(); if (!p) { if (window.__pane) { if (N.online) window.__pane.lost += dt; return true; } if ((lost += dt) > (N.online ? 9 : 40)) { const n = st.visit.who; lost = 0; X.closeAll(); X.home(); X.toast(`${esc(n)} left the trail`, 'you are back on your own hike', 6); } paint(); return true; }
      lost = 0; if (window.__pane) window.__pane.lost = 0; w ||= fresh(p); w.name = p.name; check(p); const o = X.others.at('p:' + p.id), want = o?.s ?? p.s; if ((st.route !== 'sobo') !== p.d > 0) { st.route = p.d > 0 ? 'nobo' : 'sobo'; st.back = false; }
      if (Math.abs(p.s - st.s) > 400) X.jump(p.s); else st.s += (want - st.s) * (o ? 1 : Math.min(1, dt * 2)); paint(); return true;
    } };
}
